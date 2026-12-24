import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")


class Config:
    ENV = os.getenv("FLASK_ENV", "development")
    DEBUG = ENV == "development"
    SECRET_KEY = os.getenv("SECRET_KEY") or os.urandom(32).hex()
    PERSISTED_SECRET = bool(os.getenv("SECRET_KEY"))

    ALLOWED_ORIGINS = [
        origin.strip()
        for origin in os.getenv(
            "ALLOWED_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173,http://localhost:5000,http://127.0.0.1:5000",
        ).split(",")
        if origin.strip()
    ]

    SESSION_COOKIE_NAME = "sn_portfolio_session"
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = "Lax"
    SESSION_COOKIE_SECURE = os.getenv("SESSION_COOKIE_SECURE", "false").lower() == "true"
    SESSION_LIFETIME_HOURS = int(os.getenv("SESSION_LIFETIME_HOURS", "12"))

    SQLITE_PATH = Path(os.getenv("SQLITE_PATH", str(BASE_DIR / "data" / "portfolio.db")))
    if not SQLITE_PATH.is_absolute():
        SQLITE_PATH = (BASE_DIR / SQLITE_PATH).resolve()

    MEDIA_ROOT = Path(os.getenv("MEDIA_ROOT", str(BASE_DIR / "media")))
    if not MEDIA_ROOT.is_absolute():
        MEDIA_ROOT = (BASE_DIR / MEDIA_ROOT).resolve()

    INITIAL_ASSETS_DIR = BASE_DIR / "initial_assets"
    FRONTEND_DIST_DIR = BASE_DIR.parent / "frontend" / "dist"

    MAX_IMAGE_SIZE_BYTES = int(os.getenv("MAX_IMAGE_SIZE_MB", "5")) * 1024 * 1024
    MAX_RESUME_SIZE_BYTES = int(os.getenv("MAX_RESUME_SIZE_MB", "10")) * 1024 * 1024
    MAX_CONTENT_LENGTH = max(MAX_IMAGE_SIZE_BYTES, MAX_RESUME_SIZE_BYTES) + 1024 * 1024

    GITHUB_USERNAME = os.getenv("GITHUB_USERNAME", "Shrinivasaprasad-N")
    GITHUB_TOKEN = os.getenv("GITHUB_TOKEN", "")

    SMTP_HOST = os.getenv("SMTP_HOST", "")
    SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
    SMTP_USERNAME = os.getenv("SMTP_USERNAME", "")
    SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "")
    SMTP_USE_TLS = os.getenv("SMTP_USE_TLS", "true").lower() == "true"
    CONTACT_NOTIFICATION_TO = os.getenv("CONTACT_NOTIFICATION_TO", "prasadshrinivas7@gmail.com")
