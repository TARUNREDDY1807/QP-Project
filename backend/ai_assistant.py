"""
ai_assistant.py
---------------
MQX Platform – AI Clinical Assistant

Tries (in order):
  1. Local Ollama (gemma:2b) with clinical context injected.
  2. Google Gemini REST API (if GEMINI_API_KEY is set).
  3. Rule-based intelligent template fallback using live DB data.
"""
import json
import re
import requests
import config

from database import SessionLocal
from database import Patient, Doctor, Nurse, Ward, EmergencyAlert, RiskPrediction

# ── Ollama ─────────────────────────────────────────────────────────────────

def _try_ollama(prompt: str, context: str) -> str | None:
    try:
        full_prompt = (
            f"You are MQX AI, a clinical assistant for a hospital management system.\n"
            f"Use the following hospital data context to answer the query accurately:\n\n"
            f"=== HOSPITAL DATA ===\n{context}\n=====================\n\n"
            f"User question: {prompt}\n\nAnswer concisely and professionally:"
        )
        resp = requests.post(
            f"{config.OLLAMA_HOST}/api/generate",
            json={"model": config.OLLAMA_MODEL, "prompt": full_prompt, "stream": False},
            timeout=15,
        )
        if resp.status_code == 200:
            return resp.json().get("response", "").strip()
    except Exception:
        pass
    return None


# ── Gemini ─────────────────────────────────────────────────────────────────

def _try_gemini(prompt: str, context: str) -> str | None:
    if not config.GEMINI_API_KEY:
        return None
    try:
        url = (
            "https://generativelanguage.googleapis.com/v1beta/models/"
            f"gemini-1.5-flash:generateContent?key={config.GEMINI_API_KEY}"
        )
        body = {"contents": [{"parts": [{"text":
            f"You are MQX AI Clinical Assistant.\nContext:\n{context}\n\nQuestion: {prompt}"
        }]}]}
        resp = requests.post(url, json=body, timeout=15)
        if resp.status_code == 200:
            data = resp.json()
            return data["candidates"][0]["content"]["parts"][0]["text"].strip()
    except Exception:
        pass
    return None


# ── Template fallback ──────────────────────────────────────────────────────

def _fallback(prompt: str, db) -> str:
    q = prompt.lower()

    # Patient lookup
    if "patient" in q or "how many" in q:
        total  = db.query(Patient).count()
        active = db.query(Patient).filter(Patient.status == "Active").count()
        crit   = db.query(Patient).filter(Patient.status == "Critical").count()
        if "critical" in q:
            pats = db.query(Patient).filter(Patient.status == "Critical").limit(5).all()
            names = ", ".join(p.name for p in pats) or "None"
            return (f"There are {crit} critical patients currently. "
                    f"Latest: {names}. These patients require immediate clinical attention.")
        return (f"The hospital currently has {total} patients in records: "
                f"{active} active and {crit} critical.")

    # Doctor query
    if "doctor" in q or "specialist" in q:
        docs = db.query(Doctor).filter(Doctor.status == "Active").limit(8).all()
        listing = "; ".join(f"{d.name} ({d.specialization})" for d in docs)
        return f"Active doctors: {listing}."

    # Ward query
    if "ward" in q or "bed" in q or "icu" in q:
        wards = db.query(Ward).all()
        lines = [f"{w.name}: {w.current_occupancy}/{w.capacity} beds occupied" for w in wards]
        return "Current ward occupancy:\n" + "\n".join(lines)

    # Alert query
    if "alert" in q or "emergency" in q:
        alerts = db.query(EmergencyAlert).filter(EmergencyAlert.status == "Unresolved").limit(5).all()
        if not alerts:
            return "No unresolved emergency alerts at this time."
        return "Unresolved alerts:\n" + "\n".join(
            f"• [{a.alert_type}] {a.message[:80]}" for a in alerts
        )

    # Risk query
    if "risk" in q or "high risk" in q:
        high = db.query(RiskPrediction).filter(RiskPrediction.risk_level == "High").count()
        med  = db.query(RiskPrediction).filter(RiskPrediction.risk_level == "Medium").count()
        return (f"Risk summary: {high} patients are High risk, "
                f"{med} are Medium risk. Recommend immediate review of High-risk cases.")

    # Greeting
    if any(w in q for w in ["hello", "hi", "hey"]):
        return ("Hello! I'm MQX AI Clinical Assistant. I can help with patient data, "
                "ward occupancy, doctor schedules, risk assessments, and emergency alerts. "
                "What do you need?")

    # Generic
    total = db.query(Patient).count()
    return (f"I'm MQX AI and I can answer questions about the {total} patients, "
            f"doctors, wards, alerts, and risk predictions in the hospital system. "
            f"Try asking: 'How many critical patients?' or 'Show ward occupancy'.")


# ── Public interface ───────────────────────────────────────────────────────

def get_response(prompt: str, session_id: str = "default") -> dict:
    """Return AI response with source label."""
    db = SessionLocal()
    try:
        # Build brief context for LLMs
        total   = db.query(Patient).count()
        crit    = db.query(Patient).filter(Patient.status == "Critical").count()
        alerts  = db.query(EmergencyAlert).filter(EmergencyAlert.status == "Unresolved").count()
        wards   = db.query(Ward).all()
        context = (
            f"Total patients: {total}  |  Critical: {crit}  |  Unresolved alerts: {alerts}\n"
            + "Wards: " + ", ".join(f"{w.name}({w.current_occupancy}/{w.capacity})" for w in wards)
        )

        response = _try_ollama(prompt, context)
        source   = "Ollama (gemma:2b)"

        if not response:
            response = _try_gemini(prompt, context)
            source   = "Gemini API"

        if not response:
            response = _fallback(prompt, db)
            source   = "MQX Intelligent Fallback"

        return {"response": response, "source": source}
    finally:
        db.close()