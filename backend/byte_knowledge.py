"""
Structured, strictly factual explanation knowledge base for BYTE.
Every single fact comes directly from Shrinivasaprasad Naduvinamani's
resume, portfolio content, and explicit project details. Zero invented claims.
"""
from __future__ import annotations

import re
from typing import Any

DEFAULT_EXPLANATIONS: dict[str, dict[str, str]] = {
    "home": {
        "title": "Home — Introduction",
        "overview": "Welcome! I'm BYTE, your guide to Shrinivasaprasad Naduvinamani's portfolio. He is a Computer Science student, Software Developer Intern at Turya Tech Solutions, and a builder focused on practical web applications with Python, Django, Flask, and React.",
        "detailed": "Feel free to explore at your own pace. From here, you can read about his background in Gadag, Karnataka, his startup internship, five featured software products, his core toolkit, ongoing learning tracks, GitHub repositories, resume, and contact details. Whenever you want a quick explanation, just scroll to a section and click me.",
        "technical": "This portfolio runs on a React, TypeScript, and Tailwind CSS frontend connected to a Python Flask API with SQLite storage. It also features a protected admin dashboard for updating the profile photo, resume PDF, projects, skills, and my own settings."
    },
    "about": {
        "title": "About Me",
        "overview": "Here you'll get to know Shrinivasaprasad beyond the code. He is pursuing his Bachelor of Engineering in Computer Science at Tontadarya College of Engineering in Gadag, under VTU, and loves turning everyday problems into dependable software.",
        "detailed": "He enjoys working across the full stack—from designing backend logic and databases to crafting clean, responsive interfaces. Along with web development, he has a strong curiosity for what happens under the hood, exploring Linux internals, operating systems, networking, cybersecurity, and system design.",
        "technical": "This section highlights his verified milestones: five featured projects, an active startup internship, hands-on product collaboration, and full-stack development experience—all editable directly through the admin dashboard."
    },
    "experience": {
        "title": "Experience — Turya Tech Solutions",
        "overview": "This is where academic learning meets real product work. Shrinivasaprasad currently serves as a Software Developer Intern at Turya Tech Solutions, a startup building practical digital products.",
        "detailed": "As part of a lean two-member development team, he works closely on real applications from implementation through debugging and testing. His main contributions include DataStow, an enterprise data management platform, and Raitha Rakshe, a farmer-focused mobile app available on the Google Play Store.",
        "technical": "Working in a small startup team means taking broad responsibility across feature implementation, troubleshooting issues, and verifying software quality. You can select DataStow or Raitha Rakshe right on the card to jump straight into their project showcases."
    },
    "projects": {
        "title": "Featured Projects",
        "overview": "You're looking at five distinct products spanning retail SaaS, enterprise data management, agricultural technology, and healthcare software.",
        "detailed": "The lineup includes FanciStore for local retailers going online, DataStow for enterprise data management and analytics, Raitha Rakshe for farmers on Google Play, RedFlow for blood bank inventory tracking, and CropConnect, a separate marketplace where farmers and buyers trade through bidding and auctions.",
        "technical": "Scroll to any project card and click me again—I'll switch context to that specific project and walk you through its purpose, workflows, verified tech stack, and Shrinivasaprasad's role."
    },
    "skills": {
        "title": "Technical Skills",
        "overview": "This toolkit brings together the technologies Shrinivasaprasad uses to build and ship applications, centered on Python, Django, Flask, JavaScript, React, PostgreSQL, and MongoDB.",
        "detailed": "To keep things honest and easy to scan, his skills are grouped cleanly into Programming, Backend Development, Frontend Development, Databases, Developer Tools, and AI Tools, without arbitrary percentage bars.",
        "technical": "Notice how the page separates his practical development stack from foundational areas he is actively studying, such as Linux internals, operating systems, networking, cybersecurity, system design, and data structures and algorithms."
    },
    "learning": {
        "title": "Current Learning & Growth",
        "overview": "Good engineers never stop studying. This section shares the core systems and security topics Shrinivasaprasad is actively exploring alongside his regular development work.",
        "detailed": "His study plan is organized into four tracks: Systems with Linux internals and operating systems; Networking with TCP/IP, CCNA concepts, Wireshark, and Nmap; Security with Security+ fundamentals, Burp Suite, OWASP ZAP, and CTF labs; and Development with Python, Django, system design, DSA, and open-source contributions.",
        "technical": "Everything listed here represents active, ongoing learning and hands-on lab practice rather than completed certifications or senior-level claims."
    },
    "philosophy": {
        "title": "Developer Philosophy",
        "overview": "Four words capture his approach to engineering: Dream, Build, Secure, and Impact.",
        "detailed": "His guiding quote is simple: building my future, line by line. It reflects a steady commitment to consistency over motivation, learning something useful every day, and creating software that solves genuine, real-world problems.",
        "technical": "That mindset connects day-to-day execution—code, debug, deploy, repeat—with long-term growth in systems architecture and security-conscious engineering."
    },
    "github": {
        "title": "GitHub Activity",
        "overview": "Want to look directly at the code? This section connects to Shrinivasaprasad's public GitHub profile and highlights his recently updated repositories.",
        "detailed": "Each repository card displays the project name, primary language, last updated date, and a direct link so you can inspect the source code on GitHub.",
        "technical": "The Flask backend fetches public data from the official GitHub REST API through /api/github and caches responses in SQLite for 20 minutes to keep loads fast and stay within rate limits. No commit counts or activity metrics are fabricated."
    },
    "resume": {
        "title": "Resume & Credentials",
        "overview": "Here is the full snapshot. You can preview Shrinivasaprasad's latest resume right on this page, open it in a new tab, or download a PDF copy.",
        "detailed": "It brings together his Computer Science degree at TCE Gadag, his internship at Turya Tech Solutions, all five featured projects, his technical toolkit, and his college-level recognition for CropConnect.",
        "technical": "The PDF streams directly from /api/resume/file with no-store caching, so whenever a newer resume is uploaded in the admin dashboard, both the viewer and the hero download button update immediately."
    },
    "contact": {
        "title": "Contact",
        "overview": "Have an internship opportunity, project idea, or question? You can reach Shrinivasaprasad by email, phone, GitHub, LinkedIn, or the contact form right here.",
        "detailed": "He is based in Gadag, Karnataka, India, and you can email him directly at prasadshrinivas7@gmail.com or send a message using the form beside this panel.",
        "technical": "Submitted messages are validated on the server via POST /api/contact with rate limiting, stored safely in SQLite for review inside the admin dashboard, and optionally forwarded by email when SMTP is configured."
    }
}


DEFAULT_PROJECT_EXPLANATIONS: dict[str, dict[str, str]] = {
    "fancistore": {
        "title": "FanciStore",
        "overview": "FanciStore helps traditional local shops and boutiques move online smoothly. It is a SaaS e-commerce platform that pairs a customer shopping experience with dedicated store management tools.",
        "detailed": "Many offline retailers want an online presence without building expensive custom software. FanciStore solves that with an integrated ecosystem: a customer shopping app called Boutique, an enterprise app for shop owners, and a connected storefront website. Shrinivasaprasad worked on building both the consumer and enterprise experiences across the ecosystem.",
        "technical": "At the product level, FanciStore cleanly separates three surfaces: the Boutique app for product discovery and shopping, the enterprise console for store owners, and the fancistore.in web platform connecting them. Internal backend services and payment details aren't listed here since only verified scope is shared."
    },
    "datastow": {
        "title": "DataStow",
        "overview": "DataStow is an enterprise data management and analytics platform built to help large, data-driven organizations organize, retrieve, and analyze their information efficiently.",
        "detailed": "Co-developed by Shrinivasaprasad inside a two-member team at Turya Tech Solutions, DataStow represents hands-on startup product engineering. He contributed to feature implementation, debugging, and software testing. Notably, DataStow was selected for the final round of the Elevate Karnataka program, with results awaited as of the latest resume.",
        "technical": "His engineering work focused on practical feature delivery, issue diagnosis, and testing across enterprise document and data workflows within a lean startup team, keeping proprietary internals private."
    },
    "raitha-rakshe": {
        "title": "Raitha Rakshe",
        "overview": "Raitha Rakshe is an all-in-one mobile application created to bring practical digital services to farmers. It was co-developed at Turya Tech Solutions and successfully published on the Google Play Store.",
        "detailed": "Bringing multiple farming resources into a single mobile app makes technology easier to use in everyday agricultural work. Shrinivasaprasad collaborated closely in a two-person team across development, feature implementation, and testing through to Play Store release. Keep in mind this is a separate product from CropConnect.",
        "technical": "The project spanned collaborative mobile application development, debugging, and release testing inside Turya Tech Solutions, culminating in a live Google Play Store listing."
    },
    "redflow": {
        "title": "RedFlow",
        "overview": "RedFlow—whose tagline is Connecting Blood, Saving Lives—is a web platform focused on blood bank inventory management, stock synchronization, and nearby availability tracking.",
        "detailed": "Rather than acting as a direct donor-matching site, RedFlow tracks actual blood bank stock levels and helps visitors locate nearby banks within a 50-kilometer radius. Inventory is clearly categorized as Available with 10 or more units, Limited with 1 to 9 units, or Out of Stock at 0 units. Shrinivasaprasad built the full-stack application end to end.",
        "technical": "RedFlow runs on Python, Django, PostgreSQL, HTML, CSS, and JavaScript. Relational inventory records synchronize with stock updates, apply clear availability thresholds, and power location-based discovery across a 50-kilometer geographical radius."
    },
    "cropconnect": {
        "title": "CropConnect",
        "overview": "CropConnect is a digital agricultural marketplace that connects farmers directly with buyers through product listings, bidding, and online auctions.",
        "detailed": "It provides dedicated workflows for both farmers and buyers, making it simpler to list produce and run transparent price bidding. Shrinivasaprasad developed CropConnect as an independent academic project—distinct from Raitha Rakshe—and earned a college-level certification for his work.",
        "technical": "Built with Python, Flask, MongoDB, HTML, CSS, and JavaScript, CropConnect uses document-based storage in MongoDB to manage role-specific farmer and buyer workflows, produce listings, bids, and auction states."
    }
}

def answer_byte_question(
    question: str,
    active_section: str = "home",
    active_project: str | None = None,
    custom_explanations: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """
    Deterministic, strictly grounded Q&A engine backed ONLY by verified portfolio data.
    Never mixes information between projects and clearly says when something is outside available info.
    """
    q = (question or "").strip()
    if not q:
        return {
            "answer": "Ask me anything about Shrinivasaprasad's experience, skills, or any of his five projects!",
            "topic": active_project or active_section,
            "animation": "thinking",
            "matched": False,
        }

    ql = q.lower()
    sec_map = (custom_explanations or {}).get("sections") or {}
    proj_map = (custom_explanations or {}).get("projects") or {}

    def get_proj(slug: str) -> dict[str, str]:
        base = DEFAULT_PROJECT_EXPLANATIONS[slug]
        custom = proj_map.get(slug) or {}
        return {
            "title": base["title"],
            "overview": custom.get("overview") or base["overview"],
            "detailed": custom.get("detailed") or base["detailed"],
            "technical": custom.get("technical") or base["technical"],
        }

    def get_sec(sec: str) -> dict[str, str]:
        base = DEFAULT_EXPLANATIONS[sec]
        custom = sec_map.get(sec) or {}
        return {
            "title": base["title"],
            "overview": custom.get("overview") or base["overview"],
            "detailed": custom.get("detailed") or base["detailed"],
            "technical": custom.get("technical") or base["technical"],
        }

    # 1. Explicit project match (strictly isolated so projects never mix)
    explicit_project: str | None = None
    if re.search(r"\bfancistore\b|\bboutique\b|\bfanci\s*store\b", ql):
        explicit_project = "fancistore"
    elif re.search(r"\bdatastow\b|\bdata\s*stow\b|\belevate\s*karnataka\b", ql):
        explicit_project = "datastow"
    elif re.search(r"\braitha\s*rakshe\b|\bplay\s*store\b", ql):
        explicit_project = "raitha-rakshe"
    elif re.search(r"\bredflow\b|\bblood\s*bank\b|\bblood\s*stock\b|\b50\s*km\b", ql):
        explicit_project = "redflow"
    elif re.search(r"\bcropconnect\b|\bcrop\s*connect\b|\bauction\b|\bbidding\b", ql):
        explicit_project = "cropconnect"

    target_project = explicit_project or (
        active_project if active_project in DEFAULT_PROJECT_EXPLANATIONS and re.search(
            r"\b(this project|it|tech|stack|contribut|how does|purpose|database|work|feature|made|built)\b", ql
        ) else None
    )

    if target_project:
        p = get_proj(target_project)
        # Specific intent routing within that single project
        if re.search(r"\b(technolog(?:y|ies)|tech|stack|framework|database|language|built with|tools|backend|frontend)\b", ql):
            return {
                "answer": p["technical"],
                "topic": target_project,
                "animation": "coding" if target_project in ("datastow", "redflow", "cropconnect") else "pointing",
                "matched": True,
            }
        if re.search(r"\b(contribut|role|did he do|your contribution|his contribution|involvement|worked on)\b", ql):
            return {
                "answer": p["detailed"],
                "topic": target_project,
                "animation": "talking",
                "matched": True,
            }
        if re.search(r"\b(availability|unit|radius|50|stock|donor|how does|manage|workflow|problem|feature)\b", ql):
            return {
                "answer": f"{p['detailed']}\n\n{p['technical']}" if target_project == "redflow" else p["detailed"],
                "topic": target_project,
                "animation": "thoughtful" if target_project == "redflow" else "pointing",
                "matched": True,
            }
        return {
            "answer": f"{p['overview']}\n\n{p['detailed']}",
            "topic": target_project,
            "animation": "pointing",
            "matched": True,
        }

    # 2. Portfolio section intents
    if re.search(r"\b(experience|intern|internship|turya|company|job|work history)\b", ql):
        s = get_sec("experience")
        return {"answer": f"{s['overview']}\n\n{s['detailed']}", "topic": "experience", "animation": "coding", "matched": True}

    if re.search(r"\b(skill|language|python|django|flask|react|postgres|mongodb|sql|tool|stack)\b", ql):
        s = get_sec("skills")
        return {"answer": f"{s['overview']}\n\n{s['detailed']}", "topic": "skills", "animation": "coding", "matched": True}

    if re.search(r"\b(learn|study|linux|network|ccna|cyber|security|wireshark|nmap|burp|ctf|os|system design|dsa)\b", ql):
        s = get_sec("learning")
        return {"answer": f"{s['overview']}\n\n{s['detailed']}", "topic": "learning", "animation": "reading", "matched": True}

    if re.search(r"\b(about|who is|education|college|university|vtu|degree|gadag|student|tce|background)\b", ql):
        s = get_sec("about")
        return {"answer": f"{s['overview']}\n\n{s['detailed']}", "topic": "about", "animation": "talking", "matched": True}

    if re.search(r"\b(resume|cv|pdf|download)\b", ql):
        s = get_sec("resume")
        return {"answer": f"{s['overview']}\n\n{s['detailed']}", "topic": "resume", "animation": "pointing", "matched": True}

    if re.search(r"\b(contact|email|phone|mobile|reach|linkedin|hire|message)\b", ql):
        s = get_sec("contact")
        return {"answer": f"{s['overview']}\n\n{s['detailed']}", "topic": "contact", "animation": "waving", "matched": True}

    if re.search(r"\b(github|repo|repository|open source|code)\b", ql):
        s = get_sec("github")
        return {"answer": f"{s['overview']}\n\n{s['detailed']}", "topic": "github", "animation": "pointing", "matched": True}

    if re.search(r"\b(philosophy|motto|quote|dream|mindset)\b", ql):
        s = get_sec("philosophy")
        return {"answer": f"{s['overview']}\n\n{s['detailed']}", "topic": "philosophy", "animation": "celebrating", "matched": True}

    if re.search(r"\b(project|portfolio|what has he built|all projects)\b", ql):
        s = get_sec("projects")
        return {"answer": f"{s['overview']}\n\n{s['detailed']}", "topic": "projects", "animation": "pointing", "matched": True}

    if re.search(r"\b(hi|hello|hey|who are you|byte)\b", ql):
        return {
            "answer": (
                "Hey there! I'm BYTE, Shrinivasaprasad's portfolio companion. "
                "Ask me about his internship at Turya Tech Solutions, his skills, learning tracks, "
                "or any of his five projects: FanciStore, DataStow, Raitha Rakshe, RedFlow, or CropConnect!"
            ),
            "topic": active_project or active_section,
            "animation": "waving",
            "matched": True,
        }

    # Honest out-of-scope response (never invent facts!)
    return {
        "answer": (
            "I only answer using verified information from Shrinivasaprasad's portfolio and resume, "
            "and I don't have details on that specific question. "
            "Try asking about FanciStore, DataStow, Raitha Rakshe, RedFlow, CropConnect, "
            "his Turya Tech Solutions internship, skills, learning interests, resume, or contact details!"
        ),
        "topic": active_project or active_section,
        "animation": "thinking",
        "matched": False,
    }
