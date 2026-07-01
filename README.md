# NeuralHub 

> Enterprise-grade multi-agent healthcare platform for secure patient workspace environments, real-time retrieval, and AI-powered clinical reasoning.

---

## Table of Contents

- [Overview](#overview)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Architecture & Data Flows](#architecture--data-flows)
- [Environment Variables](#environment-variables)
- [Working Instructions](#working-instructions)

---

## Overview

NeuralHub is a high-contrast, multi-agent healthcare platform engineered to provide medical professionals with secure patient workspace environments, robust validation schemas, and real-time retrieval capabilities across distributed knowledge indices.

The platform enforces strict separation of concerns — the Next.js client interacts exclusively via verified API controllers. No loose connections, raw schema queries, or direct external vector evaluation loops may occur outside the dedicated FastAPI services layer.

**Two core AI agents power the platform:**

- **Medical RAG Agent** — Semantic document retrieval over indexed clinical records using LangChain + Qdrant + Cohere.
- **Therapy Assistant Agent** — Conversational behavioral agent using session memory from PostgreSQL without broad vector indexing.

---

## Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend Core | Next.js (App Router, TypeScript) | SSR, type-safe routing, structural code optimization |
| Visual System | Tailwind CSS + Shadcn UI | High-contrast minimalist accessibility design |
| Auth | Clerk Managed Auth SDK | Compliance token issuance, security isolation |
| API Engine | Python + FastAPI | Decoupled application logic, multi-route ingestion |
| Relational DB | PostgreSQL (Neon) + Prisma ORM | Patient files, audit records, deterministic meta-logs |
| Vector Store | Qdrant Vector DB | Semantic multi-tenant vector indexes, sub-second retrieval |
| Media Storage | Cloudinary | Managed stream storage for raw clinical media |
| AI / Agents | LangChain + Cohere LLM API | Prompt state tracking, chunk graphs, multi-turn reasoning |

---

## Project Structure

```
NeuralHub/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   ├── src/
│   │   ├── routes/
│   │   │   ├── auth_routes.py
│   │   │   ├── patient_routes.py
│   │   │   └── agents/
│   │   │       ├── medical_rag_routes.py
│   │   │       └── therapy_agent_routes.py
│   │   ├── controllers/
│   │   │   ├── auth_controller.py
│   │   │   ├── patient_controller.py
│   │   │   └── agents/
│   │   │       ├── medical_rag_controller.py
│   │   │       └── therapy_agent_controller.py
│   │   ├── services/
│   │   │   ├── auth_service.py
│   │   │   ├── patient_service.py
│   │   │   ├── media_service.py
│   │   │   └── agents/
│   │   │       ├── medical_rag_service.py
│   │   │       └── therapy_agent_service.py
│   │   ├── main.py
│   │   ├── worker.py
│   │   └── patient_dummy_info.json
│   ├── Dockerfile
│   ├── compose.yaml
│   └── requirements.txt
└── frontend/
    ├── app/
    │   ├── login/page.tsx
    │   ├── signup/page.tsx
    │   ├── dashboard/
    │   │   ├── page.tsx
    │   │   ├── layout.tsx
    │   │   ├── medical-rag/
    │   │   │   └── page.tsx
    │   │   └── therapy-agent/
    │   │       └── page.tsx
    │   └── globals.css
    ├── components/
    │   ├── ui/
    │   └── dashboard/
    └── lib/
        ├── commonFunctions.ts
        └── getUser.ts
```

---

## Architecture & Data Flows

### Document Ingestion Pipeline (RAG)

1. **File Submission** — Next.js client accepts clinical documents via an authenticated upload field, streaming the payload as multipart form-data to the FastAPI server.
2. **Cloud Media Sync** — The media service uploads the byte stream to Cloudinary and receives a secure URL + asset metadata.
3. **Database Record** — Prisma writes a file row to PostgreSQL, mapping the patient profile ID to the Cloudinary URL.
4. **Chunk Parsing** — The async worker parses document text via LangChain document loaders, splitting into overlapping token windows.
5. **Vector Indexing** — Cohere Embeddings converts chunks to float arrays, which are pushed to Qdrant alongside parent record keys.

### Agent Execution

**Medical RAG Agent** — `POST /api/agents/medical-rag/query`

Instantiates a LangChain RetrievalQA chain, queries Qdrant for matching document vectors, merges them into a system context, and uses the Cohere Chat API to return precise clinical reasoning responses.

**Therapy Assistant Agent** — `POST /api/agents/therapy/chat`

Bypasses vector indexing entirely. Extracts conversational history from PostgreSQL, bundles it into prompt memory maps, and evaluates using specialized behavioral context instructions via Cohere.

---

## Environment Variables

> Never commit `.env` files to version control. Both are already listed in `.gitignore`.

---

### Backend — `backend/.env`
#### Important Instructions For Backend .env file
- All contributors share the same credentials for Cohere, Cloudinary, Redis, and Clerk — ask the project lead for these values.

- **Qdrant is per-agent.** If your agent uses a vector database, you must add your own dedicated Qdrant collection credentials using the naming convention below:

```
AgentName_QDRANT_API_KEY=
AgentName_QDRANT_URL=
```

For example, the Medical RAG agent uses `Medical_Rag_QDRANT_API_KEY` and `Medical_Rag_QDRANT_URL`. Follow the same pattern for any new agent you build.

```env
# Cohere API Key (shared — do not change)
COHERE_API_KEY=

# Clerk SDK (shared — do not change)
CLERK_SECRET_KEY=

# Database
DATABASE_URL=""

# Redis (shared — do not change)
REDIS_URL=

# Cloudinary (shared — do not change)
CLOUDINARY_URL=
CLOUDINARY_API_SECRET=
CLOUDINARY_API_KEY=
CLOUDINARY_CLOUD_NAME=

# ─── Per-Agent Qdrant Credentials ─────────────────────────────────────────────
# Only add a block here if your agent uses a vector database.
# Follow the naming convention: AgentName_QDRANT_API_KEY / AgentName_QDRANT_URL

# Medical RAG Agent
Medical_Rag_QDRANT_API_KEY=
Medical_Rag_QDRANT_URL=

# Add your agent's block below this line, e.g.:
# YourAgent_QDRANT_API_KEY=
# YourAgent_QDRANT_URL=
```

---

### Frontend — `frontend/.env.local`

The frontend uses Clerk for authentication and communicates with the backend via the API base URL. For local development, uncomment the localhost lines.

```env
# Clerk (shared — do not change)
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_YXdha2Utc2NvcnBpb24tMTQuY2xlcmsuYWNjb3VudHMuZGV2JA
CLERK_SECRET_KEY=sk_test_f07X7W8JOEbtR5fbtH1zRdaClkV9OJ5z7066MVRsZw

# API Base URL
# Uncomment the lines below for local development:
# NEXT_PUBLIC_API_BASE=http://localhost:5003
# BACKEND_URL=http://localhost:5003
```

---

## Working Instructions

### Branch Protection Rules

The `main` branch is **protected**. Direct pushes are not allowed.

Every contributor must follow this workflow:

**1. Create a new branch from `main`**

Use a descriptive, scoped name:

```bash
git checkout main
git pull origin main
git checkout -b feature/your-feature-name
```

**2. Make your changes, then commit**

```bash
git add .
git commit -m "feat: brief description of what you did"
```

**3. Push your branch to origin**

```bash
git push origin feature/your-feature-name
```

**4. Open a Pull Request**

Go to the repository on GitHub and open a Pull Request from your branch into `main`. Add a clear description of what your PR does and request a review.

> PRs without descriptions will not be reviewed.

---

### Backend — Adding a New Agent

Each agent in the backend must have **exactly three files**, one in each of the following folders:

```
src/routes/agents/your_agent_routes.py
src/controllers/agents/your_agent_controller.py
src/services/agents/your_agent_service.py
```

After creating these files, **register the agent's router in `src/main.py`**:

```python
# src/main.py
from src.routes.agents.your_agent_routes import router as your_agent_router

app.include_router(your_agent_router, prefix="/api/agents/your-agent")
```

No agent routes should be registered anywhere else. `main.py` is the single entry point for all route mounting.

---

### Frontend — Adding a New Agent

Each agent gets **one dedicated folder** inside `frontend/app/dashboard/`:

```
frontend/app/dashboard/your-agent-name/
```

**Rules for frontend contributions:**

- All code for your agent goes inside your agent's designated folder under `dashboard/`. Do not place agent-specific code anywhere else in the `app/` directory.
- Create a `_ReuseableComponents/` folder inside your agent folder for any components used only by that agent:

```
frontend/app/dashboard/your-agent-name/
├── page.tsx
├── layout.tsx                   (optional)
├── _ReuseableComponents/
│   ├── YourComponent.tsx
│   └── AnotherComponent.tsx
└── some-nested-route/           (nested routes are allowed)
    └── page.tsx
```

- Nested routes and sub-folders are fully supported within your designated agent folder.
- Shared/global components that are used across multiple agents should go in `frontend/components/`, not inside an agent folder.
