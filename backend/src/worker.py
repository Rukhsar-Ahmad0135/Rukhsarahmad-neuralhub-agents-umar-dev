"""
Background worker for processing PDF files
This should be run as a separate process: python -m src.worker_runner
"""
import os
import time
from io import BytesIO
import requests
from langchain_community.document_loaders import PyPDFLoader
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_cohere import CohereEmbeddings
from langchain_qdrant import QdrantVectorStore
from qdrant_client import QdrantClient
from src.config import get_settings

# Load settings
settings = get_settings()


def process_pdf_job(file_path: str, original_name: str, user_id: str):
    """
    Process a PDF file: download, extract text, chunk, embed, and store in Qdrant
    
    Args:
        file_path: URL to the PDF file
        original_name: Original filename
        user_id: User ID who uploaded the file
    """
    start_time = time.time()
    job_id = f"{user_id}_{int(start_time)}"
    
    print(f"\n[Job {job_id}] ========== STARTED ==========")
    print(f"[Job {job_id}] Payload:")
    print(f"[Job {job_id}]   filePath: {file_path}")
    print(f"[Job {job_id}]   originalName: {original_name}")
    print(f"[Job {job_id}]   userId: {user_id}")
    
    collection_name = f"notebook-{user_id}"
    print(f"[Job {job_id}] Target Qdrant collection: {collection_name}")
    
    try:
        # ── 1. Fetch PDF from Cloudinary ─────────────────────────────────────
        print(f"[Job {job_id}] Fetching PDF from: {file_path}")
        response = requests.get(file_path, timeout=30)
        print(f"[Job {job_id}] HTTP status: {response.status_code}")
        
        if not response.ok:
            raise Exception(f"HTTP {response.status_code}: {response.reason}")
        
        pdf_bytes = response.content
        print(f"[Job {job_id}] ✅ PDF fetched — {len(pdf_bytes)} bytes")
        
        # Save to temporary file for PyPDFLoader
        temp_file = f"/tmp/{job_id}.pdf"
        with open(temp_file, "wb") as f:
            f.write(pdf_bytes)
        
        # ── 2. Load PDF pages ────────────────────────────────────────────────
        print(f"[Job {job_id}] Loading PDF with PyPDFLoader...")
        loader = PyPDFLoader(temp_file)
        docs = loader.load()
        print(f"[Job {job_id}] ✅ PDF loaded — {len(docs)} page(s)")
        
        if len(docs) == 0:
            raise Exception("PyPDFLoader returned 0 pages. The PDF may be corrupted or password-protected.")
        
        # Log preview of first page
        preview = docs[0].page_content[:200].replace("\n", " ") if docs else ""
        print(f"[Job {job_id}] Page 1 preview: \"{preview}...\"")
        
        # Clean up temp file
        os.remove(temp_file)
        
        # ── 3. Split into chunks ─────────────────────────────────────────────
        print(f"[Job {job_id}] Splitting into chunks (size=1000, overlap=200)...")
        text_splitter = RecursiveCharacterTextSplitter(
            chunk_size=1000,
            chunk_overlap=200
        )
        chunks = text_splitter.split_documents(docs)
        print(f"[Job {job_id}] ✅ {len(chunks)} chunk(s) created")
        
        if len(chunks) == 0:
            raise Exception("Text splitter produced 0 chunks — the PDF likely contains no extractable text.")
        
        # Log chunk sizes
        chunk_lengths = [len(c.page_content) for c in chunks]
        print(f"[Job {job_id}] Chunk lengths — min: {min(chunk_lengths)}, max: {max(chunk_lengths)}, avg: {sum(chunk_lengths) // len(chunk_lengths)}")
        
        # ── 4. Embed + store in Qdrant ───────────────────────────────────────
        print(f"[Job {job_id}] Initialising Cohere embeddings (embed-english-v3.0)...")
        embeddings = CohereEmbeddings(
            cohere_api_key=settings.COHERE_API_KEY,
            model="embed-english-v3.0"
        )
        
        print(f"[Job {job_id}] Storing {len(chunks)} chunk(s) to Qdrant...")
        print(f"[Job {job_id}] Qdrant URL: {settings.QDRANT_URL}")
        
        vector_store = QdrantVectorStore.from_documents(
            chunks,
            embeddings,
            url=settings.QDRANT_URL,
            api_key=settings.QDRANT_API_KEY,
            collection_name=collection_name,
            force_recreate=False
        )
        
        # Verify storage
        print(f"[Job {job_id}] Verifying storage with a test query...")
        first_page_content = docs[0].page_content[:50] if docs else "test"
        test_results = vector_store.similarity_search(first_page_content, k=1)
        print(f"[Job {job_id}] ✅ Verification: {len(test_results)} result(s) returned from Qdrant")
        
        elapsed = time.time() - start_time
        print(f"[Job {job_id}] ✅ COMPLETED in {elapsed:.1f}s — {len(chunks)} chunks stored to \"{collection_name}\"")
        print(f"[Job {job_id}] ==============================\n")
        
        return {
            "status": "success",
            "chunks": len(chunks),
            "collection": collection_name,
            "elapsed": elapsed
        }
        
    except Exception as e:
        print(f"[Job {job_id}] ❌ FAILED: {str(e)}")
        print(f"[Job {job_id}] ==============================\n")
        raise
