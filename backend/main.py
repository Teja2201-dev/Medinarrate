from fastapi import FastAPI, UploadFile, File, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from datetime import timedelta
from pydantic import BaseModel
import os
import json
from datetime import datetime

# Define the folder path for saving prescriptions
SAVE_DIR = r"c:\Users\Naveen\MEDINARRATE\Saved_Prescriptions"
os.makedirs(SAVE_DIR, exist_ok=True)


from services.nlp_service import process_clinical_text
from database.database import engine, Base, get_db
from database import models
from auth.security import verify_password, get_password_hash, create_access_token, ACCESS_TOKEN_EXPIRE_MINUTES

# Initialize database schemas
Base.metadata.create_all(bind=engine)

app = FastAPI(title="MediNarrate API")

# Setup CORS for the frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Adjust this in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class SummarizeRequest(BaseModel):
    text: str

class UserCreate(BaseModel):
    email: str
    password: str

@app.get("/")
def read_root():
    return {"message": "Welcome to the MediNarrate API"}

@app.post("/api/register", status_code=status.HTTP_201_CREATED)
def register(user: UserCreate, db: Session = Depends(get_db)):
    db_user = db.query(models.User).filter(models.User.email == user.email).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    hashed_password = get_password_hash(user.password)
    new_user = models.User(email=user.email, hashed_password=hashed_password)
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return {"message": "User registered successfully"}

@app.post("/api/token")
def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(models.User).filter(models.User.email == form_data.username).first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.email}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

@app.post("/api/summarize")
def summarize_clinical_text(request: SummarizeRequest):
    """
    Takes raw clinical text and structures it into SOAP format and extracts insights.
    """
    structured_data = process_clinical_text(request.text)
    
    # Auto-save functionality
    try:
        timestamp = datetime.now().strftime("%Y-%m-%d_%H-%M-%S")
        filename = os.path.join(SAVE_DIR, f"ClinicalSummary_{timestamp}.txt")
        
        with open(filename, "w", encoding="utf-8") as f:
            f.write("MEDINARRATE CLINICAL SUMMARY\n")
            f.write("============================\n\n")
            
            f.write("RAW TRANSCRIPTION:\n")
            f.write(f"\"{request.text}\"\n\n")
            
            if "soap" in structured_data:
                f.write("SOAP NOTES\n-----------------\n")
                f.write(f"SUBJECTIVE:\n{structured_data['soap'].get('subjective', '')}\n\n")
                f.write(f"OBJECTIVE:\n{structured_data['soap'].get('objective', '')}\n\n")
                f.write(f"ASSESSMENT:\n{structured_data['soap'].get('assessment', '')}\n\n")
                f.write(f"PLAN:\n{structured_data['soap'].get('plan', '')}\n\n")
                
            if "medications" in structured_data and structured_data["medications"]:
                f.write("PRESCRIBED MEDICATIONS\n-----------------\n")
                for med in structured_data["medications"]:
                    f.write(f"- {med.get('name', '')} {med.get('dosage', '')} ({med.get('frequency', '')}) [{med.get('status', '')}]\n")
                f.write("\n")
                
            if "insights" in structured_data and structured_data["insights"]:
                f.write("CLINICAL INSIGHTS\n-----------------\n")
                for insight in structured_data["insights"]:
                    f.write(f"- {insight}\n")
    except Exception as e:
        print(f"Failed to auto-save prescription: {e}")

    return structured_data

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
