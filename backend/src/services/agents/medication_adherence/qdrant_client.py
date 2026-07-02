import os
from qdrant_client import QdrantClient

QDRANT_URL = os.getenv("Medical_Rag_QDRANT_URL") or os.getenv("QDRANT_URL")
QDRANT_API_KEY = os.getenv("Medical_Rag_QDRANT_API_KEY") or os.getenv("QDRANT_API_KEY")

client = QdrantClient(
    url=QDRANT_URL,
    api_key=QDRANT_API_KEY
)