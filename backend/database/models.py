from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime
from .database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    is_active = Column(Boolean, default=True)

    notes = relationship("ClinicalNote", back_populates="doctor")

class ClinicalNote(Base):
    __tablename__ = "clinical_notes"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(String, index=True)
    doctor_id = Column(Integer, ForeignKey("users.id"))
    
    transcription = Column(Text)
    structured_data = Column(Text) # JSON representing FHIR output
    created_at = Column(DateTime, default=datetime.utcnow)

    doctor = relationship("User", back_populates="notes")
