"""
Server-side Neural TTS & Pronunciation Dictionary Engine for BYTE.

Supports:
  1. Microsoft Azure AI Speech (en-IN Neural voices + SSML <break>/<sub/>)
  2. ElevenLabs (conversational neural voice)
  3. Google Cloud Text-to-Speech (en-IN Neural2 voices + SSML)

All API credentials are read strictly from server-side environment variables.
When no cloud TTS credentials are configured, endpoints report `browser-fallback`
honestly so the UI keeps the editable pronunciation engine, subtitles, and
synchronized beak animation working cleanly.
"""
from __future__ import annotations

import base64
import html
import os
import re
from typing import Any

import requests

# Editable pronunciation dictionary defaults.
# Note: personal name intentionally uses a neutral editable placeholder alias
# so Shrinivasaprasad can fine-tune exact phonetic spelling inside /admin!
DEFAULT_PRONUNCIATION_DICTIONARY: list[dict[str, str]] = [
    {"term": "Shrinivasaprasad Naduvinamani", "pronunciation": "Shrinivasaprasad Naduvinamani", "ipa": "", "note": "Edit to match your exact spoken pronunciation"},
    {"term": "FanciStore", "pronunciation": "Fancy Store", "ipa": "", "note": "Retail SaaS platform"},
    {"term": "DataStow", "pronunciation": "Data Stow", "ipa": "", "note": "Enterprise data platform"},
    {"term": "Raitha Rakshe", "pronunciation": "Raitha Rakshe", "ipa": "", "note": "Farmer mobile app (edit syllables if needed)"},
    {"term": "RedFlow", "pronunciation": "Red Flow", "ipa": "", "note": "Blood bank management system"},
    {"term": "CropConnect", "pronunciation": "Crop Connect", "ipa": "", "note": "Agricultural bidding marketplace"},
    {"term": "Turya Tech Solutions", "pronunciation": "Turya Tech Solutions", "ipa": "", "note": "Internship startup"},
    {"term": "PostgreSQL", "pronunciation": "Postgres Q L", "ipa": "", "note": "Relational database"},
    {"term": "MongoDB", "pronunciation": "Mongo D B", "ipa": "", "note": "NoSQL database"},
    {"term": "JavaScript", "pronunciation": "Java Script", "ipa": "", "note": "Web language"},
    {"term": "GitHub", "pronunciation": "Git Hub", "ipa": "", "note": "Code hosting"},
    {"term": "VTU", "pronunciation": "V T U", "ipa": "", "note": "Visvesvaraya Technological University"},
    {"term": "Django", "pronunciation": "Jango", "ipa": "", "note": "Python web framework"},
    {"term": "Python", "pronunciation": "Python", "ipa": "", "note": "Primary language"},
    {"term": "Flask", "pronunciation": "Flask", "ipa": "", "note": "Python micro-framework"},
    {"term": "React", "pronunciation": "React", "ipa": "", "note": "UI library"},
    {"term": "Linux", "pronunciation": "Lin-ucks", "ipa": "", "note": "Operating system"},
]


def get_available_providers() -> dict[str, Any]:
    azure_ready = bool(os.getenv("AZURE_SPEECH_KEY") and os.getenv("AZURE_SPEECH_REGION"))
    eleven_ready = bool(os.getenv("ELEVENLABS_API_KEY"))
    google_ready = bool(os.getenv("GOOGLE_TTS_API_KEY"))

    active = "browser-fallback"
    if azure_ready:
        active = "azure"
    elif eleven_ready:
        active = "elevenlabs"
    elif google_ready:
        active = "google"

    return {
        "activeProvider": active,
        "configured": active != "browser-fallback",
        "providers": {
            "azure": {
                "configured": azure_ready,
                "label": "Microsoft Azure AI Speech (en-IN Neural)",
                "voices": ["en-IN-PrabhatNeural", "en-IN-NeerjaNeural", "en-IN-NeerjaExpressiveNeural"],
            },
            "elevenlabs": {
                "configured": eleven_ready,
                "label": "ElevenLabs Neural Voice",
                "voices": [os.getenv("ELEVENLABS_VOICE_ID", "EXAVITQu4vr4xnSDxMaL")],
            },
            "google": {
                "configured": google_ready,
                "label": "Google Cloud TTS (en-IN Neural2)",
                "voices": ["en-IN-Neural2-B", "en-IN-Neural2-A", "en-IN-Wavenet-B"],
            },
        },
        "note": (
            f"Server-side neural TTS active ({active})."
            if active != "browser-fallback"
            else "No cloud TTS API credentials found in backend/.env. Using clearly labeled browser fallback with pronunciation dictionary, sentence pauses, subtitles, and synchronized beak animation."
        ),
    }


def apply_pronunciation_text(text: str, dictionary: list[dict[str, str]]) -> str:
    """Plain-text replacement for non-SSML TTS engines (ElevenLabs / browser fallback)."""
    out = (text or "").replace("•", " ")
    # Sort longest terms first so full names match before shorter tokens
    sorted_entries = sorted(
        [e for e in dictionary if isinstance(e, dict) and e.get("term") and e.get("pronunciation")],
        key=lambda e: len(str(e["term"])),
        reverse=True,
    )
    for entry in sorted_entries:
        term = str(entry["term"]).strip()
        repl = str(entry["pronunciation"]).strip()
        if not term or term.lower() == repl.lower():
            continue
        pattern = re.compile(rf"\b{re.escape(term)}\b", re.IGNORECASE)
        out = pattern.sub(repl, out)
    return out


def build_ssml(
    text: str,
    voice_name: str,
    rate: float,
    dictionary: list[dict[str, str]],
    lang: str = "en-IN",
) -> str:
    """Build SSML with <sub alias>, optional <phoneme ipa>, and natural sentence pauses."""
    rate_pct = f"{round((rate - 1.0) * 100):+d}%"
    escaped = html.escape(text.replace("•", ". "))

    sorted_entries = sorted(
        [e for e in dictionary if isinstance(e, dict) and e.get("term")],
        key=lambda e: len(str(e["term"])),
        reverse=True,
    )
    placeholders: dict[str, str] = {}
    for idx, entry in enumerate(sorted_entries):
        term = str(entry["term"]).strip()
        alias = str(entry.get("pronunciation", "")).strip()
        ipa = str(entry.get("ipa", "")).strip()
        if not term:
            continue
        token = f"__PRON_{idx}__"
        esc_term = html.escape(term)
        if ipa:
            tag = f'<phoneme alphabet="ipa" ph="{html.escape(ipa)}">{esc_term}</phoneme>'
        elif alias and alias.lower() != term.lower():
            tag = f'<sub alias="{html.escape(alias)}">{esc_term}</sub>'
        else:
            continue
        new_text, count = re.subn(rf"\b{re.escape(esc_term)}\b", token, escaped, flags=re.IGNORECASE)
        if count > 0:
            escaped = new_text
            placeholders[token] = tag

    # Natural pauses after sentences & colons
    escaped = re.sub(r"([.!?])\s+", r'\1 <break time="320ms"/> ', escaped)
    escaped = re.sub(r"\n{2,}", ' <break time="480ms"/> ', escaped)
    escaped = escaped.replace("\n", ' <break time="220ms"/> ')

    for token, tag in placeholders.items():
        escaped = escaped.replace(token, tag)

    return (
        f'<speak version="1.0" xml:lang="{lang}">'
        f'<voice name="{html.escape(voice_name)}">'
        f'<prosody rate="{rate_pct}">{escaped}</prosody>'
        f"</voice></speak>"
    )


def synthesize_neural_tts(
    text: str,
    dictionary: list[dict[str, str]],
    rate: float = 1.0,
    preferred_voice: str = "",
) -> dict[str, Any]:
    """Synthesize speech using the first configured cloud neural provider."""
    status = get_available_providers()
    provider = status["activeProvider"]
    processed = apply_pronunciation_text(text, dictionary)

    if provider == "azure":
        key = os.environ["AZURE_SPEECH_KEY"]
        region = os.environ["AZURE_SPEECH_REGION"]
        voice = preferred_voice if preferred_voice.startswith("en-IN-") else "en-IN-PrabhatNeural"
        ssml = build_ssml(text, voice, rate, dictionary, lang="en-IN")
        url = f"https://{region}.tts.speech.microsoft.com/cognitiveservices/v1"
        headers = {
            "Ocp-Apim-Subscription-Key": key,
            "Content-Type": "application/ssml+xml",
            "X-Microsoft-OutputFormat": "audio-24khz-96kbitrate-mono-mp3",
            "User-Agent": "byte-portfolio-tts",
        }
        resp = requests.post(url, headers=headers, data=ssml.encode("utf-8"), timeout=15)
        resp.raise_for_status()
        return {
            "provider": "azure",
            "voice": voice,
            "mimeType": "audio/mpeg",
            "audioBase64": base64.b64encode(resp.content).decode("ascii"),
            "spokenText": processed,
        }

    if provider == "elevenlabs":
        key = os.environ["ELEVENLABS_API_KEY"]
        voice_id = os.getenv("ELEVENLABS_VOICE_ID", "EXAVITQu4vr4xnSDxMaL")
        url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}"
        headers = {"xi-api-key": key, "Content-Type": "application/json", "Accept": "audio/mpeg"}
        payload = {
            "text": processed,
            "model_id": os.getenv("ELEVENLABS_MODEL_ID", "eleven_multilingual_v2"),
            "voice_settings": {"stability": 0.52, "similarity_boost": 0.78, "speed": max(0.7, min(1.2, rate))},
        }
        resp = requests.post(url, headers=headers, json=payload, timeout=18)
        resp.raise_for_status()
        return {
            "provider": "elevenlabs",
            "voice": voice_id,
            "mimeType": "audio/mpeg",
            "audioBase64": base64.b64encode(resp.content).decode("ascii"),
            "spokenText": processed,
        }

    if provider == "google":
        key = os.environ["GOOGLE_TTS_API_KEY"]
        voice = preferred_voice if preferred_voice.startswith("en-IN-") else "en-IN-Neural2-B"
        ssml = build_ssml(text, voice, rate, dictionary, lang="en-IN")
        url = f"https://texttospeech.googleapis.com/v1/text:synthesize?key={key}"
        payload = {
            "input": {"ssml": ssml},
            "voice": {"languageCode": "en-IN", "name": voice},
            "audioConfig": {"audioEncoding": "MP3", "speakingRate": max(0.7, min(1.4, rate))},
        }
        resp = requests.post(url, json=payload, timeout=15)
        resp.raise_for_status()
        data = resp.json()
        return {
            "provider": "google",
            "voice": voice,
            "mimeType": "audio/mpeg",
            "audioBase64": data["audioContent"],
            "spokenText": processed,
        }

    return {
        "provider": "browser-fallback",
        "voice": "",
        "mimeType": "",
        "audioBase64": None,
        "spokenText": processed,
        "note": status["note"],
    }
