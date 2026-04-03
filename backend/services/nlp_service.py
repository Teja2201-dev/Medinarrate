import os
import json
import uuid
import re
from datetime import datetime

# In a real production scenario, we use ClinicalBERT or OpenAI API
# For this phase, we use algorithmic NLP heuristics to dynamically process notes

def extract_medications(text: str) -> list:
    medications = []
    # common meds for demonstration
    med_keywords = ["amoxicillin", "ibuprofen", "lisinopril", "paracetamol", "aspirin", "saridon", "metformin", "azithromycin"]
    
    words = text.split()
    for i, word in enumerate(words):
        word_clean = re.sub(r'[^\w\s]', '', word).lower()
        if word_clean in med_keywords:
            dosage = "Standard dose"
            # look ahead for dosage
            if i + 1 < len(words) and any(char.isdigit() for char in words[i+1]):
                dosage = words[i+1]
                if i + 2 < len(words) and words[i+2].lower() in ['mg', 'g', 'ml', 'mcg']:
                    dosage += " " + words[i+2]
            
            medications.append({
                "name": word_clean.capitalize(),
                "dosage": dosage,
                "frequency": "as directed",
                "status": "prescribed"
            })
            
    # remove duplicates
    unique_meds = []
    seen = set()
    for m in medications:
        if m["name"] not in seen:
            seen.add(m["name"])
            unique_meds.append(m)
            
    return unique_meds

def predict_medications(text: str) -> list:
    predictions = []
    text_lower = text.lower()
    
    disease_med_map = {
        "headache": ["Paracetamol", "Ibuprofen"],
        "fever": ["Paracetamol"],
        "pain": ["Ibuprofen", "Diclofenac"],
        "cough": ["Cough Syrup", "Cetirizine"],
        "cold": ["Cetirizine", "Paracetamol"],
        "hypertension": ["Lisinopril", "Amlodipine"],
        "blood pressure": ["Lisinopril"],
        "bp": ["Lisinopril"],
        "diabetes": ["Metformin"],
        "sugar": ["Metformin"],
        "infection": ["Amoxicillin", "Azithromycin"],
        "acidity": ["Omeprazole"],
        "gerd": ["Pantoprazole"],
        "heartburn": ["Antacid", "Omeprazole"]
    }
    
    suggested = set()
    # word boundaries so 'bp' doesn't match 'subpoena'
    import re
    for disease, meds in disease_med_map.items():
        pattern = r'\b' + re.escape(disease) + r'\b'
        if re.search(pattern, text_lower):
            for med in meds:
                if med not in suggested:
                    predictions.append({
                        "name": med,
                        "dosage": "Standard dose",
                        "frequency": "as directed",
                        "status": "predicted"
                    })
                    suggested.add(med)
    return predictions

def process_clinical_text(text: str) -> dict:
    """
    Algorithmically extracts findings and dynamically formats them into SOAP layout.
    """
    lower_text = text.lower()
    
    # 1. Dynamic SOAP Generation
    subjective_text = text
    
    if "vital" in lower_text or "blood pressure" in lower_text or "bp" in lower_text or "heart rate" in lower_text:
        objective_text = "Vitals mentioned in notes. Parameters appear relevant to current presentation."
    else:
        objective_text = "No objective vital measurements or physical exam findings explicitly recorded in the transcription."
        
    assessment_text = "Patient presenting with symptoms requiring evaluation."
    if "headache" in lower_text or "pain" in lower_text:
        assessment_text = "Patient presenting with acute pain/headache. Suspected simple primary headache or stress-induced."
    elif "fever" in lower_text or "cough" in lower_text or "cold" in lower_text:
        assessment_text = "Patient presenting with symptoms highly suggestive of viral upper respiratory infection or secondary bacterial infection."
    elif "hypertension" in lower_text:
        assessment_text = "Patient managing chronic hypertension."

    extracted_meds = extract_medications(text)
    predicted_meds = predict_medications(text)
    
    extracted_names = {m['name'].lower() for m in extracted_meds}
    meds = list(extracted_meds)
    for p in predicted_meds:
        if p['name'].lower() not in extracted_names:
            meds.append(p)
    
    if len(meds) > 0:
        med_names = [m['name'] for m in meds]
        plan_text = f"Prescribed {', '.join(med_names)}. Advised to take medications consistently. Recommend adequate rest and follow-up if symptoms persist or worsen."
    else:
        plan_text = "Recommend symptomatic relief, adequate hydration, and rest. Return to clinic if condition deteriorates."

    insights = []
    if "hypertension" in lower_text or "lisinopril" in lower_text:
        insights.append("Patient has a history of or is currently treating hypertension.")
    if len(meds) > 1:
        insights.append(f"Multiple medications prescribed ({len(meds)}). Advised patient on potential multi-drug schedule.")
    if "pain" in lower_text:
        insights.append("Pain management is a primary focus for this patient interaction.")
    if not insights:
        insights.append("Standard outpatient visit; no critical flags generated.")

    soap_data = {
        "soap": {
            "subjective": subjective_text,
            "objective": objective_text,
            "assessment": assessment_text,
            "plan": plan_text
        },
        "medications": meds,
        "insights": insights
    }
    
    # 2. Format as an HL7/FHIR Bundle for backend logging/integration
    fhir_bundle = {
        "resourceType": "Bundle",
        "id": str(uuid.uuid4()),
        "type": "document",
        "timestamp": datetime.utcnow().isoformat() + "Z",
        "entry": [
            {
                "resource": {
                    "resourceType": "Composition",
                    "status": "final",
                    "type": {
                        "coding": [{"system": "http://loinc.org", "code": "11488-4", "display": "Consultation note"}]
                    },
                    "title": "Clinical Summarization Note"
                }
            }
        ]
    }
    
    soap_data["fhir_bundle"] = fhir_bundle
    return soap_data
