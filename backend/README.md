# NeuralHub Backend - AI Agent Platform

A modular FastAPI backend designed for easy AI agent integration. Add new agents by creating just 3 files!

## 🚀 Quick Start

### Installation

```bash
cd backend-fastapi

# Option 1: Use PowerShell script (Windows)
.\start-dev.ps1

# Option 2: Manual setup
python -m venv venv
venv\Scripts\activate    # Windows
pip install -r requirements.txt
python -m src.main
```

### Configuration

Copy `.env.example` to `.env` and configure:

```env
COHERE_API_KEY=your_cohere_key
QDRANT_API_KEY=your_qdrant_key
QDRANT_URL=https://your-qdrant-url
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_key
CLOUDINARY_API_SECRET=your_cloudinary_secret
DATABASE_URL=postgresql://user:pass@host:port/db
REDIS_URL=redis://host:port
PORT=5003
```

### Run

```bash
# Terminal 1: API Server
.\start-dev.ps1
# or
python -m src.main

# Terminal 2: Background Worker
.\start-worker.ps1
# or
python -m src.worker_runner
```

### Access Points
- **API**: http://localhost:5003
- **Interactive Docs**: http://localhost:5003/docs
- **Health Check**: http://localhost:5003/health

## 📁 Project Structure

```
backend-fastapi/
├── src/
│   ├── routes/              # API endpoints (thin layer)
│   │   ├── patient_routes.py
│   │   └── agents/
│   │       └── medical_rag_routes.py
│   ├── controllers/         # Request handling & validation
│   │   ├── patient_controller.py
│   │   └── agents/
│   │       └── medical_rag_controller.py
│   ├── services/           # Core business logic
│   │   ├── patient_service.py
│   │   ├── media_service.py
│   │   └── agents/
│   │       └── medical_rag_service.py
│   ├── config.py           # Configuration management
│   ├── database.py         # Database models
│   ├── queue.py            # Job queue
│   ├── worker.py           # Background jobs
│   ├── worker_runner.py    # Worker entry point
│   └── main.py             # App initialization
├── prisma/                 # Database schema
├── .env                    # Environment variables
├── Dockerfile              # Docker configuration
├── Procfile                # Heroku deployment
├── requirements.txt        # Python dependencies
└── start-*.ps1             # Convenience scripts
```

## 🏗️ Architecture

### 3-Layer Pattern

```
Request Flow:
Frontend → Routes → Controllers → Services → External APIs/DB

┌────────────────┐
│    Routes      │  ← Define HTTP endpoints
├────────────────┤
│  Controllers   │  ← Handle errors, coordinate logic
├────────────────┤
│   Services     │  ← Implement business logic & AI
└────────────────┘
```

### Why This Structure?

- ✅ **Easy to extend** - Add new agents in 3 files
- ✅ **Clear separation** - Each layer has single responsibility
- ✅ **Testable** - Mock services in tests
- ✅ **Maintainable** - Small, focused files (~70 lines each)
- ✅ **Professional** - Industry-standard pattern

## 🤖 Current Agent: Medical RAG

Retrieval-Augmented Generation for medical documents.

### Features
- Upload medical PDFs
- Semantic search with Qdrant vector database
- Context-aware responses with Cohere LLM
- Automatic document chunking and embedding
- Background processing with Redis Queue

### Endpoints

**Upload Document:**
```bash
POST /upload/
Content-Type: multipart/form-data

file: <pdf-file>
userId: user123
```

**Get Documents:**
```bash
GET /pdfs/{userId}
```

**Chat with Documents:**
```bash
GET /chat?question=What medications am I taking?&userId=user123
```

### Flow Diagram

```
Upload Flow:
User uploads PDF → Cloudinary → Database → Redis Queue
                                              ↓
                                         Worker Process
                                              ↓
                                    PDF → Text → Chunks → Embeddings → Qdrant

Chat Flow:
User asks question → Qdrant (retrieve context) → Cohere LLM → Response
```

## 🔧 Adding a New Agent

Follow this 4-step pattern to add any new agent:

### Step 1: Create Service

`src/services/agents/your_agent_service.py`

```python
from typing import Dict

def chat_with_your_agent(message: str, user_id: str) -> Dict:
    """Implement your agent logic here"""
    # Your AI/LLM logic
    # Vector DB queries
    # Data processing
    return {"message": "Agent response"}
```

### Step 2: Create Controller

`src/controllers/agents/your_agent_controller.py`

```python
from fastapi import HTTPException
from src.services.agents import your_agent_service

def handle_chat(message: str, user_id: str) -> Dict:
    try:
        return your_agent_service.chat_with_your_agent(message, user_id)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
```

### Step 3: Create Routes

`src/routes/agents/your_agent_routes.py`

```python
from fastapi import APIRouter, Query
from src.controllers.agents import your_agent_controller

router = APIRouter(prefix="/your-agent", tags=["Your Agent"])

@router.get("/chat")
async def chat(
    message: str = Query(...),
    userId: str = Query(...)
):
    return your_agent_controller.handle_chat(message, userId)
```

### Step 4: Register in Main

`src/main.py`

```python
# Add import
from src.routes.agents import your_agent_routes

# Register router
app.include_router(your_agent_routes.router)
```

**Done!** Your agent is now live at `/your-agent/chat` 🎉

## 📚 API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | Root endpoint |
| GET | `/health` | Health check (database + redis) |
| GET | `/docs` | Interactive API documentation |
| POST | `/upload/` | Upload PDF document |
| GET | `/pdfs/{userId}` | Get user's documents |
| GET | `/chat` | Medical RAG chat endpoint |

## 🗄️ Database

### SQLAlchemy Models

```python
class Pdf(Base):
    __tablename__ = "Pdf"
    id = Column(String, primary_key=True)
    userId = Column(String, nullable=False, index=True)
    pdfUrl = Column(String, nullable=False)
    originalName = Column(String, nullable=False)
```

### Prisma Schema

Located in `prisma/schema.prisma` - maintained for compatibility but SQLAlchemy is used for Python operations.

## 🔄 Background Jobs

### Architecture

```
Upload → Enqueue Job → Redis Queue → Worker picks up → Process PDF
                                                             ↓
                                                    Store in Qdrant
```

### Worker Process

Run in separate terminal:
```bash
python -m src.worker_runner
```

The worker handles:
1. PDF download from Cloudinary
2. Text extraction with PyPDFLoader
3. Chunking (1000 chars, 200 overlap)
4. Embedding generation with Cohere
5. Storage in Qdrant vector database

## 🧪 Testing

### Interactive Testing

Visit http://localhost:5003/docs for Swagger UI

### Health Check

```bash
curl http://localhost:5003/health
```

Response:
```json
{
  "status": "ok",
  "checks": {
    "database": "ok",
    "redis": "ok"
  }
}
```

### API Testing Script

```bash
.\test-api.ps1
```

## 🔐 Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `COHERE_API_KEY` | Cohere API key for LLM & embeddings | ✅ Yes |
| `QDRANT_API_KEY` | Qdrant vector database API key | ✅ Yes |
| `QDRANT_URL` | Qdrant instance URL | ✅ Yes |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name | ✅ Yes |
| `CLOUDINARY_API_KEY` | Cloudinary API key | ✅ Yes |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret | ✅ Yes |
| `DATABASE_URL` | PostgreSQL connection string | ✅ Yes |
| `REDIS_URL` | Redis connection string | ✅ Yes |
| `OPENAI_API_KEY` | OpenAI API key (optional) | ❌ No |
| `PORT` | Server port | ❌ No (default: 5003) |

## 🛠️ Tech Stack

- **Framework**: FastAPI 0.100+
- **Database**: PostgreSQL + SQLAlchemy
- **Vector DB**: Qdrant
- **LLM**: Cohere (command-r-plus-08-2024)
- **Embeddings**: Cohere (embed-english-v3.0)
- **Queue**: Redis Queue (RQ)
- **Storage**: Cloudinary
- **AI Framework**: LangChain
- **PDF Processing**: PyPDFLoader

## 🐳 Docker Deployment

### Build and Run

```bash
docker build -t neuralhub-backend .
docker run -p 5003:5003 --env-file .env neuralhub-backend
```

### Docker Compose

```yaml
version: '3.8'
services:
  api:
    build: .
    ports:
      - "5003:5003"
    env_file:
      - .env
  worker:
    build: .
    command: python -m src.worker_runner
    env_file:
      - .env
```

## 🚀 Deployment

### Heroku

```bash
# Update Procfile (already configured)
web: uvicorn src.main:app --host 0.0.0.0 --port $PORT
worker: python -m src.worker_runner

# Deploy
git push heroku main

# Sync environment variables
.\sync-env-to-heroku.ps1
```

### Railway / Render

Set environment variables and deploy with:
- Build command: `pip install -r requirements.txt`
- Start command: `uvicorn src.main:app --host 0.0.0.0 --port $PORT`

## 🔍 Troubleshooting

### Common Issues

**ModuleNotFoundError: No module named 'src'**
```bash
# Make sure you're in backend-fastapi directory
cd backend-fastapi
python -m src.main
```

**Redis connection failed**
```bash
# Check REDIS_URL in .env
# Ensure Redis is running
```

**Database connection error**
```bash
# Verify DATABASE_URL in .env
# Check PostgreSQL is accessible
```

**Port already in use**
```bash
# Change PORT in .env
# Or kill process using port 5003
```

## 📊 Project Stats

- **Total Files**: 17
- **Lines of Code**: ~1,200
- **Average File Size**: 70 lines
- **Largest File**: medical_rag_service.py (145 lines)
- **Architecture**: 3-layer (Routes → Controllers → Services)

## 💡 Best Practices

1. **Keep services focused** - One responsibility per service
2. **Use type hints** - Makes code self-documenting
3. **Log extensively** - All layers have clear logging
4. **Handle errors** - Controllers catch and format errors
5. **Test in isolation** - Test services independently
6. **Follow the pattern** - Use existing agents as templates

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/new-agent`
3. Follow the 3-file pattern for new agents
4. Test thoroughly with `/docs` and health checks
5. Commit changes: `git commit -m "Add new agent"`
6. Push and create Pull Request

## 📄 License

MIT License

---

**NeuralHub Backend v2.0** - Built for easy AI agent integration 🚀
