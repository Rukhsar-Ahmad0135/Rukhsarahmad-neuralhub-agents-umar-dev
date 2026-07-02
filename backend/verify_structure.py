"""
Verify the new modular structure is correctly set up
Run: python verify_structure.py
"""
import os
import sys
from pathlib import Path

def check_file(filepath, description):
    """Check if a file exists"""
    if os.path.exists(filepath):
        print(f"✅ {description}")
        return True
    else:
        print(f"❌ {description} - NOT FOUND")
        return False

def main():
    print("\n" + "="*60)
    print("NeuralHub Backend - Structure Verification")
    print("="*60 + "\n")
    
    base_dir = Path(__file__).parent
    all_good = True
    
    # Core files
    print("📁 Core Files:")
    all_good &= check_file(base_dir / "src" / "__init__.py", "src/__init__.py")
    all_good &= check_file(base_dir / "src" / "main.py", "src/main.py")
    all_good &= check_file(base_dir / "src" / "config.py", "src/config.py")
    all_good &= check_file(base_dir / "src" / "database.py", "src/database.py")
    all_good &= check_file(base_dir / "src" / "queue.py", "src/queue.py")
    all_good &= check_file(base_dir / "src" / "worker.py", "src/worker.py")
    all_good &= check_file(base_dir / "src" / "worker_runner.py", "src/worker_runner.py")
    
    # Routes
    print("\n📁 Routes:")
    all_good &= check_file(base_dir / "src" / "routes" / "__init__.py", "src/routes/__init__.py")
    all_good &= check_file(base_dir / "src" / "routes" / "patient_routes.py", "src/routes/patient_routes.py")
    all_good &= check_file(base_dir / "src" / "routes" / "agents" / "__init__.py", "src/routes/agents/__init__.py")
    all_good &= check_file(base_dir / "src" / "routes" / "agents" / "medical_rag_routes.py", "src/routes/agents/medical_rag_routes.py")
    
    # Controllers
    print("\n📁 Controllers:")
    all_good &= check_file(base_dir / "src" / "controllers" / "__init__.py", "src/controllers/__init__.py")
    all_good &= check_file(base_dir / "src" / "controllers" / "patient_controller.py", "src/controllers/patient_controller.py")
    all_good &= check_file(base_dir / "src" / "controllers" / "agents" / "__init__.py", "src/controllers/agents/__init__.py")
    all_good &= check_file(base_dir / "src" / "controllers" / "agents" / "medical_rag_controller.py", "src/controllers/agents/medical_rag_controller.py")
    
    # Services
    print("\n📁 Services:")
    all_good &= check_file(base_dir / "src" / "services" / "__init__.py", "src/services/__init__.py")
    all_good &= check_file(base_dir / "src" / "services" / "patient_service.py", "src/services/patient_service.py")
    all_good &= check_file(base_dir / "src" / "services" / "media_service.py", "src/services/media_service.py")
    all_good &= check_file(base_dir / "src" / "services" / "agents" / "__init__.py", "src/services/agents/__init__.py")
    all_good &= check_file(base_dir / "src" / "services" / "agents" / "medical_rag_service.py", "src/services/agents/medical_rag_service.py")
    
    # Documentation
    print("\n📁 Documentation:")
    all_good &= check_file(base_dir / "README.md", "README.md")
    
    # Configuration
    print("\n📁 Configuration:")
    all_good &= check_file(base_dir / ".env.example", ".env.example")
    all_good &= check_file(base_dir / "requirements.txt", "requirements.txt")
    
    # Database
    print("\n📁 Database:")
    all_good &= check_file(base_dir / "prisma" / "schema.prisma", "prisma/schema.prisma")
    
    print("\n" + "="*60)
    if all_good:
        print("✅ All required files are present!")
        print("\n📝 Next steps:")
        print("1. Configure .env file (copy from .env.example)")
        print("2. Run: python -m src.main")
        print("3. In another terminal: python -m src.worker_runner")
        print("4. Visit: http://localhost:5003/docs")
    else:
        print("❌ Some files are missing. Please check the structure.")
        sys.exit(1)
    print("="*60 + "\n")

if __name__ == "__main__":
    main()
