import json
import sqlite3
from datetime import datetime, timezone
from pathlib import Path
from typing import Any


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def get_connection(db_path: Path) -> sqlite3.Connection:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(db_path), timeout=15)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL;")
    conn.execute("PRAGMA foreign_keys=ON;")
    return conn


SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS admin_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS profile (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    full_name TEXT NOT NULL,
    short_name TEXT NOT NULL,
    monogram TEXT NOT NULL,
    identities_json TEXT NOT NULL,
    primary_title TEXT NOT NULL,
    location TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT NOT NULL,
    github_url TEXT NOT NULL,
    linkedin_url TEXT NOT NULL,
    hero_eyebrow TEXT NOT NULL,
    hero_heading_lines_json TEXT NOT NULL,
    hero_highlight_words_json TEXT NOT NULL,
    hero_intro TEXT NOT NULL,
    about_heading TEXT NOT NULL,
    about_paragraphs_json TEXT NOT NULL,
    about_interests_json TEXT NOT NULL,
    about_stats_json TEXT NOT NULL,
    philosophy_heading TEXT NOT NULL,
    philosophy_principles_json TEXT NOT NULL,
    philosophy_quote TEXT NOT NULL,
    footer_tagline TEXT NOT NULL,
    footer_signature TEXT NOT NULL,
    seo_title TEXT NOT NULL,
    seo_description TEXT NOT NULL,
    profile_photo_filename TEXT,
    profile_photo_original TEXT,
    profile_photo_updated_at TEXT,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS resumes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    filename TEXT UNIQUE NOT NULL,
    original_name TEXT NOT NULL,
    file_size INTEGER NOT NULL,
    mime_type TEXT NOT NULL,
    is_active INTEGER NOT NULL DEFAULT 0,
    uploaded_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS experiences (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    company TEXT NOT NULL,
    role TEXT NOT NULL,
    duration TEXT NOT NULL,
    location TEXT DEFAULT '',
    company_summary TEXT NOT NULL,
    responsibilities_json TEXT NOT NULL,
    linked_project_slugs_json TEXT NOT NULL,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS education (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    degree TEXT NOT NULL,
    institution TEXT NOT NULL,
    university TEXT NOT NULL,
    duration TEXT NOT NULL,
    details TEXT DEFAULT '',
    display_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS certifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    issuer TEXT DEFAULT '',
    year TEXT DEFAULT '',
    details TEXT DEFAULT '',
    display_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    subtitle TEXT DEFAULT '',
    category TEXT NOT NULL,
    tagline TEXT DEFAULT '',
    description TEXT NOT NULL,
    tech_stack_json TEXT NOT NULL,
    features_json TEXT NOT NULL,
    contributions_json TEXT NOT NULL,
    highlights_json TEXT NOT NULL,
    live_url TEXT DEFAULT '',
    live_label TEXT DEFAULT 'Visit Live Website',
    github_url TEXT DEFAULT '',
    play_store_url TEXT DEFAULT '',
    visual_theme TEXT NOT NULL DEFAULT 'default',
    screenshot_filename TEXT,
    screenshot_original TEXT,
    is_featured INTEGER NOT NULL DEFAULT 1,
    display_order INTEGER NOT NULL DEFAULT 0,
    status_badge TEXT DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS skills (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    skill_type TEXT NOT NULL DEFAULT 'practical',
    note TEXT DEFAULT '',
    icon_key TEXT DEFAULT '',
    display_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS learning_topics (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT DEFAULT '',
    focus_level TEXT DEFAULT 'Active Learning',
    display_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS contact_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    is_read INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS github_cache (
    cache_key TEXT PRIMARY KEY,
    payload_json TEXT NOT NULL,
    fetched_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS byte_settings (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    settings_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
);
"""


from byte_knowledge import DEFAULT_EXPLANATIONS, DEFAULT_PROJECT_EXPLANATIONS
from byte_tts import DEFAULT_PRONUNCIATION_DICTIONARY

DEFAULT_BYTE_SETTINGS: dict[str, Any] = {
    "enabled": True,
    "autoIntro": False,          # On-demand by default — no automatic popups
    "interactiveMode": True,
    "speechBubbles": False,      # User-triggered explanations only by default
    "sectionAnimations": True,   # Contextual posture, props & animated travel
    "movementMode": "flight",    # "flight" | "corner" | "static"
    "cursorAwareness": True,     # Subtle pupil & head tracking toward cursor
    "idleFrequency": 1.0,        # 0.5 - 1.5 multiplier for idle variation pace
    "enableFlying": True,
    "enableIdle": True,
    "enableProjectAnimations": True,
    "enableInteractionAnimations": True,
    "enableMobileAnimations": True,
    "introMode": "click",        # "click" | "auto"
    "introDelayMs": 700,
    "speechDurationMs": 6000,
    "messageCooldownMs": 2500,
    "characterScale": 1.0,       # 0.7 - 1.3
    "voice": {
        "enabled": True,         # Allow optional user-clicked TTS (never autoplays!)
        "rate": 0.96,            # Moderate conversational rate
        "volume": 0.9,           # 0.0 - 1.0
        "preferredVoice": "",
    },
    "pronunciationDictionary": DEFAULT_PRONUNCIATION_DICTIONARY,
    "animations": {
        "idle": True,
        "walking": True,
        "flying": True,
        "landing": True,
        "thinking": True,
        "talking": True,
        "pointing": True,
        "waving": True,
        "coding": True,
        "reading": True,
        "celebrating": True,
        "thoughtful": True,
        "sleeping": True,
    },
    "accessories": {
        "fancistore": True,
        "datastow": True,
        "raitha-rakshe": True,
        "redflow": True,
        "cropconnect": True,
    },
    "explanations": {
        "sections": DEFAULT_EXPLANATIONS,
        "projects": DEFAULT_PROJECT_EXPLANATIONS,
    },
    "messages": {
        "heroPrimary": "Hey there! I'm BYTE.",
        "heroSecondary": "Click me anytime to explore Shrinivasaprasad's projects, experience, and skills!",
        "aboutPrimary": "Meet the developer behind these projects!",
        "aboutSecondary": "Someone who loves building things and understanding how technology works.",
        "aboutExtra": "He's passionate about software development, backend engineering, Linux internals, networking, and building real-world applications.",
        "experiencePrimary": "He's building real-world products at Turya Tech Solutions!",
        "experienceSecondary": "Working as part of a two-member development team, contributing to product development, implementation, debugging, and testing.",
        "skillsPrimary": "Here's his developer toolkit!",
        "skillsSecondary": "Python, Django, Flask, JavaScript, React, PostgreSQL, MongoDB, and more.",
        "learningPrimary": "Always learning. Always building.",
        "learningSecondary": "Currently exploring Linux internals, operating systems, networking, cybersecurity, and system design.",
        "philosophyPrimary": "Code. Debug. Deploy. Repeat!",
        "philosophySecondary": "Building the future, line by line.",
        "githubPrimary": "Curious about the code? Check out his public GitHub repositories!",
        "resumePrimary": "Need the full snapshot? Preview or download his latest resume PDF here!",
        "contactPrimary": "That's Shrinivasaprasad's world!",
        "contactSecondary": "Have an interesting idea? Let's build something together.",
        "contactSuccess": "Awesome! Your message has been sent!",
        "projects": {
            "fancistore": {
                "primary": "Let's take local businesses online!",
                "secondary": "FanciStore helps traditional retailers, shops, and boutiques establish their online presence.",
            },
            "datastow": {
                "primary": "Working with data, building smarter solutions!",
                "secondary": "DataStow focuses on enterprise data management and analytics.",
            },
            "raitha-rakshe": {
                "primary": "Technology can make a real difference!",
                "secondary": "Raitha Rakshe is an all-in-one digital platform developed for farmers.",
            },
            "redflow": {
                "primary": "Building technology with meaningful impact.",
                "secondary": "RedFlow helps manage blood inventory and provides blood availability information.",
            },
            "cropconnect": {
                "primary": "Connecting farmers with buyers!",
                "secondary": "CropConnect creates a digital marketplace with product bidding and auction functionality.",
            },
        },
    },
}


def merge_byte_settings(raw: dict[str, Any] | None) -> dict[str, Any]:
    import copy
    merged = copy.deepcopy(DEFAULT_BYTE_SETTINGS)
    if not isinstance(raw, dict):
        return merged
    for key, default_val in DEFAULT_BYTE_SETTINGS.items():
        if key not in raw:
            continue
        if key == "accessories" and isinstance(raw[key], dict):
            for ak in default_val:
                if ak in raw[key]:
                    merged["accessories"][ak] = bool(raw[key][ak])
        elif key == "animations" and isinstance(raw[key], dict):
            for ak in default_val:
                if ak in raw[key]:
                    merged["animations"][ak] = bool(raw[key][ak])
        elif key == "voice" and isinstance(raw[key], dict):
            if "enabled" in raw[key]:
                merged["voice"]["enabled"] = bool(raw[key]["enabled"])
            if "rate" in raw[key]:
                try:
                    merged["voice"]["rate"] = round(max(0.7, min(1.4, float(raw[key]["rate"]))), 2)
                except (TypeError, ValueError):
                    pass
            if "volume" in raw[key]:
                try:
                    merged["voice"]["volume"] = round(max(0.0, min(1.0, float(raw[key]["volume"]))), 2)
                except (TypeError, ValueError):
                    pass
            if "preferredVoice" in raw[key]:
                merged["voice"]["preferredVoice"] = str(raw[key]["preferredVoice"] or "").strip()[:120]
        elif key == "pronunciationDictionary" and isinstance(raw[key], list):
            cleaned_dict = []
            for entry in raw[key]:
                if isinstance(entry, dict) and str(entry.get("term", "")).strip():
                    cleaned_dict.append({
                        "term": str(entry.get("term", "")).strip()[:120],
                        "pronunciation": str(entry.get("pronunciation", "")).strip()[:160],
                        "ipa": str(entry.get("ipa", "")).strip()[:160],
                        "note": str(entry.get("note", "")).strip()[:160],
                    })
            merged["pronunciationDictionary"] = cleaned_dict
        elif key == "explanations" and isinstance(raw[key], dict):
            for group in ("sections", "projects"):
                inc_group = raw[key].get(group)
                if isinstance(inc_group, dict):
                    for ek, ev in inc_group.items():
                        if isinstance(ev, dict):
                            base_entry = merged["explanations"][group].get(ek, {"title": ek.title(), "overview": "", "detailed": "", "technical": ""})
                            merged["explanations"][group][ek] = {
                                "title": str(ev.get("title", base_entry["title"])).strip() or base_entry["title"],
                                "overview": str(ev.get("overview", base_entry["overview"])).strip(),
                                "detailed": str(ev.get("detailed", base_entry["detailed"])).strip(),
                                "technical": str(ev.get("technical", base_entry["technical"])).strip(),
                            }
        elif key == "messages" and isinstance(raw[key], dict):
            for mk, mv in raw[key].items():
                if mk == "projects" and isinstance(mv, dict):
                    for pk, pv in mv.items():
                        if isinstance(pv, dict):
                            merged["messages"]["projects"][pk] = {
                                "primary": str(pv.get("primary", "")).strip(),
                                "secondary": str(pv.get("secondary", "")).strip(),
                            }
                elif isinstance(mv, str):
                    merged["messages"][mk] = mv.strip()
        elif isinstance(default_val, bool):
            merged[key] = bool(raw[key])
        elif isinstance(default_val, int):
            try:
                merged[key] = int(raw[key])
            except (TypeError, ValueError):
                pass
        elif isinstance(default_val, float):
            try:
                merged[key] = float(raw[key])
            except (TypeError, ValueError):
                pass
        elif isinstance(default_val, str):
            merged[key] = str(raw[key]).strip()
    merged["introDelayMs"] = max(200, min(5000, int(merged["introDelayMs"])))
    merged["speechDurationMs"] = max(2000, min(15000, int(merged["speechDurationMs"])))
    merged["messageCooldownMs"] = max(500, min(15000, int(merged["messageCooldownMs"])))
    merged["characterScale"] = round(max(0.7, min(1.3, float(merged["characterScale"]))), 2)
    merged["idleFrequency"] = round(max(0.5, min(1.5, float(merged.get("idleFrequency", 1.0)))), 2)
    if merged.get("movementMode") not in ("flight", "corner", "static"):
        merged["movementMode"] = "flight"
    if merged["introMode"] not in ("auto", "click"):
        merged["introMode"] = "click"
    return merged


def init_db(db_path: Path) -> None:
    conn = get_connection(db_path)
    try:
        conn.executescript(SCHEMA_SQL)
        conn.execute(
            "INSERT OR IGNORE INTO byte_settings (id, settings_json, updated_at) VALUES (1, ?, ?)",
            (json.dumps(DEFAULT_BYTE_SETTINGS), utc_now_iso()),
        )
        conn.commit()
    finally:
        conn.close()


def loads_json(value: str | None, default: Any) -> Any:
    if not value:
        return default
    try:
        return json.loads(value)
    except (TypeError, ValueError):
        return default
