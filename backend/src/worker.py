import time
import os
import requests

def process_reminder_alerts():
    """
    Background job to detect due reminders, 'send' alerts (log),
    and detect missed doses.
    """
    print(f"[ReminderWorker] Starting alert check at {time.ctime()}")
    
    # 1. Access DB (using existing infrastructure)
    from src.database import SessionLocal, Reminder, Medication
    from datetime import datetime, timedelta
    
    db = SessionLocal()
    try:
        now = datetime.utcnow()
        # ── 1. Process Due Reminders ──────────────────────────────────────
        due_reminders = db.query(Reminder).filter(
            Reminder.sent == False,
            Reminder.scheduledTime <= now
        ).all()
        
        for rem in due_reminders:
            med = db.query(Medication).filter(Medication.id == rem.medicationId).first()
            med_name = med.medicationName if med else "Unknown"
            
            print(f"[ALERT] 🔔 Medication Due: {med_name} (Scheduled: {rem.scheduledTime})")
            
            rem.sent = True
        
        # ── 2. Detect Missed Doses ────────────────────────────────────────
        # A dose is missed if it was scheduled > 1 hour ago and not logged
        # This requires checking the DoseLog table
        from src.database import DoseLog
        
        grace_period = timedelta(hours=1)
        missed_threshold = now - grace_period
        
        # This query is simplified for the example
        # In a real app, query all pending reminders that are now > 1 hour old
        # and check if a corresponding DoseLog exists
        
        db.commit()
        print(f"[ReminderWorker] Processed {len(due_reminders)} reminders.")
        
    except Exception as e:
        print(f"[ReminderWorker] ERROR: {str(e)}")
    finally:
        db.close()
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
        import tempfile
        with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
            tmp.write(pdf_bytes)
            temp_file = tmp.name

        # ── 2. Load PDF pages ────────────────────────────────────────────────
        print(f"[Job {job_id}] Loading PDF with PyPDFLoader...")
        loader = PyPDFLoader(temp_file)
        docs = loader.load()
        print(f"[Job {job_id}] ✅ PDF loaded — {len(docs)} page(s)")
        
        # Log content check
        total_text_len = sum(len(d.page_content) for d in docs)
        print(f"[Job {job_id}] Total extracted text length: {total_text_len} characters")

        if len(docs) == 0:
            raise Exception("PyPDFLoader returned 0 pages.")
        
        if total_text_len < 10:
            print(f"[Job {job_id}] ⚠️ WARNING: Very little text extracted. Is this a scanned image PDF?")
        
        # Log preview of first page
        preview = docs[0].page_content[:200].replace("\n", " ") if docs else ""
        print(f"[Job {job_id}] Page 1 preview: \"{preview}...\"")
        
        # Clean up temp file
        if os.path.exists(temp_file):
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
        
        print(f"[Job {job_id}] Storing {len(chunks)} chunk(s) to Qdrant (force_recreate=True)...")
        print(f"[Job {job_id}] Qdrant URL: {settings.QDRANT_URL}")
        
        # Log first chunk preview
        if chunks:
            chunk_preview = chunks[0].page_content[:100].replace("\n", " ")
            print(f"[Job {job_id}] First chunk preview: \"{chunk_preview}...\"")

        vector_store = QdrantVectorStore.from_documents(
            chunks,
            embeddings,
            url=settings.QDRANT_URL,
            api_key=settings.QDRANT_API_KEY,
            collection_name=collection_name,
            force_recreate=True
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
