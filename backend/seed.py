import json
import os
import shutil
import sys
import uuid
from getpass import getpass
from pathlib import Path

from werkzeug.security import generate_password_hash

from config import Config
from db import get_connection, init_db, utc_now_iso


def seed_database(create_admin_interactive: bool = False) -> None:
    init_db(Config.SQLITE_PATH)

    for sub in ("profile", "resumes", "projects"):
        (Config.MEDIA_ROOT / sub).mkdir(parents=True, exist_ok=True)

    conn = get_connection(Config.SQLITE_PATH)
    now = utc_now_iso()

    try:
        # 1. Profile & initial uploaded photograph
        existing_profile = conn.execute("SELECT id, profile_photo_filename FROM profile WHERE id = 1").fetchone()
        if not existing_profile:
            photo_stored = None
            photo_original = None
            src_photo = Config.INITIAL_ASSETS_DIR / "Shrini's Pic.jpeg"
            if src_photo.exists():
                photo_stored = f"initial-{uuid.uuid4().hex[:8]}.jpg"
                shutil.copy2(src_photo, Config.MEDIA_ROOT / "profile" / photo_stored)
                photo_original = src_photo.name

            conn.execute(
                """
                INSERT INTO profile (
                    id, full_name, short_name, monogram, identities_json, primary_title,
                    location, email, phone, github_url, linkedin_url,
                    hero_eyebrow, hero_heading_lines_json, hero_highlight_words_json, hero_intro,
                    about_heading, about_paragraphs_json, about_interests_json, about_stats_json,
                    philosophy_heading, philosophy_principles_json, philosophy_quote,
                    footer_tagline, footer_signature, seo_title, seo_description,
                    profile_photo_filename, profile_photo_original, profile_photo_updated_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    1,
                    "Shrinivasaprasad Naduvinamani",
                    "Shrinivasaprasad N.",
                    "SN.",
                    json.dumps([
                        "Software Developer",
                        "Full-Stack Developer",
                        "Python Developer",
                        "Product Developer",
                        "Computer Science & Engineering Student",
                    ]),
                    "Software Developer & Product Builder",
                    "Gadag, Karnataka, India",
                    "prasadshrinivas7@gmail.com",
                    "+91 8431142622",
                    "https://github.com/Shrinivasaprasad-N",
                    "https://www.linkedin.com/in/shrinivasaprasad-naduvinamani-365212299",
                    "SOFTWARE DEVELOPER | PRODUCT BUILDER",
                    json.dumps([
                        "Building Products.",
                        "Solving Problems.",
                        "Engineering the Future.",
                    ]),
                    json.dumps(["Products.", "Future."]),
                    "Hi, I'm Shrinivasaprasad — a Computer Science Engineering student and software developer passionate about building real-world applications, developing products, and understanding the technology behind modern systems.",
                    "More Than Just Writing Code.",
                    json.dumps([
                        "I am a Computer Science Engineering student with practical experience in software development, product development, and application testing. I enjoy building complete applications, from backend architecture and database design to frontend implementation.",
                        "I have worked on multiple real-world products and academic projects, including e-commerce platforms, enterprise data management solutions, agricultural applications, and healthcare-related software.",
                        "My primary development ecosystem revolves around Python, Django, Flask, JavaScript, React, and databases. Beyond application development, I enjoy understanding how systems work internally — exploring Linux internals, networking, cybersecurity, and system architecture.",
                    ]),
                    json.dumps([
                        "Software Engineering",
                        "Backend Development",
                        "Full-Stack Development",
                        "Linux Internals",
                        "Operating Systems",
                        "Computer Networking",
                        "Cybersecurity",
                        "System Design",
                        "Database Management",
                        "Open-Source Technologies",
                    ]),
                    json.dumps([
                        {"value": "5", "label": "Featured Projects", "detail": "SaaS, enterprise, agri-tech & healthcare"},
                        {"value": "1", "label": "Startup Internship", "detail": "Turya Tech Solutions (2026 – Present)"},
                        {"value": "2+", "label": "Product Teams", "detail": "Co-developed DataStow & Raitha Rakshe"},
                        {"value": "Full-Stack", "label": "Development Focus", "detail": "Python, Django, Flask, React & DBs"},
                    ]),
                    "Dream. Build. Secure. Impact.",
                    json.dumps([
                        {"title": "Code. Debug. Deploy. Repeat.", "note": "Practical engineering through continuous iteration."},
                        {"title": "Be better than yesterday.", "note": "Steady daily progress compounds into strong fundamentals."},
                        {"title": "Learn something new every day.", "note": "From backend systems to networking and security internals."},
                        {"title": "Solve problems and build skills.", "note": "Learning sticks best when applied to real software."},
                        {"title": "Consistency over motivation.", "note": "Showing up steadily matters more than short bursts."},
                        {"title": "Build things that create real-world impact.", "note": "Software is meaningful when people can rely on it."},
                    ]),
                    "Building my future, line by line.",
                    "Building products, learning systems, and solving real-world problems.",
                    "Designed & Built with curiosity.",
                    "Shrinivasaprasad Naduvinamani | Software Developer & Product Builder",
                    "Personal portfolio of Shrinivasaprasad Naduvinamani, a software developer and product builder specializing in Python, Django, Flask, React, and real-world software solutions.",
                    photo_stored,
                    photo_original,
                    now if photo_stored else None,
                    now,
                ),
            )

        # 2. Initial uploaded resume PDF
        existing_resume = conn.execute("SELECT id FROM resumes LIMIT 1").fetchone()
        if not existing_resume:
            src_resume = Config.INITIAL_ASSETS_DIR / "SHRINI_s_Resume (4).pdf"
            if src_resume.exists():
                resume_stored = f"initial-{uuid.uuid4().hex[:8]}.pdf"
                dest = Config.MEDIA_ROOT / "resumes" / resume_stored
                shutil.copy2(src_resume, dest)
                conn.execute(
                    """
                    INSERT INTO resumes (filename, original_name, file_size, mime_type, is_active, uploaded_at)
                    VALUES (?, ?, ?, ?, 1, ?)
                    """,
                    (resume_stored, src_resume.name, dest.stat().st_size, "application/pdf", now),
                )

        # 3. Experiences
        if conn.execute("SELECT COUNT(*) FROM experiences").fetchone()[0] == 0:
            conn.execute(
                """
                INSERT INTO experiences (
                    company, role, duration, location, company_summary,
                    responsibilities_json, linked_project_slugs_json, display_order, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    "Turya Tech Solutions",
                    "Software Developer Intern",
                    "2026 – Present",
                    "Startup Product Team",
                    "Turya Tech Solutions is a technology startup focused on developing software products and digital solutions. Working as part of a two-member development team, I contribute directly to product development and implementation.",
                    json.dumps([
                        "Co-developed software products in a startup environment as part of a two-member development team.",
                        "Contributed to DataStow, an enterprise-oriented data management and analytics platform.",
                        "Co-developed Raitha Rakshe, an all-in-one digital application for farmers, published on Google Play Store.",
                        "Worked on application development and feature implementation.",
                        "Participated in debugging and software testing.",
                        "Contributed to building practical software solutions.",
                    ]),
                    json.dumps(["datastow", "raitha-rakshe"]),
                    1,
                    now,
                    now,
                ),
            )

        # 4. Education
        if conn.execute("SELECT COUNT(*) FROM education").fetchone()[0] == 0:
            conn.execute(
                """
                INSERT INTO education (degree, institution, university, duration, details, display_order)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (
                    "Bachelor of Engineering (B.E.) — Computer Science and Engineering",
                    "Tontadarya College of Engineering, Gadag",
                    "Visvesvaraya Technological University (VTU)",
                    "2023 – 2027 (Pursuing)",
                    "Focusing on core computer science foundations, software engineering, full-stack web development, databases, operating systems, and computer networking.",
                    1,
                ),
            )

        # 5. Certifications
        if conn.execute("SELECT COUNT(*) FROM certifications").fetchone()[0] == 0:
            conn.execute(
                """
                INSERT INTO certifications (title, issuer, year, details, display_order)
                VALUES (?, ?, ?, ?, ?)
                """,
                (
                    "College-level Certification for CropConnect Project",
                    "Tontadarya College of Engineering, Gadag",
                    "",
                    "Recognized for designing and developing the CropConnect farmer-buyer agricultural bidding platform.",
                    1,
                ),
            )

        # 6. Featured Projects (strictly factual, no invented metrics)
        if conn.execute("SELECT COUNT(*) FROM projects").fetchone()[0] == 0:
            projects = [
                (
                    "fancistore",
                    "FanciStore",
                    "SaaS E-Commerce Platform",
                    "SaaS | E-Commerce | Full-Stack Development",
                    "Digitizing local retailers, shops, and boutiques with an integrated commerce ecosystem.",
                    "FanciStore is a SaaS-based e-commerce platform that helps traditional offline retailers, local shops, and boutiques establish an online presence, sell products to customers, and manage their businesses through an integrated ecosystem of a consumer shopping app, enterprise store-management app, and website.",
                    json.dumps(["SaaS Architecture", "Consumer App (Boutique)", "Enterprise App", "Web Platform", "E-Commerce"]),
                    json.dumps([
                        "E-commerce solution helping traditional offline retailers digitize their businesses",
                        "Separate consumer and enterprise experiences for online shopping and store management",
                        "Consumer shopping application named Boutique",
                        "Enterprise application built for shop owners",
                        "Online product discovery, catalog browsing, and shopping experience",
                        "Digital store management inside an integrated website and app ecosystem",
                    ]),
                    json.dumps([
                        "Developed an e-commerce solution tailored to local retailers and boutiques.",
                        "Implemented separate consumer and enterprise workflows for shopping and store operations.",
                        "Built an integrated product ecosystem connecting the Boutique app, enterprise app, and website.",
                    ]),
                    json.dumps([
                        "3-part ecosystem: Boutique App · Enterprise App · Web Storefront",
                        "Live domain: fancistore.in",
                    ]),
                    "https://fancistore.in",
                    "Visit Live Website",
                    "",
                    "",
                    "fancistore",
                    1,
                    1,
                    "SaaS Product",
                ),
                (
                    "datastow",
                    "DataStow",
                    "Enterprise Data Management & Analytics",
                    "Enterprise Software | Data Management | Analytics",
                    "Helping data-driven organizations manage, organize, retrieve, and analyze enterprise data.",
                    "DataStow is an enterprise-oriented data management and analytics platform designed for large MNCs and data-driven organizations. It focuses on helping teams manage, organize, retrieve, and analyze their data reliably at scale.",
                    json.dumps(["Enterprise Data Platform", "Data Management", "Analytics", "Software Testing", "Product Development"]),
                    json.dumps([
                        "Enterprise-oriented data and document management architecture",
                        "Structured organization, retrieval, and analysis of organizational data",
                        "Practical workflows built for large MNCs and data-driven teams",
                        "Iterative feature development backed by debugging and software testing",
                    ]),
                    json.dumps([
                        "Co-developed the platform as part of the Turya Tech Solutions startup team.",
                        "Contributed to product development and feature implementation.",
                        "Participated in debugging, software testing, and practical data management solutions.",
                    ]),
                    json.dumps([
                        "Selected for the final round of the Elevate Karnataka program (results awaited as of latest resume)",
                        "Built at Turya Tech Solutions",
                    ]),
                    "https://getdatastow.com",
                    "Visit DataStow",
                    "",
                    "",
                    "datastow",
                    1,
                    2,
                    "Elevate Karnataka Finalist",
                ),
                (
                    "raitha-rakshe",
                    "Raitha Rakshe",
                    "All-in-One Farmer Application",
                    "Agriculture Technology | Mobile Application",
                    "A unified digital platform bringing essential services and solutions to farmers.",
                    "Raitha Rakshe is an all-in-one digital platform developed to provide multiple services and practical solutions for farmers. Co-developed at Turya Tech Solutions and successfully published on the Google Play Store.",
                    json.dumps(["Mobile Application", "AgriTech", "Product Development", "Testing", "Google Play Store"]),
                    json.dumps([
                        "Unified digital application designed around farmer workflows",
                        "Multiple practical agricultural services in a single mobile experience",
                        "Built and tested collaboratively in a lean startup team",
                        "Successfully published on Google Play Store",
                    ]),
                    json.dumps([
                        "Co-developed the application as part of the Turya Tech Solutions two-member dev team.",
                        "Participated in application development and feature implementation.",
                        "Contributed to testing and delivering a practical solution for the agricultural community.",
                    ]),
                    json.dumps([
                        "Successfully published on Google Play Store",
                        "Built at Turya Tech Solutions",
                    ]),
                    "",
                    "",
                    "",
                    "",
                    "raitha-rakshe",
                    1,
                    3,
                    "Published on Play Store",
                ),
                (
                    "redflow",
                    "RedFlow",
                    "Blood Bank Management System",
                    "Healthcare Technology | Blood Bank Management",
                    "Connecting Blood. Saving Lives.",
                    "RedFlow is a web-based blood bank management platform designed to manage blood inventory and provide accurate blood stock availability information. Rather than direct donor matching, it focuses on blood bank inventory synchronization, clear availability status tracking, and nearby blood bank discovery within a 50 km radius.",
                    json.dumps(["Python", "Django", "PostgreSQL", "HTML", "CSS", "JavaScript"]),
                    json.dumps([
                        "Blood bank inventory management and stock synchronization",
                        "Availability classification: Available (10+ units), Limited (1–9 units), Out of Stock (0 units)",
                        "Nearby blood bank discovery using a 50 km geographical radius",
                        "Structured blood stock status tracking and inventory updates",
                    ]),
                    json.dumps([
                        "Designed and developed the full-stack application with Python, Django, and PostgreSQL.",
                        "Implemented inventory tracking, stock synchronization, and availability status logic.",
                        "Built location-based nearby blood bank discovery with a 50 km radius.",
                    ]),
                    json.dumps([
                        "Available: 10+ units · Limited: 1–9 units · Out of Stock: 0 units",
                        "50 km geographical discovery radius",
                    ]),
                    "",
                    "",
                    "",
                    "",
                    "redflow",
                    1,
                    4,
                    "Full-Stack Project",
                ),
                (
                    "cropconnect",
                    "CropConnect",
                    "Farmer-Buyer Bidding Platform",
                    "AgriTech | Marketplace | Bidding Platform",
                    "Connecting farmers directly with buyers through a transparent agricultural marketplace.",
                    "CropConnect is a web platform connecting farmers directly with buyers through a digital agricultural marketplace featuring structured farmer and buyer workflows, agricultural product listings, bidding, and auction functionality. (Distinct from Raitha Rakshe.)",
                    json.dumps(["Python", "Flask", "MongoDB", "HTML", "CSS", "JavaScript"]),
                    json.dumps([
                        "Separate farmer and buyer workflows for direct marketplace interaction",
                        "Agricultural product listing management",
                        "Product bidding and auction functionality",
                        "Document-oriented backend backed by MongoDB and Flask",
                    ]),
                    json.dumps([
                        "Built using Python, Flask, MongoDB, HTML, CSS, and JavaScript.",
                        "Implemented farmer and buyer workflows, bidding, and auction logic.",
                        "Earned a college-level certification for the CropConnect project.",
                    ]),
                    json.dumps([
                        "College-level Certification for CropConnect Project",
                        "Separate marketplace project distinct from Raitha Rakshe",
                    ]),
                    "",
                    "",
                    "",
                    "",
                    "cropconnect",
                    1,
                    5,
                    "Certified Project",
                ),
            ]
            conn.executemany(
                """
                INSERT INTO projects (
                    slug, title, subtitle, category, tagline, description,
                    tech_stack_json, features_json, contributions_json, highlights_json,
                    live_url, live_label, github_url, play_store_url,
                    visual_theme, is_featured, display_order, status_badge, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                [(*p, now, now) for p in projects],
            )

        # 7. Skills (honest, zero fake percentages)
        if conn.execute("SELECT COUNT(*) FROM skills").fetchone()[0] == 0:
            skills = [
                # Programming
                ("Python", "Programming", "practical", "Primary language", "code", 1),
                ("JavaScript", "Programming", "practical", "Web applications", "js", 2),
                ("HTML", "Programming", "practical", "Semantic markup", "html", 3),
                ("CSS", "Programming", "practical", "Responsive layouts", "css", 4),
                ("SQL", "Programming", "practical", "Relational queries", "db", 5),
                ("C++", "Programming", "foundational", "Foundational knowledge", "cpp", 6),
                # Backend Development
                ("Django", "Backend Development", "practical", "Full-stack web apps", "server", 1),
                ("Flask", "Backend Development", "practical", "APIs & web platforms", "flask", 2),
                ("REST API Development", "Backend Development", "practical", "JSON endpoints & CRUD", "api", 3),
                ("Backend Application Development", "Backend Development", "practical", "Architecture & testing", "layers", 4),
                # Frontend Development
                ("React", "Frontend Development", "practical", "Component UIs", "react", 1),
                ("HTML5", "Frontend Development", "practical", "Accessible structure", "html", 2),
                ("CSS3", "Frontend Development", "practical", "Modern styling", "css", 3),
                ("JavaScript (ES6+)", "Frontend Development", "practical", "Interactive logic", "js", 4),
                ("Responsive Web Design", "Frontend Development", "practical", "Mobile-first UX", "smartphone", 5),
                # Databases
                ("PostgreSQL", "Databases", "practical", "Relational database", "db", 1),
                ("MongoDB", "Databases", "practical", "NoSQL document store", "mongo", 2),
                ("SQL", "Databases", "practical", "Schema & querying", "table", 3),
                # Developer Tools
                ("Git", "Developer Tools", "practical", "Version control", "git", 1),
                ("GitHub", "Developer Tools", "practical", "Collaboration & repos", "github", 2),
                ("Linux", "Developer Tools", "practical", "CLI & dev environment", "terminal", 3),
                ("Visual Studio Code", "Developer Tools", "practical", "Primary editor", "vscode", 4),
                # Additional Technical Interests
                ("Linux Internals", "Additional Technical Interests", "interest", "Exploring", "cpu", 1),
                ("Operating Systems", "Additional Technical Interests", "interest", "Exploring", "cpu", 2),
                ("Computer Networking", "Additional Technical Interests", "interest", "Exploring", "network", 3),
                ("Cybersecurity", "Additional Technical Interests", "interest", "Exploring", "shield", 4),
                ("System Design", "Additional Technical Interests", "interest", "Exploring", "gitbranch", 5),
                ("Data Structures & Algorithms", "Additional Technical Interests", "interest", "Practicing", "braces", 6),
                ("API Development", "Additional Technical Interests", "interest", "Building", "api", 7),
                ("Software Testing", "Additional Technical Interests", "interest", "Practical", "check", 8),
                ("Open-Source Technologies", "Additional Technical Interests", "interest", "Exploring", "globe", 9),
                # AI Tools
                ("ChatGPT", "AI Tools", "tool", "Workflow & research", "sparkles", 1),
                ("Perplexity", "AI Tools", "tool", "Technical research", "search", 2),
                ("Gemini", "AI Tools", "tool", "Engineering assistance", "sparkles", 3),
            ]
            conn.executemany(
                """
                INSERT INTO skills (name, category, skill_type, note, icon_key, display_order)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                skills,
            )

        # 8. Learning & Growth
        if conn.execute("SELECT COUNT(*) FROM learning_topics").fetchone()[0] == 0:
            topics = [
                ("Linux Internals", "SYSTEMS", "Understanding processes, memory, filesystems, permissions, and how Linux operates under the hood.", "Ongoing Study", 1),
                ("Operating Systems", "SYSTEMS", "Scheduling, concurrency, deadlocks, virtual memory, and core OS concepts.", "Ongoing Study", 2),
                ("System Internals", "SYSTEMS", "Tracing how applications interact with the kernel, syscalls, and hardware resources.", "Exploring", 3),
                ("TCP/IP & Networking Fundamentals", "NETWORKING", "Packet flow, DNS, HTTP/HTTPS, routing, subnetting, and transport protocols.", "Ongoing Study", 1),
                ("CCNA-level Networking Concepts", "NETWORKING", "Structured study of switching, routing, VLANs, and network diagnostics.", "Study Track", 2),
                ("Wireshark", "NETWORKING", "Inspecting real packet captures to understand protocols and debug traffic.", "Hands-on Labs", 3),
                ("Nmap", "NETWORKING", "Network discovery and service enumeration fundamentals in authorized labs.", "Hands-on Labs", 4),
                ("Security+ Concepts", "SECURITY", "Core cybersecurity principles covering threats, cryptography, access control, and defense.", "Study Track", 1),
                ("Web & API Security", "SECURITY", "Authentication flows, OWASP risks, input validation, and building safer backends.", "Ongoing Study", 2),
                ("Burp Suite & OWASP ZAP", "SECURITY", "Learning web proxy testing and vulnerability inspection in controlled lab setups.", "Hands-on Labs", 3),
                ("CTF Challenges & Technical Labs", "SECURITY", "Solving practical Capture The Flag exercises to sharpen problem-solving instincts.", "Practice", 4),
                ("Python & Django", "DEVELOPMENT", "Deepening backend architecture, REST APIs, database modeling, and testing patterns.", "Active Building", 1),
                ("Data Structures & Algorithms", "DEVELOPMENT", "Strengthening algorithmic thinking and complexity analysis consistently.", "Daily Practice", 2),
                ("System Design", "DEVELOPMENT", "Learning scalability, caching, queues, reliability, and maintainable service design.", "Ongoing Study", 3),
                ("Open-Source Contributions", "DEVELOPMENT", "Reading real codebases and aiming to contribute meaningful improvements over time.", "Goal", 4),
            ]
            conn.executemany(
                """
                INSERT INTO learning_topics (title, category, description, focus_level, display_order)
                VALUES (?, ?, ?, ?, ?)
                """,
                topics,
            )

        # 9. Admin account from environment variables or optional interactive prompt
        admin_count = conn.execute("SELECT COUNT(*) FROM admin_users").fetchone()[0]
        env_username = os.getenv("ADMIN_USERNAME", "admin").strip()
        env_email = os.getenv("ADMIN_EMAIL", "prasadshrinivas7@gmail.com").strip()
        env_password = os.getenv("ADMIN_PASSWORD", "")

        if admin_count == 0 and env_password:
            conn.execute(
                """
                INSERT INTO admin_users (username, email, password_hash, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?)
                """,
                (env_username, env_email, generate_password_hash(env_password), now, now),
            )
            print(f"[seed] Created admin user '{env_username}' ({env_email}) from environment.")
        elif create_admin_interactive:
            username = input(f"Admin username [{env_username}]: ").strip() or env_username
            email = input(f"Admin email [{env_email}]: ").strip() or env_email
            password = getpass("Admin password (min 8 chars): ")
            if len(password) < 8:
                print("Error: password must be at least 8 characters.", file=sys.stderr)
                sys.exit(1)
            existing = conn.execute(
                "SELECT id FROM admin_users WHERE username = ? OR email = ?", (username, email)
            ).fetchone()
            if existing:
                conn.execute(
                    "UPDATE admin_users SET username = ?, email = ?, password_hash = ?, updated_at = ? WHERE id = ?",
                    (username, email, generate_password_hash(password), now, existing["id"]),
                )
                print(f"[seed] Updated existing admin user '{username}'.")
            else:
                conn.execute(
                    "INSERT INTO admin_users (username, email, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?, ?)",
                    (username, email, generate_password_hash(password), now, now),
                )
                print(f"[seed] Created admin user '{username}'.")
        elif admin_count == 0:
            print("[seed] No admin user created yet. Set ADMIN_PASSWORD in backend/.env or run `python seed.py --create-admin`.")

        conn.commit()
        print("[seed] Portfolio database initialized successfully.")
    finally:
        conn.close()


if __name__ == "__main__":
    seed_database(create_admin_interactive="--create-admin" in sys.argv)
