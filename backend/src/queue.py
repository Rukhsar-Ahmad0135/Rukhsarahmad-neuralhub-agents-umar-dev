"""
Redis Queue (RQ) job queue management
"""
import sys
import redis
from rq import Queue
from src.config import get_settings

settings = get_settings()

# Parse Redis URL
redis_url = settings.REDIS_URL
redis_tls = redis_url.startswith("rediss://")
print(f"[Redis] scheme={redis_url.split('://')[0]} tls={redis_tls}")

# Create Redis connection
redis_conn = redis.from_url(
    redis_url,
    ssl_cert_reqs=None if redis_tls else None,
    decode_responses=False
)

# Create RQ queue
file_processing_queue = Queue("file-processing", connection=redis_conn)

print("[Queue] Connected to Redis")


def enqueue_file_processing(file_path: str, original_name: str, user_id: str):
    """
    Enqueue a file processing job
    
    Args:
        file_path: URL to the PDF file
        original_name: Original filename
        user_id: User ID who uploaded the file
        
    Returns:
        Job ID
    """
    from src.worker import process_pdf_job
    
    # On Windows, disable job timeout (SIGALRM not available)
    # On Unix/Linux, use 10-minute timeout
    timeout = -1 if sys.platform == 'win32' else "10m"
    
    job = file_processing_queue.enqueue(
        process_pdf_job,
        file_path=file_path,
        original_name=original_name,
        user_id=user_id,
        job_timeout=timeout
    )
    
    print(f"[Queue] Job enqueued: {job.id} (timeout={timeout})")
    return job.id
