"""
config.py
---------
MQX Platform – centralised configuration.
All sensitive values should be overridden via a .env file placed in the
backend/ directory.

Using SQLite by default for zero-config local development.
To switch to MySQL, set USE_MYSQL=true in environment / .env file.
"""
import os
from dotenv import load_dotenv

load_dotenv()

# ── Database selection ─────────────────────────────────────────────────────
_BASE_DIR = os.path.dirname(os.path.abspath(__file__))
USE_MYSQL = os.getenv("USE_MYSQL", "false").lower() == "true"

if USE_MYSQL:
    DB_USER     = os.getenv("DB_USER",     "root")
    DB_PASSWORD = os.getenv("DB_PASSWORD", "6858")
    DB_HOST     = os.getenv("DB_HOST",     "localhost")
    DB_PORT     = os.getenv("DB_PORT",     "3306")
    DB_NAME     = os.getenv("DB_NAME",     "mqx_hospital")
    DATABASE_URL = (
        f"mysql+mysqlconnector://{DB_USER}:{DB_PASSWORD}@{DB_HOST}:{DB_PORT}/{DB_NAME}"
    )
else:
    # SQLite – zero-config, works out of the box
    _DB_PATH = os.path.join(_BASE_DIR, "nexuscare.db")
    DATABASE_URL = f"sqlite:///{_DB_PATH}"

# ── JWT ────────────────────────────────────────────────────────────────────
JWT_SECRET_KEY      = os.getenv("JWT_SECRET_KEY", "mqx-super-secret-key-2026")
JWT_ACCESS_EXPIRES  = int(os.getenv("JWT_ACCESS_EXPIRES", 86400))   # seconds (24 h)

# ── AI ─────────────────────────────────────────────────────────────────────
OLLAMA_HOST      = os.getenv("OLLAMA_HOST",    "http://localhost:11434")
OLLAMA_MODEL     = os.getenv("OLLAMA_MODEL",   "gemma:2b")
GEMINI_API_KEY   = os.getenv("GEMINI_API_KEY", "")

# ── App ────────────────────────────────────────────────────────────────────
DEBUG            = os.getenv("DEBUG", "true").lower() == "true"
PORT             = int(os.getenv("PORT", 5000))
BENCHMARK_N      = int(os.getenv("BENCHMARK_N", 10000))   # synthetic items for index demo
