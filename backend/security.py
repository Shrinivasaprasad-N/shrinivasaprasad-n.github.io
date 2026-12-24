import io
import re
import time
import uuid
from collections import defaultdict, deque
from functools import wraps
from pathlib import Path
from typing import Tuple

from flask import current_app, jsonify, request, session
from PIL import Image, UnidentifiedImageError

ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_IMAGE_FORMATS = {"JPEG": ".jpg", "PNG": ".png", "WEBP": ".webp"}
ALLOWED_IMAGE_MIMES = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
SLUG_RE = re.compile(r"[^a-z0-9-]+")
URL_SAFE_RE = re.compile(r"^(https?://|mailto:|tel:|/)", re.IGNORECASE)

_RATE_BUCKETS: dict[str, deque[float]] = defaultdict(deque)


def check_rate_limit(bucket_key: str, max_requests: int, window_seconds: int) -> bool:
    now = time.time()
    q = _RATE_BUCKETS[bucket_key]
    while q and now - q[0] > window_seconds:
        q.popleft()
    if len(q) >= max_requests:
        return False
    q.append(now)
    return True


def require_csrf_header() -> bool:
    if request.method in ("GET", "HEAD", "OPTIONS"):
        return True
    if request.headers.get("X-Requested-With") == "XMLHttpRequest":
        return True
    return False


def require_admin(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        admin_id = session.get("admin_id")
        if not admin_id:
            return jsonify({"error": "Authentication required."}), 401
        if not require_csrf_header():
            return jsonify({"error": "Missing required security header."}), 403
        return fn(*args, **kwargs)

    return wrapper


def sanitize_filename(name: str, fallback: str = "file") -> str:
    cleaned = re.sub(r"[^\w.\-() ]+", "_", Path(name or fallback).name).strip()
    return cleaned[:120] or fallback


def slugify(text: str) -> str:
    s = (text or "").strip().lower().replace(" ", "-")
    s = SLUG_RE.sub("-", s)
    s = re.sub(r"-{2,}", "-", s).strip("-")
    return s or f"project-{uuid.uuid4().hex[:6]}"


def is_valid_email(email: str) -> bool:
    return bool(email and len(email) <= 180 and EMAIL_RE.match(email.strip()))


def normalize_url(url: str) -> str:
    raw = (url or "").strip()
    if not raw:
        return ""
    if URL_SAFE_RE.match(raw):
        return raw
    if "." in raw and " " not in raw:
        return f"https://{raw}"
    return ""


def safe_media_path(media_root: Path, subdir: str, filename: str) -> Path | None:
    if not filename or "/" in filename or "\\" in filename or ".." in filename:
        return None
    target = (media_root / subdir / filename).resolve()
    base = (media_root / subdir).resolve()
    try:
        target.relative_to(base)
    except ValueError:
        return None
    return target


def validate_and_save_image(file_storage, dest_dir: Path, max_bytes: int) -> Tuple[str, str]:
    """Validate image extension, size, and real binary format using Pillow. Returns (stored_filename, original_name)."""
    if not file_storage or not file_storage.filename:
        raise ValueError("No image file selected.")

    original_name = sanitize_filename(file_storage.filename, "image.jpg")
    ext = Path(original_name).suffix.lower()
    if ext not in ALLOWED_IMAGE_EXTENSIONS:
        raise ValueError("Unsupported image format. Please upload JPEG, JPG, PNG, or WebP.")

    data = file_storage.read()
    if not data:
        raise ValueError("Uploaded image is empty.")
    if len(data) > max_bytes:
        raise ValueError(f"Image exceeds the maximum allowed size of {max_bytes // (1024 * 1024)} MB.")

    try:
        with Image.open(io.BytesIO(data)) as img:
            img.verify()
        with Image.open(io.BytesIO(data)) as img:
            fmt = (img.format or "").upper()
            if fmt not in ALLOWED_IMAGE_FORMATS:
                raise ValueError("Uploaded file is not a valid JPEG, PNG, or WebP image.")
            stored_ext = ALLOWED_IMAGE_FORMATS[fmt]
    except UnidentifiedImageError as exc:
        raise ValueError("Uploaded file is not a valid image.") from exc
    except OSError as exc:
        raise ValueError("Uploaded image appears corrupted.") from exc

    dest_dir.mkdir(parents=True, exist_ok=True)
    stored_filename = f"{uuid.uuid4().hex}{stored_ext}"
    (dest_dir / stored_filename).write_bytes(data)
    return stored_filename, original_name


def validate_and_save_pdf(file_storage, dest_dir: Path, max_bytes: int) -> Tuple[str, str, int]:
    """Validate PDF extension, magic header, and size. Returns (stored_filename, original_name, file_size)."""
    if not file_storage or not file_storage.filename:
        raise ValueError("No PDF file selected.")

    original_name = sanitize_filename(file_storage.filename, "resume.pdf")
    if Path(original_name).suffix.lower() != ".pdf":
        raise ValueError("Only PDF files (.pdf) are allowed for the resume.")

    data = file_storage.read()
    if not data:
        raise ValueError("Uploaded PDF is empty.")
    if len(data) > max_bytes:
        raise ValueError(f"PDF exceeds the maximum allowed size of {max_bytes // (1024 * 1024)} MB.")

    if not data.startswith(b"%PDF-"):
        raise ValueError("Uploaded file does not have a valid PDF signature.")

    dest_dir.mkdir(parents=True, exist_ok=True)
    stored_filename = f"{uuid.uuid4().hex}.pdf"
    (dest_dir / stored_filename).write_bytes(data)
    return stored_filename, original_name, len(data)


def get_client_ip() -> str:
    if current_app.config.get("ENV") == "production":
        forwarded = request.headers.get("X-Forwarded-For", "").split(",")[0].strip()
        if forwarded:
            return forwarded
    return request.remote_addr or "unknown"
