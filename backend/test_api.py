import io
from pathlib import Path

import pytest
from PIL import Image
from werkzeug.security import generate_password_hash

from app import create_app
from db import get_connection, utc_now_iso
from seed import seed_database


@pytest.fixture()
def client(tmp_path: Path):
    db_path = tmp_path / "test_portfolio.db"
    media_root = tmp_path / "media"
    app = create_app({
        "TESTING": True,
        "SECRET_KEY": "test-secret-key",
        "SQLITE_PATH": db_path,
        "MEDIA_ROOT": media_root,
        "MAX_IMAGE_SIZE_BYTES": 2 * 1024 * 1024,
        "MAX_RESUME_SIZE_BYTES": 2 * 1024 * 1024,
    })

    # Seed realistic portfolio rows + a test admin user inside isolated tmp_path
    import seed
    orig_db, orig_media = seed.Config.SQLITE_PATH, seed.Config.MEDIA_ROOT
    seed.Config.SQLITE_PATH = db_path
    seed.Config.MEDIA_ROOT = media_root
    try:
        seed_database(create_admin_interactive=False)
    finally:
        seed.Config.SQLITE_PATH = orig_db
        seed.Config.MEDIA_ROOT = orig_media

    conn = get_connection(db_path)
    now = utc_now_iso()
    conn.execute(
        "INSERT INTO admin_users (username, email, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
        ("testadmin", "admin@example.com", generate_password_hash("StrongPass!123"), now, now),
    )
    conn.commit()
    conn.close()

    with app.test_client() as test_client:
        yield test_client


CSRF = {"X-Requested-With": "XMLHttpRequest"}


def login(client, username="testadmin", password="StrongPass!123"):
    return client.post("/api/auth/login", json={"username": username, "password": password}, headers=CSRF)


def test_public_portfolio_and_seeded_assets(client):
    res = client.get("/api/portfolio")
    assert res.status_code == 200
    data = res.get_json()
    assert data["profile"]["fullName"] == "Shrinivasaprasad Naduvinamani"
    assert len(data["projects"]) == 5
    slugs = [p["slug"] for p in data["projects"]]
    assert set(slugs) == {"fancistore", "datastow", "raitha-rakshe", "redflow", "cropconnect"}
    assert data["profile"]["profilePhotoUrl"] is not None
    assert data["activeResume"] is not None

    # Actual photo & resume bytes serve cleanly
    photo_res = client.get(data["profile"]["profilePhotoUrl"])
    assert photo_res.status_code == 200
    assert photo_res.mimetype in ("image/jpeg", "image/png", "image/webp")

    pdf_res = client.get("/api/resume/file")
    assert pdf_res.status_code == 200
    assert pdf_res.data.startswith(b"%PDF-")

    dl_res = client.get("/api/resume/file?download=1")
    assert dl_res.status_code == 200
    assert "attachment" in dl_res.headers.get("Content-Disposition", "")


def test_admin_routes_require_auth_and_csrf(client):
    assert client.get("/api/admin/overview").status_code == 401
    assert client.put("/api/admin/profile", json={"fullName": "Hack"}, headers=CSRF).status_code == 401
    assert client.post("/api/auth/login", json={"username": "testadmin", "password": "wrong"}, headers=CSRF).status_code == 401

    # Missing CSRF header rejected
    assert client.post("/api/auth/login", json={"username": "testadmin", "password": "StrongPass!123"}).status_code == 403

    r = login(client)
    assert r.status_code == 200
    assert r.get_json()["authenticated"] is True
    assert client.get("/api/admin/overview").status_code == 200

    # Logout clears session
    assert client.post("/api/auth/logout", headers=CSRF).status_code == 200
    assert client.get("/api/admin/overview").status_code == 401


def test_photo_and_resume_upload_validation(client):
    assert login(client).status_code == 200

    # Reject fake image
    bad_img = client.post(
        "/api/admin/profile/photo",
        data={"photo": (io.BytesIO(b"not an image"), "fake.png")},
        content_type="multipart/form-data",
        headers=CSRF,
    )
    assert bad_img.status_code == 400

    # Accept real PNG image
    buf = io.BytesIO()
    Image.new("RGB", (64, 64), (27, 39, 74)).save(buf, format="PNG")
    buf.seek(0)
    ok_img = client.post(
        "/api/admin/profile/photo",
        data={"photo": (buf, "portrait.png")},
        content_type="multipart/form-data",
        headers=CSRF,
    )
    assert ok_img.status_code == 200
    assert ok_img.get_json()["profile"]["profilePhotoOriginal"] == "portrait.png"

    # Reject non-PDF resume
    bad_pdf = client.post(
        "/api/admin/resumes",
        data={"resume": (io.BytesIO(b"hello world"), "resume.pdf")},
        content_type="multipart/form-data",
        headers=CSRF,
    )
    assert bad_pdf.status_code == 400

    # Accept valid PDF resume and ensure public download switches immediately
    valid_pdf = b"%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\n%%EOF\n"
    ok_pdf = client.post(
        "/api/admin/resumes",
        data={"resume": (io.BytesIO(valid_pdf), "Updated_Resume.pdf"), "setActive": "true"},
        content_type="multipart/form-data",
        headers=CSRF,
    )
    assert ok_pdf.status_code == 201
    served = client.get("/api/resume/file?download=1")
    assert served.data == valid_pdf
    assert "Updated_Resume.pdf" in served.headers.get("Content-Disposition", "")


def test_project_crud_and_contact_inbox(client):
    assert login(client).status_code == 200

    created = client.post(
        "/api/admin/projects",
        json={
            "title": "Test Tool",
            "category": "CLI | Python",
            "description": "A diagnostic utility.",
            "techStack": ["Python", "Pytest"],
            "isFeatured": True,
        },
        headers=CSRF,
    )
    assert created.status_code == 201
    pid = created.get_json()["project"]["id"]

    updated = client.put(
        f"/api/admin/projects/{pid}",
        json={"title": "Test Tool v2", "liveUrl": "example.com"},
        headers=CSRF,
    )
    assert updated.status_code == 200
    assert updated.get_json()["project"]["liveUrl"] == "https://example.com"

    deleted = client.delete(f"/api/admin/projects/{pid}", headers=CSRF)
    assert deleted.status_code == 200

    # Contact form validation + persistence
    bad_msg = client.post("/api/contact", json={"name": "A", "email": "bad", "subject": "Hi", "message": "short"})
    assert bad_msg.status_code == 400

    good_msg = client.post(
        "/api/contact",
        json={
            "name": "Recruiter",
            "email": "recruiter@example.com",
            "subject": "Software Developer Role",
            "message": "We would love to connect regarding an internship opportunity.",
        },
    )
    assert good_msg.status_code == 201

    inbox = client.get("/api/admin/messages").get_json()["messages"]
    assert len(inbox) == 1
    assert inbox[0]["isRead"] is False

    client.patch(f"/api/admin/messages/{inbox[0]['id']}", json={"isRead": True}, headers=CSRF)
    assert client.get("/api/admin/messages").get_json()["messages"][0]["isRead"] is True


def test_byte_settings_auth_and_persistence(client):
    # Public portfolio includes byteSettings defaults
    pub = client.get("/api/portfolio").get_json()
    assert "byteSettings" in pub
    assert pub["byteSettings"]["enabled"] is True
    assert pub["byteSettings"]["messages"]["heroPrimary"] == "Hey there! I'm BYTE."

    # Admin endpoints require auth
    assert client.get("/api/admin/byte-settings").status_code == 401
    assert client.put("/api/admin/byte-settings", json={"enabled": False}, headers=CSRF).status_code == 401

    assert login(client).status_code == 200
    current = client.get("/api/admin/byte-settings").get_json()["byteSettings"]
    current["characterScale"] = 1.15
    current["accessories"]["redflow"] = False
    current["messages"]["heroPrimary"] = "Hello from BYTE!"

    upd = client.put("/api/admin/byte-settings", json={"byteSettings": current}, headers=CSRF)
    assert upd.status_code == 200
    saved = upd.get_json()["byteSettings"]
    assert saved["characterScale"] == 1.15
    assert saved["accessories"]["redflow"] is False
    assert saved["messages"]["heroPrimary"] == "Hello from BYTE!"

    # Persists to public portfolio endpoint
    pub2 = client.get("/api/portfolio").get_json()["byteSettings"]
    assert pub2["characterScale"] == 1.15
    assert pub2["accessories"]["redflow"] is False
    assert pub2["messages"]["heroPrimary"] == "Hello from BYTE!"


def test_byte_qa_endpoint_strictly_grounded(client):
    r1 = client.post("/api/byte/ask", json={"question": "How does RedFlow manage blood availability?", "activeSection": "projects", "activeProject": "redflow"})
    assert r1.status_code == 200
    a1 = r1.get_json()
    assert a1["matched"] is True
    assert a1["topic"] == "redflow"
    assert "50 km" in a1["answer"] or "50-kilometer" in a1["answer"]
    assert "10" in a1["answer"]
    assert "CropConnect" not in a1["answer"]

    r2 = client.post("/api/byte/ask", json={"question": "What technologies were used in CropConnect?", "activeSection": "projects", "activeProject": "redflow"})
    assert r2.status_code == 200
    a2 = r2.get_json()
    assert a2["topic"] == "cropconnect"
    assert "Flask" in a2["answer"] and "MongoDB" in a2["answer"]
    assert "Django" not in a2["answer"]

    r3 = client.post("/api/byte/ask", json={"question": "What is Shrinivasaprasad's favorite pizza topping?"})
    assert r3.status_code == 200
    assert r3.get_json()["matched"] is False


def test_byte_tts_status_and_pronunciation_dictionary(client):
    st = client.get("/api/byte/tts/status")
    assert st.status_code == 200
    data = st.get_json()
    assert data["activeProvider"] in ("azure", "elevenlabs", "google", "browser-fallback")

    tts = client.post(
        "/api/byte/tts",
        json={"text": "FanciStore, DataStow, RedFlow, CropConnect, and VTU."},
    )
    assert tts.status_code == 200
    body = tts.get_json()
    assert "Fancy Store" in body["spokenText"]
    assert "Data Stow" in body["spokenText"]
    assert "Red Flow" in body["spokenText"]
    assert "Crop Connect" in body["spokenText"]
    assert "V T U" in body["spokenText"]



