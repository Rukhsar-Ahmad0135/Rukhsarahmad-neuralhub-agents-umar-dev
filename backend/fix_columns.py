from backend.src.database import engine
from sqlalchemy import text

with engine.connect() as conn:
    conn.execute(text('''
        ALTER TABLE "Medication" 
        ADD COLUMN IF NOT EXISTS "initialQuantity" INTEGER DEFAULT 30
    '''))
    conn.execute(text('''
        ALTER TABLE "Medication" 
        ADD COLUMN IF NOT EXISTS "remainingQuantity" INTEGER DEFAULT 30
    '''))
    conn.execute(text('''
        ALTER TABLE "Medication" 
        ADD COLUMN IF NOT EXISTS "lowStockThreshold" INTEGER DEFAULT 5
    '''))
    conn.commit()

print("✅ Columns added successfully!")