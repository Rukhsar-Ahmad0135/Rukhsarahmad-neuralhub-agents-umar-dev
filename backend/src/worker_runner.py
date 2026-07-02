"""
Worker runner for background job processing
Run this in a separate terminal: python -m src.worker_runner
"""
import sys
from rq import Worker, SimpleWorker
from rq.timeouts import BaseDeathPenalty
from src.queue import redis_conn, file_processing_queue
from src.config import get_settings

settings = get_settings()


# Windows-compatible death penalty that doesn't use SIGALRM
class WindowsDeathPenalty(BaseDeathPenalty):
    """Death penalty that does nothing - for Windows compatibility"""
    def setup_death_penalty(self):
        # Do nothing - no SIGALRM on Windows
        pass
    
    def cancel_death_penalty(self):
        # Do nothing
        pass


if __name__ == "__main__":
    print("\n========== RQ WORKER STARTING ==========")
    print(f"[Worker] Listening to queue: {file_processing_queue.name}")
    print(f"[Worker] Redis URL: {settings.REDIS_URL.split('@')[0]}@...")
    
    # Use SimpleWorker on Windows (no fork support)
    if sys.platform == 'win32':
        print("[Worker] Using SimpleWorker (Windows mode)")
        worker = SimpleWorker([file_processing_queue], connection=redis_conn)
        # Override the death penalty class to prevent SIGALRM usage
        worker.death_penalty_class = WindowsDeathPenalty
        print("[Worker] Death penalty disabled (Windows compatibility)")
    else:
        print("[Worker] Using standard Worker (Unix mode)")
        worker = Worker([file_processing_queue], connection=redis_conn)
    
    print("=========================================\n")
    
    worker.work()
