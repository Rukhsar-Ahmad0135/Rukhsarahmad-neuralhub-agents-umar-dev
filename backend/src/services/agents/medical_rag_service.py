"""
Medical RAG service for retrieval-augmented generation on medical documents
"""
import json
import time
from typing import Dict, List
from langchain_cohere import CohereEmbeddings
from langchain_qdrant import QdrantVectorStore
from cohere import ClientV2 as CohereClient
from qdrant_client import QdrantClient

from src.config import get_settings

settings = get_settings()


def retrieve_medical_context(question: str, user_id: str) -> List[Dict]:
    """
    Retrieve relevant context from medical documents
    
    Args:
        question: User's question
        user_id: User ID
        
    Returns:
        List of context documents
    """
    collection_name = f"notebook-{user_id}"
    print(f"[MedicalRAG] Retrieving from collection: {collection_name}")
    
    context_results = []
    try:
        # Use Cohere embeddings
        embeddings = CohereEmbeddings(
            cohere_api_key=settings.COHERE_API_KEY,
            model="embed-english-v3.0"
        )
        
        # Check if collection exists first to avoid 404 error
        try:
            client = QdrantClient(
                url=settings.QDRANT_URL,
                api_key=settings.QDRANT_API_KEY,
            )
            if not client.collection_exists(collection_name):
                print(f"[MedicalRAG] Collection {collection_name} does not exist yet. Returning empty context.")
                return []
        except Exception as e:
            print(f"[MedicalRAG] Failed to check collection existence: {str(e)}")
            # Continue anyway, let it fail in the next step if it's a real issue

        # Qdrant vector store
        vector_store = QdrantVectorStore.from_existing_collection(
            embedding=embeddings,
            url=settings.QDRANT_URL,
            api_key=settings.QDRANT_API_KEY,
            collection_name=collection_name
        )
        
        retriever = vector_store.as_retriever(search_kwargs={"k": 2})
        context_docs = retriever.invoke(question)
        
        # Convert to serializable format
        context_results = [
            {
                "pageContent": doc.page_content,
                "metadata": doc.metadata
            }
            for doc in context_docs
        ]
        
        print(f"[MedicalRAG] Retrieved {len(context_results)} context chunks")
        
        # Debug: Print a snippet of each chunk to see what's actually there
        for i, res in enumerate(context_results):
            content_snippet = res['pageContent'][:50].replace('\n', ' ')
            print(f"[MedicalRAG] Chunk {i+1} snippet: \"{content_snippet}...\" (Len: {len(res['pageContent'])})")
        
    except Exception as e:
        print(f"[MedicalRAG] Retrieval failed: {str(e)}")
        print("[MedicalRAG] Continuing with empty context")
    
    return context_results


def generate_medical_response(question: str, context: List[Dict]) -> Dict:
    """
    Generate response using LLM with retrieved context
    
    Args:
        question: User's question
        context: Retrieved context documents
        
    Returns:
        Response dictionary
    """
    # If no context, return empty state message
    if len(context) == 0:
        print("[MedicalRAG] No context - returning empty state")
        return {
            "message": "No relevant information was found in the uploaded medical records for this query. Please upload documents first using the upload feature.",
            "isEmpty": True
        }
    
    # Format context for better LLM readability
    formatted_context = ""
    for i, doc in enumerate(context, 1):
        source = doc.get("metadata", {}).get("source", "Unknown")
        page = doc.get("metadata", {}).get("page", "N/A")
        formatted_context += f"--- DOCUMENT CHUNK {i} (Source: {source}, Page: {page}) ---\n"
        formatted_context += f"{doc['pageContent']}\n\n"
    
    print(f"[MedicalRAG] Formatted context length: {len(formatted_context)}")
    # print(f"--- CONTEXT DEBUG ---\n{formatted_context}\n--- END DEBUG ---") # Uncomment to debug full context
    
    prompt = f"""You are MediRAG, a specialized medical analyst. Your goal is to provide accurate answers about a patient's medical records based ONLY on the provided context chunks.

## GUIDELINES
1. **STRICT GROUNDING**: Answers must be derived exclusively from the "RETRIEVED MEDICAL CONTEXT" below.
2. **MISSING DATA**: If the context does not contain the answer (e.g., if you are asked for history and it's not there), state: "The provided medical records do not contain information regarding [Topic]."
3. **CITATIONS**: When possible, mention the Source or Page number from the chunk header.
4. **GREETINGS**: If the user just says "hi" or similar, provide a friendly greeting as a medical assistant.

## RETRIEVED MEDICAL CONTEXT:
{formatted_context}
"""
    
    print("[MedicalRAG] Calling Cohere API...")
    
    try:
        cohere_client = CohereClient(api_key=settings.COHERE_API_KEY)
        
        # Retry logic for 502/server errors
        max_retries = 3
        retry_delay = 2
        
        for attempt in range(max_retries):
            try:
                response = cohere_client.chat(
                    model="command-r-plus-08-2024",
                    messages=[
                        {"role": "system", "content": prompt},
                        {"role": "user", "content": question}
                    ]
                )
                
                # Extract answer
                answer = ""
                if response.message and response.message.content:
                    for content_block in response.message.content:
                        if hasattr(content_block, 'text'):
                            answer = content_block.text
                            break
                
                print(f"[MedicalRAG] LLM response length: {len(answer)}")
                
                return {
                    "message": answer,
                    "context": context
                }
                
            except Exception as e:
                error_msg = str(e)
                if "502" in error_msg and attempt < max_retries - 1:
                    print(f"[MedicalRAG] Cohere 502 error (attempt {attempt + 1}/{max_retries}), retrying...")
                    time.sleep(retry_delay)
                    retry_delay *= 2
                    continue
                else:
                    raise
        
    except Exception as e:
        print(f"[MedicalRAG] Error: {str(e)}")
        
        # Fallback: return raw context
        if context:
            fallback_message = "## Retrieved Medical Records\n\n"
            fallback_message += "*Note: LLM service temporarily unavailable. Showing raw retrieved context.*\n\n"
            
            for i, doc in enumerate(context, 1):
                fallback_message += f"### Document Chunk {i}\n\n"
                fallback_message += f"{doc['pageContent']}\n\n"
                if doc.get('metadata'):
                    fallback_message += f"**Source:** {doc['metadata']}\n\n"
            
            fallback_message += "\n---\n*Please try again in a moment when the AI service is available for enhanced responses.*"
            
            return {
                "message": fallback_message,
                "context": context,
                "fallback": True
            }
        
        raise Exception(str(e))


def chat_with_medical_rag(question: str, user_id: str) -> Dict:
    """
    Chat with medical RAG system
    
    Args:
        question: User's question
        user_id: User ID
        
    Returns:
        Response dictionary
    """
    print(f"[MedicalRAG] Query: \"{question}\" | userId: {user_id}")
    
    # Retrieve context
    context = retrieve_medical_context(question, user_id)
    
    # Generate response
    response = generate_medical_response(question, context)
    
    return response
