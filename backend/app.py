import json
import smtplib
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from pathlib import Path
from typing import Any

import requests
from flask import (
    Flask,
    jsonify,
    request,
    send_file,
    send_from_directory,
    session,
)
from flask_cors import CORS
from werkzeug.security import check_password_hash, generate_password_hash

from byte_knowledge import answer_byte_question
from byte_tts import get_available_providers, synthesize_neural_tts
from config import Config
from db import DEFAULT_BYTE_SETTINGS, get_connection, init_db, loads_json, merge_byte_settings, utc_now_iso
from security import (
    check_rate_limit,
    get_client_ip,
    is_valid_email,
    normalize_url,
    require_admin,
    require_csrf_header,
    safe_media_path,
    slugify,
    validate_and_save_image,
    validate_and_save_pdf,
)


def serialize_profile(row) -> dict[str, Any]:
    if not row:
        return {}
    photo_filename = row["profile_photo_filename"]
    photo_url = None
    if photo_filename:
        v = row["profile_photo_updated_at"] or row["updated_at"]
        photo_url = f"/api/media/profile/{photo_filename}?v={v}"
    return {
        "fullName": row["full_name"],
        "shortName": row["short_name"],
        "monogram": row["monogram"],
        "identities": loads_json(row["identities_json"], []),
        "primaryTitle": row["primary_title"],
        "location": row["location"],
        "email": row["email"],
        "phone": row["phone"],
        "githubUrl": row["github_url"],
        "linkedinUrl": row["linkedin_url"],
        "heroEyebrow": row["hero_eyebrow"],
        "heroHeadingLines": loads_json(row["hero_heading_lines_json"], []),
        "heroHighlightWords": loads_json(row["hero_highlight_words_json"], []),
        "heroIntro": row["hero_intro"],
        "aboutHeading": row["about_heading"],
        "aboutParagraphs": loads_json(row["about_paragraphs_json"], []),
        "aboutInterests": loads_json(row["about_interests_json"], []),
        "aboutStats": loads_json(row["about_stats_json"], []),
        "philosophyHeading": row["philosophy_heading"],
        "philosophyPrinciples": loads_json(row["philosophy_principles_json"], []),
        "philosophyQuote": row["philosophy_quote"],
        "footerTagline": row["footer_tagline"],
        "footerSignature": row["footer_signature"],
        "seoTitle": row["seo_title"],
        "seoDescription": row["seo_description"],
        "profilePhotoUrl": photo_url,
        "profilePhotoOriginal": row["profile_photo_original"],
        "profilePhotoUpdatedAt": row["profile_photo_updated_at"],
        "updatedAt": row["updated_at"],
    }


def serialize_resume(row) -> dict[str, Any] | None:
    if not row:
        return None
    return {
        "id": row["id"],
        "originalName": row["original_name"],
        "fileSize": row["file_size"],
        "mimeType": row["mime_type"],
        "isActive": bool(row["is_active"]),
        "uploadedAt": row["uploaded_at"],
        "previewUrl": f"/api/resume/file?v={row['id']}" if row["is_active"] else f"/api/admin/resumes/{row['id']}/file",
        "downloadUrl": f"/api/resume/file?download=1&v={row['id']}" if row["is_active"] else f"/api/admin/resumes/{row['id']}/file?download=1",
    }


def serialize_project(row) -> dict[str, Any]:
    screenshot = row["screenshot_filename"]
    return {
        "id": row["id"],
        "slug": row["slug"],
        "title": row["title"],
        "subtitle": row["subtitle"] or "",
        "category": row["category"],
        "tagline": row["tagline"] or "",
        "description": row["description"],
        "techStack": loads_json(row["tech_stack_json"], []),
        "features": loads_json(row["features_json"], []),
        "contributions": loads_json(row["contributions_json"], []),
        "highlights": loads_json(row["highlights_json"], []),
        "liveUrl": row["live_url"] or "",
        "liveLabel": row["live_label"] or "Visit Live Website",
        "githubUrl": row["github_url"] or "",
        "playStoreUrl": row["play_store_url"] or "",
        "visualTheme": row["visual_theme"] or "default",
        "screenshotUrl": f"/api/media/projects/{screenshot}?v={row['updated_at']}" if screenshot else None,
        "screenshotOriginal": row["screenshot_original"],
        "isFeatured": bool(row["is_featured"]),
        "displayOrder": row["display_order"],
        "statusBadge": row["status_badge"] or "",
        "createdAt": row["created_at"],
        "updatedAt": row["updated_at"],
    }


def serialize_experience(row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "company": row["company"],
        "role": row["role"],
        "duration": row["duration"],
        "location": row["location"] or "",
        "companySummary": row["company_summary"],
        "responsibilities": loads_json(row["responsibilities_json"], []),
        "linkedProjectSlugs": loads_json(row["linked_project_slugs_json"], []),
        "displayOrder": row["display_order"],
        "createdAt": row["created_at"],
        "updatedAt": row["updated_at"],
    }


def serialize_skill(row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "name": row["name"],
        "category": row["category"],
        "skillType": row["skill_type"],
        "note": row["note"] or "",
        "iconKey": row["icon_key"] or "",
        "displayOrder": row["display_order"],
    }


def serialize_learning(row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "title": row["title"],
        "category": row["category"],
        "description": row["description"] or "",
        "focusLevel": row["focus_level"] or "Active Learning",
        "displayOrder": row["display_order"],
    }


def send_contact_email_if_configured(name: str, email: str, subject: str, message: str) -> bool:
    if not (Config.SMTP_HOST and Config.SMTP_USERNAME and Config.SMTP_PASSWORD and Config.CONTACT_NOTIFICATION_TO):
        return False
    try:
        msg = EmailMessage()
        msg["Subject"] = f"[Portfolio Contact] {subject}"
        msg["From"] = Config.SMTP_USERNAME
        msg["To"] = Config.CONTACT_NOTIFICATION_TO
        msg["Reply-To"] = email
        msg.set_content(f"New message from {name} <{email}>\n\nSubject: {subject}\n\n{message}\n")
        with smtplib.SMTP(Config.SMTP_HOST, Config.SMTP_PORT, timeout=10) as smtp:
            if Config.SMTP_USE_TLS:
                smtp.starttls()
            smtp.login(Config.SMTP_USERNAME, Config.SMTP_PASSWORD)
            smtp.send_message(msg)
        return True
    except Exception:
        return False


def create_app(test_config: dict[str, Any] | None = None) -> Flask:
    app = Flask(__name__, static_folder=None)
    app.config.from_object(Config)
    if test_config:
        app.config.update(test_config)

    # Persist a dev secret key locally so restarts don't invalidate admin sessions during development
    if not Config.PERSISTED_SECRET and not (test_config and "SECRET_KEY" in test_config):
        secret_file = Path(app.config["SQLITE_PATH"]).parent / ".dev_secret"
        secret_file.parent.mkdir(parents=True, exist_ok=True)
        if secret_file.exists():
            app.config["SECRET_KEY"] = secret_file.read_text(encoding="utf-8").strip()
        else:
            generated = app.config["SECRET_KEY"]
            secret_file.write_text(generated, encoding="utf-8")

    app.permanent_session_lifetime = timedelta(hours=app.config["SESSION_LIFETIME_HOURS"])

    CORS(
        app,
        resources={r"/api/*": {"origins": app.config["ALLOWED_ORIGINS"]}},
        supports_credentials=True,
        allow_headers=["Content-Type", "X-Requested-With"],
        methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    )

    init_db(Path(app.config["SQLITE_PATH"]))
    media_root = Path(app.config["MEDIA_ROOT"])
    for sub in ("profile", "resumes", "projects"):
        (media_root / sub).mkdir(parents=True, exist_ok=True)

    def db_conn():
        return get_connection(Path(app.config["SQLITE_PATH"]))

    @app.after_request
    def apply_security_headers(response):
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        response.headers.setdefault("X-Frame-Options", "SAMEORIGIN")
        return response

    @app.errorhandler(413)
    def handle_too_large(_err):
        return jsonify({"error": "Uploaded file exceeds the maximum allowed size."}), 413

    # ── PUBLIC ENDPOINTS ──────────────────────────────────────────────────────

    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok", "service": "portfolio-api", "time": utc_now_iso()})

    @app.get("/api/portfolio")
    def get_public_portfolio():
        conn = db_conn()
        try:
            profile_row = conn.execute("SELECT * FROM profile WHERE id = 1").fetchone()
            resume_row = conn.execute(
                "SELECT * FROM resumes WHERE is_active = 1 ORDER BY uploaded_at DESC LIMIT 1"
            ).fetchone()
            exp_rows = conn.execute("SELECT * FROM experiences ORDER BY display_order ASC, id ASC").fetchall()
            edu_rows = conn.execute("SELECT * FROM education ORDER BY display_order ASC, id ASC").fetchall()
            cert_rows = conn.execute("SELECT * FROM certifications ORDER BY display_order ASC, id ASC").fetchall()
            proj_rows = conn.execute("SELECT * FROM projects ORDER BY display_order ASC, id ASC").fetchall()
            skill_rows = conn.execute("SELECT * FROM skills ORDER BY category ASC, display_order ASC, id ASC").fetchall()
            learning_rows = conn.execute("SELECT * FROM learning_topics ORDER BY category ASC, display_order ASC, id ASC").fetchall()
            byte_row = conn.execute("SELECT settings_json FROM byte_settings WHERE id = 1").fetchone()
            byte_settings = merge_byte_settings(loads_json(byte_row["settings_json"], DEFAULT_BYTE_SETTINGS) if byte_row else None)

            return jsonify({
                "profile": serialize_profile(profile_row),
                "activeResume": serialize_resume(resume_row),
                "experiences": [serialize_experience(r) for r in exp_rows],
                "education": [
                    {
                        "id": r["id"],
                        "degree": r["degree"],
                        "institution": r["institution"],
                        "university": r["university"],
                        "duration": r["duration"],
                        "details": r["details"] or "",
                        "displayOrder": r["display_order"],
                    }
                    for r in edu_rows
                ],
                "certifications": [
                    {
                        "id": r["id"],
                        "title": r["title"],
                        "issuer": r["issuer"] or "",
                        "year": r["year"] or "",
                        "details": r["details"] or "",
                        "displayOrder": r["display_order"],
                    }
                    for r in cert_rows
                ],
                "projects": [serialize_project(r) for r in proj_rows],
                "skills": [serialize_skill(r) for r in skill_rows],
                "learningTopics": [serialize_learning(r) for r in learning_rows],
                "byteSettings": byte_settings,
            })
        finally:
            conn.close()

    @app.get("/api/resume/file")
    def serve_active_resume():
        conn = db_conn()
        try:
            row = conn.execute(
                "SELECT * FROM resumes WHERE is_active = 1 ORDER BY uploaded_at DESC LIMIT 1"
            ).fetchone()
        finally:
            conn.close()

        if not row:
            return jsonify({"error": "No active resume uploaded yet."}), 404

        path = safe_media_path(Path(app.config["MEDIA_ROOT"]), "resumes", row["filename"])
        if not path or not path.exists():
            return jsonify({"error": "Resume file not found on disk."}), 404

        download = request.args.get("download") == "1"
        resp = send_file(
            str(path),
            mimetype="application/pdf",
            as_attachment=download,
            download_name=row["original_name"] or "Shrinivasaprasad_Resume.pdf",
        )
        resp.headers["Cache-Control"] = "no-store"
        return resp

    @app.get("/api/media/profile/<path:filename>")
    def serve_profile_photo(filename: str):
        path = safe_media_path(Path(app.config["MEDIA_ROOT"]), "profile", filename)
        if not path or not path.exists():
            return jsonify({"error": "Profile photo not found."}), 404
        resp = send_file(str(path))
        resp.headers["Cache-Control"] = "public, max-age=86400"
        return resp

    @app.get("/api/media/projects/<path:filename>")
    def serve_project_screenshot(filename: str):
        path = safe_media_path(Path(app.config["MEDIA_ROOT"]), "projects", filename)
        if not path or not path.exists():
            return jsonify({"error": "Project screenshot not found."}), 404
        resp = send_file(str(path))
        resp.headers["Cache-Control"] = "public, max-age=86400"
        return resp

    @app.get("/api/github")
    def get_github_data():
        username = app.config["GITHUB_USERNAME"]
        cache_key = f"github:{username}"
        conn = db_conn()
        try:
            cached = conn.execute(
                "SELECT payload_json, fetched_at FROM github_cache WHERE cache_key = ?", (cache_key,)
            ).fetchone()
            if cached:
                try:
                    fetched_dt = datetime.fromisoformat(cached["fetched_at"])
                    if datetime.now(timezone.utc) - fetched_dt < timedelta(minutes=20):
                        data = json.loads(cached["payload_json"])
                        data["cached"] = True
                        return jsonify(data)
                except ValueError:
                    pass

            headers = {"User-Agent": "shrinivasaprasad-portfolio", "Accept": "application/vnd.github+json"}
            if app.config.get("GITHUB_TOKEN"):
                headers["Authorization"] = f"Bearer {app.config['GITHUB_TOKEN']}"

            try:
                u_resp = requests.get(f"https://api.github.com/users/{username}", headers=headers, timeout=6)
                r_resp = requests.get(
                    f"https://api.github.com/users/{username}/repos?sort=updated&per_page=6&type=owner",
                    headers=headers,
                    timeout=6,
                )
                u_resp.raise_for_status()
                r_resp.raise_for_status()
                u_data = u_resp.json()
                r_data = r_resp.json()

                payload = {
                    "available": True,
                    "profile": {
                        "login": u_data.get("login"),
                        "name": u_data.get("name"),
                        "bio": u_data.get("bio"),
                        "avatarUrl": u_data.get("avatar_url"),
                        "htmlUrl": u_data.get("html_url"),
                        "publicRepos": u_data.get("public_repos", 0),
                        "followers": u_data.get("followers", 0),
                        "following": u_data.get("following", 0),
                        "updatedAt": u_data.get("updated_at"),
                    },
                    "repos": [
                        {
                            "id": repo.get("id"),
                            "name": repo.get("name"),
                            "description": repo.get("description"),
                            "htmlUrl": repo.get("html_url"),
                            "language": repo.get("language"),
                            "stargazersCount": repo.get("stargazers_count", 0),
                            "forksCount": repo.get("forks_count", 0),
                            "updatedAt": repo.get("updated_at"),
                            "topics": repo.get("topics") or [],
                        }
                        for repo in r_data
                        if not repo.get("fork")
                    ][:6],
                    "fetchedAt": utc_now_iso(),
                }
                conn.execute(
                    """
                    INSERT INTO github_cache (cache_key, payload_json, fetched_at)
                    VALUES (?, ?, ?)
                    ON CONFLICT(cache_key) DO UPDATE SET payload_json = excluded.payload_json, fetched_at = excluded.fetched_at
                    """,
                    (cache_key, json.dumps(payload), payload["fetchedAt"]),
                )
                conn.commit()
                return jsonify(payload)
            except requests.RequestException:
                if cached:
                    data = json.loads(cached["payload_json"])
                    data["cached"] = True
                    return jsonify(data)
                return jsonify({
                    "available": False,
                    "profile": {"login": username, "htmlUrl": f"https://github.com/{username}"},
                    "repos": [],
                })
        finally:
            conn.close()

    @app.post("/api/contact")
    def submit_contact():
        ip = get_client_ip()
        if not check_rate_limit(f"contact:{ip}", max_requests=5, window_seconds=300):
            return jsonify({"error": "Too many messages sent recently. Please wait a few minutes and try again."}), 429

        data = request.get_json(silent=True) or {}
        name = str(data.get("name", "")).strip()
        email = str(data.get("email", "")).strip()
        subject = str(data.get("subject", "")).strip()
        message = str(data.get("message", "")).strip()

        if len(name) < 2 or len(name) > 120:
            return jsonify({"error": "Please enter a valid name (2–120 characters)."}), 400
        if not is_valid_email(email):
            return jsonify({"error": "Please enter a valid email address."}), 400
        if len(subject) < 2 or len(subject) > 160:
            return jsonify({"error": "Please enter a subject (2–160 characters)."}), 400
        if len(message) < 10 or len(message) > 4000:
            return jsonify({"error": "Please enter a message (10–4000 characters)."}), 400

        conn = db_conn()
        try:
            conn.execute(
                "INSERT INTO contact_messages (name, email, subject, message, is_read, created_at) VALUES (?, ?, ?, ?, 0, ?)",
                (name, email, subject, message, utc_now_iso()),
            )
            conn.commit()
        finally:
            conn.close()

        emailed = send_contact_email_if_configured(name, email, subject, message)
        return jsonify({
            "success": True,
            "emailed": emailed,
            "message": "Thank you for reaching out! Your message has been received and saved.",
        }), 201

    # ── AUTH ENDPOINTS ────────────────────────────────────────────────────────

    @app.get("/api/auth/me")
    def auth_me():
        admin_id = session.get("admin_id")
        if not admin_id:
            return jsonify({"authenticated": False, "user": None})
        conn = db_conn()
        try:
            row = conn.execute("SELECT id, username, email FROM admin_users WHERE id = ?", (admin_id,)).fetchone()
        finally:
            conn.close()
        if not row:
            session.clear()
            return jsonify({"authenticated": False, "user": None})
        return jsonify({"authenticated": True, "user": {"id": row["id"], "username": row["username"], "email": row["email"]}})

    @app.post("/api/auth/login")
    def auth_login():
        if not require_csrf_header():
            return jsonify({"error": "Missing required security header."}), 403
        ip = get_client_ip()
        if not check_rate_limit(f"login:{ip}", max_requests=10, window_seconds=300):
            return jsonify({"error": "Too many login attempts. Please wait 5 minutes."}), 429

        data = request.get_json(silent=True) or {}
        identifier = str(data.get("username", "")).strip()
        password = str(data.get("password", ""))
        if not identifier or not password:
            return jsonify({"error": "Username/email and password are required."}), 400

        conn = db_conn()
        try:
            row = conn.execute(
                "SELECT * FROM admin_users WHERE username = ? OR email = ?",
                (identifier, identifier),
            ).fetchone()
        finally:
            conn.close()

        if not row or not check_password_hash(row["password_hash"], password):
            return jsonify({"error": "Invalid credentials."}), 401

        session.clear()
        session.permanent = True
        session["admin_id"] = row["id"]
        session["username"] = row["username"]
        return jsonify({
            "authenticated": True,
            "user": {"id": row["id"], "username": row["username"], "email": row["email"]},
        })

    @app.post("/api/auth/logout")
    @require_admin
    def auth_logout():
        session.clear()
        return jsonify({"success": True})

    @app.post("/api/auth/change-password")
    @require_admin
    def auth_change_password():
        data = request.get_json(silent=True) or {}
        current_password = str(data.get("currentPassword", ""))
        new_password = str(data.get("newPassword", ""))
        if len(new_password) < 8:
            return jsonify({"error": "New password must be at least 8 characters."}), 400

        conn = db_conn()
        try:
            row = conn.execute("SELECT * FROM admin_users WHERE id = ?", (session["admin_id"],)).fetchone()
            if not row or not check_password_hash(row["password_hash"], current_password):
                return jsonify({"error": "Current password is incorrect."}), 400
            conn.execute(
                "UPDATE admin_users SET password_hash = ?, updated_at = ? WHERE id = ?",
                (generate_password_hash(new_password), utc_now_iso(), row["id"]),
            )
            conn.commit()
        finally:
            conn.close()
        return jsonify({"success": True, "message": "Password updated successfully."})

    # ── ADMIN OVERVIEW ────────────────────────────────────────────────────────

    @app.get("/api/admin/overview")
    @require_admin
    def admin_overview():
        conn = db_conn()
        try:
            counts = {
                "projects": conn.execute("SELECT COUNT(*) FROM projects").fetchone()[0],
                "featuredProjects": conn.execute("SELECT COUNT(*) FROM projects WHERE is_featured = 1").fetchone()[0],
                "skills": conn.execute("SELECT COUNT(*) FROM skills").fetchone()[0],
                "experiences": conn.execute("SELECT COUNT(*) FROM experiences").fetchone()[0],
                "learningTopics": conn.execute("SELECT COUNT(*) FROM learning_topics").fetchone()[0],
                "resumes": conn.execute("SELECT COUNT(*) FROM resumes").fetchone()[0],
                "messages": conn.execute("SELECT COUNT(*) FROM contact_messages").fetchone()[0],
                "unreadMessages": conn.execute("SELECT COUNT(*) FROM contact_messages WHERE is_read = 0").fetchone()[0],
            }
            profile = conn.execute("SELECT profile_photo_filename, profile_photo_original, updated_at FROM profile WHERE id = 1").fetchone()
            active_resume = conn.execute("SELECT * FROM resumes WHERE is_active = 1 LIMIT 1").fetchone()
            return jsonify({
                "counts": counts,
                "hasPhoto": bool(profile and profile["profile_photo_filename"]),
                "photoName": profile["profile_photo_original"] if profile else None,
                "activeResume": serialize_resume(active_resume),
                "profileUpdatedAt": profile["updated_at"] if profile else None,
            })
        finally:
            conn.close()

    # ── ADMIN PROFILE & PHOTO ─────────────────────────────────────────────────

    @app.put("/api/admin/profile")
    @require_admin
    def admin_update_profile():
        data = request.get_json(silent=True) or {}
        conn = db_conn()
        try:
            row = conn.execute("SELECT * FROM profile WHERE id = 1").fetchone()
            if not row:
                return jsonify({"error": "Profile record missing."}), 404

            email = str(data.get("email", row["email"])).strip()
            if not is_valid_email(email):
                return jsonify({"error": "Please enter a valid email address."}), 400

            def str_list(key: str, current_json: str) -> str:
                val = data.get(key)
                if isinstance(val, list):
                    return json.dumps([str(x).strip() for x in val if str(x).strip()])
                return current_json

            stats_json = row["about_stats_json"]
            if isinstance(data.get("aboutStats"), list):
                cleaned_stats = []
                for item in data["aboutStats"]:
                    if isinstance(item, dict) and str(item.get("label", "")).strip():
                        cleaned_stats.append({
                            "value": str(item.get("value", "")).strip(),
                            "label": str(item.get("label", "")).strip(),
                            "detail": str(item.get("detail", "")).strip(),
                        })
                stats_json = json.dumps(cleaned_stats)

            principles_json = row["philosophy_principles_json"]
            if isinstance(data.get("philosophyPrinciples"), list):
                cleaned_p = []
                for item in data["philosophyPrinciples"]:
                    if isinstance(item, dict) and str(item.get("title", "")).strip():
                        cleaned_p.append({
                            "title": str(item.get("title", "")).strip(),
                            "note": str(item.get("note", "")).strip(),
                        })
                principles_json = json.dumps(cleaned_p)

            now = utc_now_iso()
            conn.execute(
                """
                UPDATE profile SET
                    full_name = ?, short_name = ?, monogram = ?, identities_json = ?,
                    primary_title = ?, location = ?, email = ?, phone = ?,
                    github_url = ?, linkedin_url = ?,
                    hero_eyebrow = ?, hero_heading_lines_json = ?, hero_highlight_words_json = ?, hero_intro = ?,
                    about_heading = ?, about_paragraphs_json = ?, about_interests_json = ?, about_stats_json = ?,
                    philosophy_heading = ?, philosophy_principles_json = ?, philosophy_quote = ?,
                    footer_tagline = ?, footer_signature = ?, seo_title = ?, seo_description = ?,
                    updated_at = ?
                WHERE id = 1
                """,
                (
                    str(data.get("fullName", row["full_name"])).strip() or row["full_name"],
                    str(data.get("shortName", row["short_name"])).strip() or row["short_name"],
                    str(data.get("monogram", row["monogram"])).strip() or row["monogram"],
                    str_list("identities", row["identities_json"]),
                    str(data.get("primaryTitle", row["primary_title"])).strip(),
                    str(data.get("location", row["location"])).strip(),
                    email,
                    str(data.get("phone", row["phone"])).strip(),
                    normalize_url(data.get("githubUrl", row["github_url"])),
                    normalize_url(data.get("linkedinUrl", row["linkedin_url"])),
                    str(data.get("heroEyebrow", row["hero_eyebrow"])).strip(),
                    str_list("heroHeadingLines", row["hero_heading_lines_json"]),
                    str_list("heroHighlightWords", row["hero_highlight_words_json"]),
                    str(data.get("heroIntro", row["hero_intro"])).strip(),
                    str(data.get("aboutHeading", row["about_heading"])).strip(),
                    str_list("aboutParagraphs", row["about_paragraphs_json"]),
                    str_list("aboutInterests", row["about_interests_json"]),
                    stats_json,
                    str(data.get("philosophyHeading", row["philosophy_heading"])).strip(),
                    principles_json,
                    str(data.get("philosophyQuote", row["philosophy_quote"])).strip(),
                    str(data.get("footerTagline", row["footer_tagline"])).strip(),
                    str(data.get("footerSignature", row["footer_signature"])).strip(),
                    str(data.get("seoTitle", row["seo_title"])).strip(),
                    str(data.get("seoDescription", row["seo_description"])).strip(),
                    now,
                ),
            )
            conn.commit()
            updated = conn.execute("SELECT * FROM profile WHERE id = 1").fetchone()
            return jsonify({"profile": serialize_profile(updated), "message": "Profile updated successfully."})
        finally:
            conn.close()

    @app.post("/api/admin/profile/photo")
    @require_admin
    def admin_upload_profile_photo():
        file_obj = request.files.get("photo")
        try:
            stored, original = validate_and_save_image(
                file_obj,
                Path(app.config["MEDIA_ROOT"]) / "profile",
                app.config["MAX_IMAGE_SIZE_BYTES"],
            )
        except ValueError as exc:
            return jsonify({"error": str(exc)}), 400

        conn = db_conn()
        try:
            prev = conn.execute("SELECT profile_photo_filename FROM profile WHERE id = 1").fetchone()
            now = utc_now_iso()
            conn.execute(
                "UPDATE profile SET profile_photo_filename = ?, profile_photo_original = ?, profile_photo_updated_at = ?, updated_at = ? WHERE id = 1",
                (stored, original, now, now),
            )
            conn.commit()

            if prev and prev["profile_photo_filename"]:
                old_path = safe_media_path(Path(app.config["MEDIA_ROOT"]), "profile", prev["profile_photo_filename"])
                if old_path and old_path.exists():
                    old_path.unlink(missing_ok=True)

            updated = conn.execute("SELECT * FROM profile WHERE id = 1").fetchone()
            return jsonify({"profile": serialize_profile(updated), "message": "Profile photo updated."})
        finally:
            conn.close()

    @app.delete("/api/admin/profile/photo")
    @require_admin
    def admin_delete_profile_photo():
        conn = db_conn()
        try:
            prev = conn.execute("SELECT profile_photo_filename FROM profile WHERE id = 1").fetchone()
            now = utc_now_iso()
            conn.execute(
                "UPDATE profile SET profile_photo_filename = NULL, profile_photo_original = NULL, profile_photo_updated_at = ?, updated_at = ? WHERE id = 1",
                (now, now),
            )
            conn.commit()
            if prev and prev["profile_photo_filename"]:
                old_path = safe_media_path(Path(app.config["MEDIA_ROOT"]), "profile", prev["profile_photo_filename"])
                if old_path and old_path.exists():
                    old_path.unlink(missing_ok=True)
            updated = conn.execute("SELECT * FROM profile WHERE id = 1").fetchone()
            return jsonify({"profile": serialize_profile(updated), "message": "Profile photo removed."})
        finally:
            conn.close()

    # ── ADMIN RESUMES ─────────────────────────────────────────────────────────

    @app.get("/api/admin/resumes")
    @require_admin
    def admin_list_resumes():
        conn = db_conn()
        try:
            rows = conn.execute("SELECT * FROM resumes ORDER BY is_active DESC, uploaded_at DESC").fetchall()
            return jsonify({"resumes": [serialize_resume(r) for r in rows]})
        finally:
            conn.close()

    @app.get("/api/admin/resumes/<int:resume_id>/file")
    @require_admin
    def admin_serve_resume(resume_id: int):
        conn = db_conn()
        try:
            row = conn.execute("SELECT * FROM resumes WHERE id = ?", (resume_id,)).fetchone()
        finally:
            conn.close()
        if not row:
            return jsonify({"error": "Resume not found."}), 404
        path = safe_media_path(Path(app.config["MEDIA_ROOT"]), "resumes", row["filename"])
        if not path or not path.exists():
            return jsonify({"error": "Resume file missing."}), 404
        return send_file(
            str(path),
            mimetype="application/pdf",
            as_attachment=request.args.get("download") == "1",
            download_name=row["original_name"],
        )

    @app.post("/api/admin/resumes")
    @require_admin
    def admin_upload_resume():
        file_obj = request.files.get("resume")
        set_active = request.form.get("setActive", "true").lower() != "false"
        try:
            stored, original, file_size = validate_and_save_pdf(
                file_obj,
                Path(app.config["MEDIA_ROOT"]) / "resumes",
                app.config["MAX_RESUME_SIZE_BYTES"],
            )
        except ValueError as exc:
            return jsonify({"error": str(exc)}), 400

        conn = db_conn()
        try:
            now = utc_now_iso()
            if set_active:
                conn.execute("UPDATE resumes SET is_active = 0")
            cur = conn.execute(
                "INSERT INTO resumes (filename, original_name, file_size, mime_type, is_active, uploaded_at) VALUES (?, ?, ?, 'application/pdf', ?, ?)",
                (stored, original, file_size, 1 if set_active else 0, now),
            )
            conn.commit()
            row = conn.execute("SELECT * FROM resumes WHERE id = ?", (cur.lastrowid,)).fetchone()
            return jsonify({"resume": serialize_resume(row), "message": "Resume uploaded successfully."}), 201
        finally:
            conn.close()

    @app.post("/api/admin/resumes/<int:resume_id>/activate")
    @require_admin
    def admin_activate_resume(resume_id: int):
        conn = db_conn()
        try:
            row = conn.execute("SELECT * FROM resumes WHERE id = ?", (resume_id,)).fetchone()
            if not row:
                return jsonify({"error": "Resume not found."}), 404
            conn.execute("UPDATE resumes SET is_active = 0")
            conn.execute("UPDATE resumes SET is_active = 1 WHERE id = ?", (resume_id,))
            conn.commit()
            updated = conn.execute("SELECT * FROM resumes WHERE id = ?", (resume_id,)).fetchone()
            return jsonify({"resume": serialize_resume(updated), "message": "Active resume updated."})
        finally:
            conn.close()

    @app.delete("/api/admin/resumes/<int:resume_id>")
    @require_admin
    def admin_delete_resume(resume_id: int):
        conn = db_conn()
        try:
            row = conn.execute("SELECT * FROM resumes WHERE id = ?", (resume_id,)).fetchone()
            if not row:
                return jsonify({"error": "Resume not found."}), 404
            conn.execute("DELETE FROM resumes WHERE id = ?", (resume_id,))
            if row["is_active"]:
                replacement = conn.execute("SELECT id FROM resumes ORDER BY uploaded_at DESC LIMIT 1").fetchone()
                if replacement:
                    conn.execute("UPDATE resumes SET is_active = 1 WHERE id = ?", (replacement["id"],))
            conn.commit()
            old_path = safe_media_path(Path(app.config["MEDIA_ROOT"]), "resumes", row["filename"])
            if old_path and old_path.exists():
                old_path.unlink(missing_ok=True)
            return jsonify({"success": True, "message": "Resume deleted."})
        finally:
            conn.close()

    # ── ADMIN PROJECTS ────────────────────────────────────────────────────────

    @app.get("/api/admin/projects")
    @require_admin
    def admin_list_projects():
        conn = db_conn()
        try:
            rows = conn.execute("SELECT * FROM projects ORDER BY display_order ASC, id ASC").fetchall()
            return jsonify({"projects": [serialize_project(r) for r in rows]})
        finally:
            conn.close()

    @app.post("/api/admin/projects")
    @require_admin
    def admin_create_project():
        data = request.get_json(silent=True) or {}
        title = str(data.get("title", "")).strip()
        if not title:
            return jsonify({"error": "Project title is required."}), 400
        slug = slugify(data.get("slug") or title)
        conn = db_conn()
        try:
            existing = conn.execute("SELECT id FROM projects WHERE slug = ?", (slug,)).fetchone()
            if existing:
                slug = f"{slug}-{int(datetime.now().timestamp()) % 10000}"
            max_order = conn.execute("SELECT COALESCE(MAX(display_order), 0) FROM projects").fetchone()[0]
            now = utc_now_iso()
            cur = conn.execute(
                """
                INSERT INTO projects (
                    slug, title, subtitle, category, tagline, description,
                    tech_stack_json, features_json, contributions_json, highlights_json,
                    live_url, live_label, github_url, play_store_url,
                    visual_theme, is_featured, display_order, status_badge, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    slug,
                    title,
                    str(data.get("subtitle", "")).strip(),
                    str(data.get("category", "Software Development")).strip(),
                    str(data.get("tagline", "")).strip(),
                    str(data.get("description", "")).strip(),
                    json.dumps([str(x).strip() for x in (data.get("techStack") or []) if str(x).strip()]),
                    json.dumps([str(x).strip() for x in (data.get("features") or []) if str(x).strip()]),
                    json.dumps([str(x).strip() for x in (data.get("contributions") or []) if str(x).strip()]),
                    json.dumps([str(x).strip() for x in (data.get("highlights") or []) if str(x).strip()]),
                    normalize_url(data.get("liveUrl", "")),
                    str(data.get("liveLabel", "Visit Live Website")).strip() or "Visit Live Website",
                    normalize_url(data.get("githubUrl", "")),
                    normalize_url(data.get("playStoreUrl", "")),
                    str(data.get("visualTheme", "default")).strip() or "default",
                    1 if data.get("isFeatured", True) else 0,
                    int(data.get("displayOrder", max_order + 1)),
                    str(data.get("statusBadge", "")).strip(),
                    now,
                    now,
                ),
            )
            conn.commit()
            row = conn.execute("SELECT * FROM projects WHERE id = ?", (cur.lastrowid,)).fetchone()
            return jsonify({"project": serialize_project(row), "message": "Project created."}), 201
        finally:
            conn.close()

    @app.put("/api/admin/projects/<int:project_id>")
    @require_admin
    def admin_update_project(project_id: int):
        data = request.get_json(silent=True) or {}
        conn = db_conn()
        try:
            row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
            if not row:
                return jsonify({"error": "Project not found."}), 404
            title = str(data.get("title", row["title"])).strip()
            if not title:
                return jsonify({"error": "Project title is required."}), 400
            slug = slugify(data.get("slug") or row["slug"])
            dup = conn.execute("SELECT id FROM projects WHERE slug = ? AND id != ?", (slug, project_id)).fetchone()
            if dup:
                return jsonify({"error": "Another project already uses that slug."}), 409

            def to_list(key: str, fallback: str) -> str:
                if isinstance(data.get(key), list):
                    return json.dumps([str(x).strip() for x in data[key] if str(x).strip()])
                return fallback

            conn.execute(
                """
                UPDATE projects SET
                    slug = ?, title = ?, subtitle = ?, category = ?, tagline = ?, description = ?,
                    tech_stack_json = ?, features_json = ?, contributions_json = ?, highlights_json = ?,
                    live_url = ?, live_label = ?, github_url = ?, play_store_url = ?,
                    visual_theme = ?, is_featured = ?, display_order = ?, status_badge = ?, updated_at = ?
                WHERE id = ?
                """,
                (
                    slug,
                    title,
                    str(data.get("subtitle", row["subtitle"])).strip(),
                    str(data.get("category", row["category"])).strip(),
                    str(data.get("tagline", row["tagline"])).strip(),
                    str(data.get("description", row["description"])).strip(),
                    to_list("techStack", row["tech_stack_json"]),
                    to_list("features", row["features_json"]),
                    to_list("contributions", row["contributions_json"]),
                    to_list("highlights", row["highlights_json"]),
                    normalize_url(data.get("liveUrl", row["live_url"])),
                    str(data.get("liveLabel", row["live_label"])).strip() or "Visit Live Website",
                    normalize_url(data.get("githubUrl", row["github_url"])),
                    normalize_url(data.get("playStoreUrl", row["play_store_url"])),
                    str(data.get("visualTheme", row["visual_theme"])).strip() or "default",
                    1 if data.get("isFeatured", bool(row["is_featured"])) else 0,
                    int(data.get("displayOrder", row["display_order"])),
                    str(data.get("statusBadge", row["status_badge"])).strip(),
                    utc_now_iso(),
                    project_id,
                ),
            )
            conn.commit()
            updated = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
            return jsonify({"project": serialize_project(updated), "message": "Project updated."})
        finally:
            conn.close()

    @app.post("/api/admin/projects/reorder")
    @require_admin
    def admin_reorder_projects():
        data = request.get_json(silent=True) or {}
        ordered_ids = data.get("orderedIds") or []
        if not isinstance(ordered_ids, list):
            return jsonify({"error": "orderedIds must be a list."}), 400
        conn = db_conn()
        try:
            for idx, pid in enumerate(ordered_ids, start=1):
                conn.execute("UPDATE projects SET display_order = ?, updated_at = ? WHERE id = ?", (idx, utc_now_iso(), int(pid)))
            conn.commit()
            rows = conn.execute("SELECT * FROM projects ORDER BY display_order ASC, id ASC").fetchall()
            return jsonify({"projects": [serialize_project(r) for r in rows], "message": "Project order saved."})
        finally:
            conn.close()

    @app.post("/api/admin/projects/<int:project_id>/screenshot")
    @require_admin
    def admin_upload_project_screenshot(project_id: int):
        file_obj = request.files.get("screenshot")
        try:
            stored, original = validate_and_save_image(
                file_obj,
                Path(app.config["MEDIA_ROOT"]) / "projects",
                app.config["MAX_IMAGE_SIZE_BYTES"],
            )
        except ValueError as exc:
            return jsonify({"error": str(exc)}), 400

        conn = db_conn()
        try:
            row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
            if not row:
                new_path = safe_media_path(Path(app.config["MEDIA_ROOT"]), "projects", stored)
                if new_path and new_path.exists():
                    new_path.unlink(missing_ok=True)
                return jsonify({"error": "Project not found."}), 404
            prev = row["screenshot_filename"]
            conn.execute(
                "UPDATE projects SET screenshot_filename = ?, screenshot_original = ?, updated_at = ? WHERE id = ?",
                (stored, original, utc_now_iso(), project_id),
            )
            conn.commit()
            if prev:
                old_path = safe_media_path(Path(app.config["MEDIA_ROOT"]), "projects", prev)
                if old_path and old_path.exists():
                    old_path.unlink(missing_ok=True)
            updated = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
            return jsonify({"project": serialize_project(updated), "message": "Screenshot uploaded."})
        finally:
            conn.close()

    @app.delete("/api/admin/projects/<int:project_id>/screenshot")
    @require_admin
    def admin_delete_project_screenshot(project_id: int):
        conn = db_conn()
        try:
            row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
            if not row:
                return jsonify({"error": "Project not found."}), 404
            prev = row["screenshot_filename"]
            conn.execute(
                "UPDATE projects SET screenshot_filename = NULL, screenshot_original = NULL, updated_at = ? WHERE id = ?",
                (utc_now_iso(), project_id),
            )
            conn.commit()
            if prev:
                old_path = safe_media_path(Path(app.config["MEDIA_ROOT"]), "projects", prev)
                if old_path and old_path.exists():
                    old_path.unlink(missing_ok=True)
            updated = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
            return jsonify({"project": serialize_project(updated), "message": "Screenshot removed."})
        finally:
            conn.close()

    @app.delete("/api/admin/projects/<int:project_id>")
    @require_admin
    def admin_delete_project(project_id: int):
        conn = db_conn()
        try:
            row = conn.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
            if not row:
                return jsonify({"error": "Project not found."}), 404
            conn.execute("DELETE FROM projects WHERE id = ?", (project_id,))
            conn.commit()
            if row["screenshot_filename"]:
                old_path = safe_media_path(Path(app.config["MEDIA_ROOT"]), "projects", row["screenshot_filename"])
                if old_path and old_path.exists():
                    old_path.unlink(missing_ok=True)
            return jsonify({"success": True, "message": "Project deleted."})
        finally:
            conn.close()

    # ── ADMIN SKILLS ──────────────────────────────────────────────────────────

    @app.get("/api/admin/skills")
    @require_admin
    def admin_list_skills():
        conn = db_conn()
        try:
            rows = conn.execute("SELECT * FROM skills ORDER BY category ASC, display_order ASC, id ASC").fetchall()
            return jsonify({"skills": [serialize_skill(r) for r in rows]})
        finally:
            conn.close()

    @app.post("/api/admin/skills")
    @require_admin
    def admin_create_skill():
        data = request.get_json(silent=True) or {}
        name = str(data.get("name", "")).strip()
        category = str(data.get("category", "Programming")).strip()
        if not name:
            return jsonify({"error": "Skill name is required."}), 400
        conn = db_conn()
        try:
            max_order = conn.execute("SELECT COALESCE(MAX(display_order), 0) FROM skills WHERE category = ?", (category,)).fetchone()[0]
            cur = conn.execute(
                "INSERT INTO skills (name, category, skill_type, note, icon_key, display_order) VALUES (?, ?, ?, ?, ?, ?)",
                (
                    name,
                    category,
                    str(data.get("skillType", "practical")).strip(),
                    str(data.get("note", "")).strip(),
                    str(data.get("iconKey", "code")).strip(),
                    int(data.get("displayOrder", max_order + 1)),
                ),
            )
            conn.commit()
            row = conn.execute("SELECT * FROM skills WHERE id = ?", (cur.lastrowid,)).fetchone()
            return jsonify({"skill": serialize_skill(row), "message": "Skill added."}), 201
        finally:
            conn.close()

    @app.put("/api/admin/skills/<int:skill_id>")
    @require_admin
    def admin_update_skill(skill_id: int):
        data = request.get_json(silent=True) or {}
        conn = db_conn()
        try:
            row = conn.execute("SELECT * FROM skills WHERE id = ?", (skill_id,)).fetchone()
            if not row:
                return jsonify({"error": "Skill not found."}), 404
            conn.execute(
                "UPDATE skills SET name = ?, category = ?, skill_type = ?, note = ?, icon_key = ?, display_order = ? WHERE id = ?",
                (
                    str(data.get("name", row["name"])).strip() or row["name"],
                    str(data.get("category", row["category"])).strip(),
                    str(data.get("skillType", row["skill_type"])).strip(),
                    str(data.get("note", row["note"])).strip(),
                    str(data.get("iconKey", row["icon_key"])).strip(),
                    int(data.get("displayOrder", row["display_order"])),
                    skill_id,
                ),
            )
            conn.commit()
            updated = conn.execute("SELECT * FROM skills WHERE id = ?", (skill_id,)).fetchone()
            return jsonify({"skill": serialize_skill(updated), "message": "Skill updated."})
        finally:
            conn.close()

    @app.delete("/api/admin/skills/<int:skill_id>")
    @require_admin
    def admin_delete_skill(skill_id: int):
        conn = db_conn()
        try:
            conn.execute("DELETE FROM skills WHERE id = ?", (skill_id,))
            conn.commit()
            return jsonify({"success": True, "message": "Skill deleted."})
        finally:
            conn.close()

    # ── ADMIN EXPERIENCES, EDUCATION & CERTIFICATIONS ─────────────────────────

    @app.get("/api/admin/experiences")
    @require_admin
    def admin_list_experiences():
        conn = db_conn()
        try:
            rows = conn.execute("SELECT * FROM experiences ORDER BY display_order ASC, id ASC").fetchall()
            edu_rows = conn.execute("SELECT * FROM education ORDER BY display_order ASC, id ASC").fetchall()
            cert_rows = conn.execute("SELECT * FROM certifications ORDER BY display_order ASC, id ASC").fetchall()
            return jsonify({
                "experiences": [serialize_experience(r) for r in rows],
                "education": [dict(r) for r in edu_rows],
                "certifications": [dict(r) for r in cert_rows],
            })
        finally:
            conn.close()

    @app.post("/api/admin/experiences")
    @require_admin
    def admin_create_experience():
        data = request.get_json(silent=True) or {}
        company = str(data.get("company", "")).strip()
        role = str(data.get("role", "")).strip()
        if not company or not role:
            return jsonify({"error": "Company and role are required."}), 400
        now = utc_now_iso()
        conn = db_conn()
        try:
            max_order = conn.execute("SELECT COALESCE(MAX(display_order), 0) FROM experiences").fetchone()[0]
            cur = conn.execute(
                """
                INSERT INTO experiences (
                    company, role, duration, location, company_summary,
                    responsibilities_json, linked_project_slugs_json, display_order, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    company,
                    role,
                    str(data.get("duration", "")).strip(),
                    str(data.get("location", "")).strip(),
                    str(data.get("companySummary", "")).strip(),
                    json.dumps([str(x).strip() for x in (data.get("responsibilities") or []) if str(x).strip()]),
                    json.dumps([slugify(str(x)) for x in (data.get("linkedProjectSlugs") or []) if str(x).strip()]),
                    int(data.get("displayOrder", max_order + 1)),
                    now,
                    now,
                ),
            )
            conn.commit()
            row = conn.execute("SELECT * FROM experiences WHERE id = ?", (cur.lastrowid,)).fetchone()
            return jsonify({"experience": serialize_experience(row), "message": "Experience added."}), 201
        finally:
            conn.close()

    @app.put("/api/admin/experiences/<int:exp_id>")
    @require_admin
    def admin_update_experience(exp_id: int):
        data = request.get_json(silent=True) or {}
        conn = db_conn()
        try:
            row = conn.execute("SELECT * FROM experiences WHERE id = ?", (exp_id,)).fetchone()
            if not row:
                return jsonify({"error": "Experience not found."}), 404
            resps = row["responsibilities_json"]
            if isinstance(data.get("responsibilities"), list):
                resps = json.dumps([str(x).strip() for x in data["responsibilities"] if str(x).strip()])
            linked = row["linked_project_slugs_json"]
            if isinstance(data.get("linkedProjectSlugs"), list):
                linked = json.dumps([slugify(str(x)) for x in data["linkedProjectSlugs"] if str(x).strip()])
            conn.execute(
                """
                UPDATE experiences SET
                    company = ?, role = ?, duration = ?, location = ?, company_summary = ?,
                    responsibilities_json = ?, linked_project_slugs_json = ?, display_order = ?, updated_at = ?
                WHERE id = ?
                """,
                (
                    str(data.get("company", row["company"])).strip() or row["company"],
                    str(data.get("role", row["role"])).strip() or row["role"],
                    str(data.get("duration", row["duration"])).strip(),
                    str(data.get("location", row["location"])).strip(),
                    str(data.get("companySummary", row["company_summary"])).strip(),
                    resps,
                    linked,
                    int(data.get("displayOrder", row["display_order"])),
                    utc_now_iso(),
                    exp_id,
                ),
            )
            conn.commit()
            updated = conn.execute("SELECT * FROM experiences WHERE id = ?", (exp_id,)).fetchone()
            return jsonify({"experience": serialize_experience(updated), "message": "Experience updated."})
        finally:
            conn.close()

    @app.delete("/api/admin/experiences/<int:exp_id>")
    @require_admin
    def admin_delete_experience(exp_id: int):
        conn = db_conn()
        try:
            conn.execute("DELETE FROM experiences WHERE id = ?", (exp_id,))
            conn.commit()
            return jsonify({"success": True, "message": "Experience deleted."})
        finally:
            conn.close()

    @app.post("/api/admin/education")
    @require_admin
    def admin_create_education():
        data = request.get_json(silent=True) or {}
        if not str(data.get("degree", "")).strip():
            return jsonify({"error": "Degree is required."}), 400
        conn = db_conn()
        try:
            cur = conn.execute(
                "INSERT INTO education (degree, institution, university, duration, details, display_order) VALUES (?, ?, ?, ?, ?, ?)",
                (
                    str(data.get("degree", "")).strip(),
                    str(data.get("institution", "")).strip(),
                    str(data.get("university", "")).strip(),
                    str(data.get("duration", "")).strip(),
                    str(data.get("details", "")).strip(),
                    int(data.get("displayOrder", 1)),
                ),
            )
            conn.commit()
            row = conn.execute("SELECT * FROM education WHERE id = ?", (cur.lastrowid,)).fetchone()
            return jsonify({"education": dict(row), "message": "Education added."}), 201
        finally:
            conn.close()

    @app.put("/api/admin/education/<int:edu_id>")
    @require_admin
    def admin_update_education(edu_id: int):
        data = request.get_json(silent=True) or {}
        conn = db_conn()
        try:
            row = conn.execute("SELECT * FROM education WHERE id = ?", (edu_id,)).fetchone()
            if not row:
                return jsonify({"error": "Education entry not found."}), 404
            conn.execute(
                "UPDATE education SET degree = ?, institution = ?, university = ?, duration = ?, details = ?, display_order = ? WHERE id = ?",
                (
                    str(data.get("degree", row["degree"])).strip(),
                    str(data.get("institution", row["institution"])).strip(),
                    str(data.get("university", row["university"])).strip(),
                    str(data.get("duration", row["duration"])).strip(),
                    str(data.get("details", row["details"])).strip(),
                    int(data.get("displayOrder", row["display_order"])),
                    edu_id,
                ),
            )
            conn.commit()
            updated = conn.execute("SELECT * FROM education WHERE id = ?", (edu_id,)).fetchone()
            return jsonify({"education": dict(updated), "message": "Education updated."})
        finally:
            conn.close()

    @app.delete("/api/admin/education/<int:edu_id>")
    @require_admin
    def admin_delete_education(edu_id: int):
        conn = db_conn()
        try:
            conn.execute("DELETE FROM education WHERE id = ?", (edu_id,))
            conn.commit()
            return jsonify({"success": True})
        finally:
            conn.close()

    @app.post("/api/admin/certifications")
    @require_admin
    def admin_create_certification():
        data = request.get_json(silent=True) or {}
        if not str(data.get("title", "")).strip():
            return jsonify({"error": "Certification title is required."}), 400
        conn = db_conn()
        try:
            cur = conn.execute(
                "INSERT INTO certifications (title, issuer, year, details, display_order) VALUES (?, ?, ?, ?, ?)",
                (
                    str(data.get("title", "")).strip(),
                    str(data.get("issuer", "")).strip(),
                    str(data.get("year", "")).strip(),
                    str(data.get("details", "")).strip(),
                    int(data.get("displayOrder", 1)),
                ),
            )
            conn.commit()
            row = conn.execute("SELECT * FROM certifications WHERE id = ?", (cur.lastrowid,)).fetchone()
            return jsonify({"certification": dict(row), "message": "Certification added."}), 201
        finally:
            conn.close()

    @app.delete("/api/admin/certifications/<int:cert_id>")
    @require_admin
    def admin_delete_certification(cert_id: int):
        conn = db_conn()
        try:
            conn.execute("DELETE FROM certifications WHERE id = ?", (cert_id,))
            conn.commit()
            return jsonify({"success": True})
        finally:
            conn.close()

    # ── ADMIN LEARNING ────────────────────────────────────────────────────────

    @app.get("/api/admin/learning")
    @require_admin
    def admin_list_learning():
        conn = db_conn()
        try:
            rows = conn.execute("SELECT * FROM learning_topics ORDER BY category ASC, display_order ASC, id ASC").fetchall()
            return jsonify({"learningTopics": [serialize_learning(r) for r in rows]})
        finally:
            conn.close()

    @app.post("/api/admin/learning")
    @require_admin
    def admin_create_learning():
        data = request.get_json(silent=True) or {}
        title = str(data.get("title", "")).strip()
        if not title:
            return jsonify({"error": "Topic title is required."}), 400
        category = str(data.get("category", "DEVELOPMENT")).strip().upper()
        conn = db_conn()
        try:
            max_order = conn.execute("SELECT COALESCE(MAX(display_order), 0) FROM learning_topics WHERE category = ?", (category,)).fetchone()[0]
            cur = conn.execute(
                "INSERT INTO learning_topics (title, category, description, focus_level, display_order) VALUES (?, ?, ?, ?, ?)",
                (
                    title,
                    category,
                    str(data.get("description", "")).strip(),
                    str(data.get("focusLevel", "Ongoing Study")).strip(),
                    int(data.get("displayOrder", max_order + 1)),
                ),
            )
            conn.commit()
            row = conn.execute("SELECT * FROM learning_topics WHERE id = ?", (cur.lastrowid,)).fetchone()
            return jsonify({"learningTopic": serialize_learning(row), "message": "Learning topic added."}), 201
        finally:
            conn.close()

    @app.put("/api/admin/learning/<int:topic_id>")
    @require_admin
    def admin_update_learning(topic_id: int):
        data = request.get_json(silent=True) or {}
        conn = db_conn()
        try:
            row = conn.execute("SELECT * FROM learning_topics WHERE id = ?", (topic_id,)).fetchone()
            if not row:
                return jsonify({"error": "Topic not found."}), 404
            conn.execute(
                "UPDATE learning_topics SET title = ?, category = ?, description = ?, focus_level = ?, display_order = ? WHERE id = ?",
                (
                    str(data.get("title", row["title"])).strip() or row["title"],
                    str(data.get("category", row["category"])).strip().upper(),
                    str(data.get("description", row["description"])).strip(),
                    str(data.get("focusLevel", row["focus_level"])).strip(),
                    int(data.get("displayOrder", row["display_order"])),
                    topic_id,
                ),
            )
            conn.commit()
            updated = conn.execute("SELECT * FROM learning_topics WHERE id = ?", (topic_id,)).fetchone()
            return jsonify({"learningTopic": serialize_learning(updated), "message": "Learning topic updated."})
        finally:
            conn.close()

    @app.delete("/api/admin/learning/<int:topic_id>")
    @require_admin
    def admin_delete_learning(topic_id: int):
        conn = db_conn()
        try:
            conn.execute("DELETE FROM learning_topics WHERE id = ?", (topic_id,))
            conn.commit()
            return jsonify({"success": True, "message": "Learning topic deleted."})
        finally:
            conn.close()

    # ── ADMIN CONTACT MESSAGES ────────────────────────────────────────────────

    @app.get("/api/admin/messages")
    @require_admin
    def admin_list_messages():
        conn = db_conn()
        try:
            rows = conn.execute("SELECT * FROM contact_messages ORDER BY created_at DESC").fetchall()
            return jsonify({
                "messages": [
                    {
                        "id": r["id"],
                        "name": r["name"],
                        "email": r["email"],
                        "subject": r["subject"],
                        "message": r["message"],
                        "isRead": bool(r["is_read"]),
                        "createdAt": r["created_at"],
                    }
                    for r in rows
                ]
            })
        finally:
            conn.close()

    @app.patch("/api/admin/messages/<int:msg_id>")
    @require_admin
    def admin_toggle_message(msg_id: int):
        data = request.get_json(silent=True) or {}
        is_read = 1 if data.get("isRead", True) else 0
        conn = db_conn()
        try:
            conn.execute("UPDATE contact_messages SET is_read = ? WHERE id = ?", (is_read, msg_id))
            conn.commit()
            return jsonify({"success": True, "isRead": bool(is_read)})
        finally:
            conn.close()

    @app.delete("/api/admin/messages/<int:msg_id>")
    @require_admin
    def admin_delete_message(msg_id: int):
        conn = db_conn()
        try:
            conn.execute("DELETE FROM contact_messages WHERE id = ?", (msg_id,))
            conn.commit()
            return jsonify({"success": True, "message": "Message deleted."})
        finally:
            conn.close()

    # ── PUBLIC BYTE Q&A ENDPOINT ──────────────────────────────────────────────

    @app.post("/api/byte/ask")
    def byte_ask():
        ip = get_client_ip()
        if not check_rate_limit(f"byte-ask:{ip}", max_requests=40, window_seconds=60):
            return jsonify({"error": "Please pause a moment before asking another question."}), 429

        data = request.get_json(silent=True) or {}
        question = str(data.get("question", "")).strip()[:400]
        active_section = str(data.get("activeSection", "home")).strip()
        active_project = data.get("activeProject")
        active_project_str = str(active_project).strip() if active_project else None

        conn = db_conn()
        try:
            row = conn.execute("SELECT settings_json FROM byte_settings WHERE id = 1").fetchone()
            settings = merge_byte_settings(loads_json(row["settings_json"], DEFAULT_BYTE_SETTINGS) if row else None)
        finally:
            conn.close()

        result = answer_byte_question(
            question=question,
            active_section=active_section,
            active_project=active_project_str,
            custom_explanations=settings.get("explanations"),
        )
        return jsonify(result)

    @app.get("/api/byte/tts/status")
    def byte_tts_status():
        return jsonify(get_available_providers())

    @app.post("/api/byte/tts")
    def byte_tts_synthesize():
        ip = get_client_ip()
        if not check_rate_limit(f"byte-tts:{ip}", max_requests=25, window_seconds=60):
            return jsonify({"error": "Too many voice requests. Please pause briefly."}), 429

        data = request.get_json(silent=True) or {}
        text = str(data.get("text", "")).strip()[:1800]
        if not text:
            return jsonify({"error": "Text is required for speech synthesis."}), 400

        conn = db_conn()
        try:
            row = conn.execute("SELECT settings_json FROM byte_settings WHERE id = 1").fetchone()
            settings = merge_byte_settings(loads_json(row["settings_json"], DEFAULT_BYTE_SETTINGS) if row else None)
        finally:
            conn.close()

        voice_cfg = settings.get("voice") or {}
        if not voice_cfg.get("enabled", True):
            return jsonify({"error": "Voice playback is currently disabled in admin settings."}), 403

        try:
            result = synthesize_neural_tts(
                text=text,
                dictionary=settings.get("pronunciationDictionary") or [],
                rate=float(voice_cfg.get("rate", 0.96)),
                preferred_voice=str(voice_cfg.get("preferredVoice", "")),
            )
            return jsonify(result)
        except Exception as exc:
            return jsonify({
                "provider": "browser-fallback",
                "audioBase64": None,
                "error": f"Neural TTS provider error: {exc}",
            }), 502

    # ── ADMIN BYTE MASCOT SETTINGS ────────────────────────────────────────────

    @app.get("/api/admin/byte-settings")
    @require_admin
    def admin_get_byte_settings():
        conn = db_conn()
        try:
            row = conn.execute("SELECT settings_json, updated_at FROM byte_settings WHERE id = 1").fetchone()
            settings = merge_byte_settings(loads_json(row["settings_json"], DEFAULT_BYTE_SETTINGS) if row else None)
            return jsonify({"byteSettings": settings, "updatedAt": row["updated_at"] if row else None})
        finally:
            conn.close()

    @app.put("/api/admin/byte-settings")
    @require_admin
    def admin_update_byte_settings():
        data = request.get_json(silent=True) or {}
        incoming = data.get("byteSettings", data)
        merged = merge_byte_settings(incoming)
        now = utc_now_iso()
        conn = db_conn()
        try:
            conn.execute(
                """
                INSERT INTO byte_settings (id, settings_json, updated_at)
                VALUES (1, ?, ?)
                ON CONFLICT(id) DO UPDATE SET settings_json = excluded.settings_json, updated_at = excluded.updated_at
                """,
                (json.dumps(merged), now),
            )
            conn.commit()
            return jsonify({"byteSettings": merged, "updatedAt": now, "message": "BYTE mascot settings saved."})
        finally:
            conn.close()

    # ── PRODUCTION SPA SERVING ────────────────────────────────────────────────

    dist_dir = Path(app.config["FRONTEND_DIST_DIR"])

    @app.get("/", defaults={"path": ""})
    @app.get("/<path:path>")
    def serve_spa(path: str):
        if path.startswith("api/"):
            return jsonify({"error": "Endpoint not found."}), 404
        if dist_dir.exists():
            candidate = (dist_dir / path).resolve()
            try:
                candidate.relative_to(dist_dir.resolve())
                if path and candidate.is_file():
                    return send_from_directory(str(dist_dir), path)
            except ValueError:
                pass
            index_file = dist_dir / "index.html"
            if index_file.exists():
                return send_file(str(index_file))
        return jsonify({"message": "Portfolio API running. Start the Vite frontend or run `npm run build` in frontend/."})

    return app


app = create_app()


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=Config.DEBUG)
