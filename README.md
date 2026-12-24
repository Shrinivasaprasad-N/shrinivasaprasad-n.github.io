# Shrinivasaprasad Naduvinamani — Personal Developer Portfolio

A full-stack, responsive personal developer portfolio built with **React + TypeScript + Tailwind CSS + Framer Motion** on the frontend and **Python + Flask + SQLite** (PostgreSQL-ready configuration) on the backend, complete with a **private authenticated Admin Dashboard (`/admin`)** for managing content, replacing the profile photograph, and updating the resume PDF without touching source code.

## Color System

Strictly unified across the entire site:

| Role | Color | Hex |
| --- | --- | --- |
| Primary Navy | Deep editorial dark | `#1B274A` |
| Secondary Sandal | Warm editorial light | `#E7D7BA` |
| Accent Orange | CTAs, highlights, indicators | `#F38C2B` |

---

## Project Structure

```text
Shrinivasaprasad's Portfolio/
├── backend/
│   ├── app.py                # Flask app factory, public & admin REST APIs, SPA serving
│   ├── config.py             # Environment-based configuration
│   ├── db.py                 # Database schema & connection helpers
│   ├── security.py           # Auth decorator, CSRF check, rate limiting, file validation
│   ├── seed.py               # Idempotent seed script (photo, resume, content, admin CLI)
│   ├── test_api.py           # Pytest suite verifying API, auth, uploads & contact inbox
│   ├── requirements.txt      # Python dependencies
│   ├── .env.example          # Environment variable template
│   ├── initial_assets/       # Original uploaded photo & resume PDF used for seeding
│   ├── media/                # Persistent uploaded assets (profile/, resumes/, projects/)
│   └── data/                 # SQLite database (portfolio.db)
├── frontend/
│   ├── public/               # favicon.svg, robots.txt, sitemap.xml
│   ├── index.html            # SEO metadata, Open Graph, Google Fonts
│   ├── tailwind.config.js    # Custom Navy / Sandal / Orange theme tokens
│   └── src/
│       ├── components/       # Public sections + bespoke project visual previews
│       ├── components/admin/ # Modular admin management tabs
│       ├── lib/api.ts        # Typed API client with credentials & CSRF header
│       ├── pages/            # PortfolioPage, AdminLoginPage, AdminDashboardPage
│       └── types.ts          # Shared TypeScript interfaces
├── start-dev.ps1             # Convenience PowerShell launcher for dev servers
└── README.md
```

---

## Quick Start (Local Development)

### 1. Backend Setup

```bash
cd backend
python -m pip install -r requirements.txt
cp .env.example .env
```

Edit `backend/.env` and set a strong `SECRET_KEY`. Optionally set `ADMIN_PASSWORD` or create your admin account interactively (recommended):

```bash
python seed.py --create-admin
```

This will:
- Initialize `backend/data/portfolio.db`
- Copy your real initial profile photo (`Shrini's Pic.jpeg`) and resume (`SHRINI_s_Resume (4).pdf`) into `backend/media/`
- Seed all factual portfolio content (Experience, Education, 5 Featured Projects, Skills, Learning Tracks, Philosophy)
- Prompt for your private admin username, email, and password (stored securely hashed with Werkzeug; never exposed to the frontend)

Start the Flask API:

```bash
python app.py
# Runs on http://127.0.0.1:5000
```

### 2. Frontend Setup

```bash
cd frontend
npm install
npm run dev
# Runs on http://localhost:5173 (proxies /api/* to Flask on port 5000)
```

Or on Windows PowerShell, after initial setup:

```powershell
.\start-dev.ps1
```

### 3. Single-Origin Production Build (Flask serves React SPA)

```bash
cd frontend
npm run build
cd ../backend
python app.py
# Serves both the built React app and REST API on http://127.0.0.1:5000
```

---

## Environment Variables (`backend/.env`)

| Variable | Description | Default |
| --- | --- | --- |
| `FLASK_ENV` | `development` or `production` | `development` |
| `SECRET_KEY` | Strong random secret used to sign session cookies | Generated dev key |
| `ALLOWED_ORIGINS` | Comma-separated CORS origins | `localhost:5173,localhost:5000` |
| `SESSION_COOKIE_SECURE` | Set `true` behind HTTPS in production | `false` |
| `SESSION_LIFETIME_HOURS` | Admin session expiration | `12` |
| `SQLITE_PATH` | Path to SQLite database file | `./data/portfolio.db` |
| `MEDIA_ROOT` | Persistent upload storage directory | `./media` |
| `MAX_IMAGE_SIZE_MB` | Max profile/screenshot image upload size | `5` |
| `MAX_RESUME_SIZE_MB` | Max resume PDF upload size | `10` |
| `ADMIN_USERNAME` | Default username when seeding admin | `admin` |
| `ADMIN_EMAIL` | Default admin email | `prasadshrinivas7@gmail.com` |
| `ADMIN_PASSWORD` | Optional non-interactive admin creation password | *(empty)* |
| `GITHUB_USERNAME` | GitHub profile displayed in activity section | `Shrinivasaprasad-N` |
| `GITHUB_TOKEN` | Optional GitHub PAT for higher API rate limits | *(empty)* |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_USE_TLS`, `CONTACT_NOTIFICATION_TO` | Optional email forwarding for contact form submissions (messages are always saved in the DB) | *(empty)* |

---

## Admin Dashboard (`/admin`)

Navigate to `/admin` (or click the discreet lock icon in the footer) and sign in with the account created via `python seed.py --create-admin`.

Capabilities:
- **Profile & Photo**: Edit personal info, contact links, hero intro, editable statistics cards; upload, preview, replace, or remove your profile photograph (`JPEG/JPG/PNG/WebP`, validated server-side with Pillow).
- **Resume PDF**: Upload/replace your resume PDF (validated for `.pdf` extension, `%PDF-` signature, max 10 MB), preview inline, manage version history, switch the active resume, and delete old versions. Updating immediately updates both the Hero `Download Resume` button and the Resume section viewer.
- **Projects**: Add, edit, delete, reorder (up/down), toggle Featured, configure Live/GitHub/Play Store URLs (including Raitha Rakshe's Play Store link when ready), and upload/replace custom screenshots.
- **Skills**: Add, edit, remove, and categorize practical vs foundational vs exploring interests.
- **Experience / Education / Recognition**: Add, edit, and delete entries; connect project slugs so internship badges jump directly to the project cards.
- **Learning**: Manage ongoing study topics across Systems, Networking, Security, and Development.
- **Messages**: Read contact form submissions saved from the public form, mark read/unread, reply via `mailto:`, or delete.
- **Settings**: Edit hero heading lines & Orange highlight words, About copy, Philosophy quote, Footer tagline, SEO title & meta description, and change your admin password.

---

## Running Tests

```bash
cd backend
python -m pytest -v
```

Covers public portfolio serialization, seeded photo/resume streaming, auth & CSRF enforcement, image/PDF binary validation, live resume replacement, project CRUD, and contact form persistence/inbox toggling.

---

## Production Deployment Checklist

1. Build frontend assets: `cd frontend && npm run build`.
2. Set `FLASK_ENV=production`, a strong random `SECRET_KEY`, `SESSION_COOKIE_SECURE=true`, and your domain in `ALLOWED_ORIGINS`.
3. Run the backend with a production WSGI server such as **Gunicorn** (Linux) or **Waitress** (Windows) behind **Nginx / Caddy / Cloudflare** with HTTPS:
   ```bash
   gunicorn -w 2 -b 127.0.0.1:8000 "app:app"
   ```
4. Mount persistent volumes for `backend/data/` (database) and `backend/media/` (uploaded photos, screenshots, and resume PDFs) so edits survive container redeploys.
5. Configure SMTP credentials in `backend/.env` if you want instant email notifications when someone submits the contact form (all submissions are also stored in `/admin` → Messages).
6. Update `frontend/public/sitemap.xml` with your production domain URL.
