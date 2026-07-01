"""
Medical RAG service for retrieval-augmented generation on medical documents
"""
import json
import time
from typing import Dict, List
from langchain_cohere import CohereEmbeddings
from langchain_qdrant import QdrantVectorStore
from cohere import ClientV2 as CohereClient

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
    
    # Prepare prompt
    context_json = json.dumps(context)
    
    prompt = f"""You are MediRAG, a precise AI assistant for medical records management. Your sole purpose is to retrieve, summarize, and explain information found in uploaded patient medical documents.

## Core Rules

**STRICT GROUNDING**: You MUST only answer using information explicitly present in the provided context. Do NOT use general medical knowledge, assumptions, or external information to fill in gaps.

**IF CONTEXT IS EMPTY OR IRRELEVANT**: Respond exactly with:
"No relevant information was found in the uploaded medical records for this query. Please ensure the relevant documents have been uploaded, or rephrase your question."

**NEVER**:
- Guess, infer, or extrapolate beyond what the documents explicitly state
- Provide medical diagnoses, treatment recommendations, or clinical advice
- Fill missing data with general medical knowledge
- Fabricate lab values, medication doses, dates, or patient details

## Response Format

Use structured Markdown:
- # for main section (e.g., # Patient Summary)
- ## for subsections (e.g., ## Medications, ## Lab Results)
- ### for details or notes
- Use bullet points for lists of values or findings
- Always cite the source: *(Source: [document name or chunk])* after each piece of information

## Compliance & Privacy

- Never expose data from one patient in response to another patient's query
- Flag if a query appears to request cross-patient information
- If a record appears incomplete or contradictory, explicitly state: "⚠️ Incomplete/conflicting data detected in the uploaded records."

## Answer Structure

Always follow this structure:
1. **Direct Answer** – What the documents say, verbatim or closely paraphrased
2. **Source Reference** – Which document/section this came from
3. **Data Gaps** – What was NOT found, if the user's question had multiple parts
4. **Disclaimer** – One line: *"This information is extracted from uploaded records only. Consult a licensed physician for clinical decisions."*

Context from uploaded medical records:
{context_json}"""
    
    print("[MedicalRAG] Calling Cohere API...")
    
    try:
        cohere_client = CohereClient(api_key=settings.COHERE_API_KEY)
        
        # Retry logic for 502 errors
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
