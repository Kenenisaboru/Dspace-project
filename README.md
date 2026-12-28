# Haramaya University Digital Repository (DSpace 10.1)

Institutional digital repository for **Haramaya University**, built on **DSpace 10.1** (REST API, PostgreSQL 15, Apache Solr) and **DSpace Angular** with a custom university digital library frontend, role-based MyDSpace dashboard, and Docker Compose setups for both live-reload development and TLS-terminated production deployment.

---

## Key Features

- **Institutional Branding & Digital Library UI** (`custom-ui/themes/custom/`):
  - Clean academic palette (**Navy Blue** `#0f2442`, **White** `#ffffff`, **Light Gray** `#f4f6f9`, **Teal** `#0d9488`) with `Plus Jakarta Sans` and `Inter` typography.
  - Institutional hero with instant search, live DSpace repository counts (*Publications*, *Communities*, *Collections*), and an interactive **Colleges & Institutes** directory.
- **Role-Based MyDSpace Dashboard** (`/mydspace`):
  - Sticky workspace navigation sidebar, user profile card, and role badges (*Administrator*, *Reviewer / Editor*, *Submitter*).
  - Live DSpace KPI cards (**Pending Review**, **Claimed by Me**, **In Workflow Queue**, **Published Items**), **Publications by Collection** distribution bars, and a 4-stage **Approval Workflow** tracker.
  - Quick-filter tabs, CSV summary export, status badge pills, and full preservation of DSpace submission, claim, review, metadata editing, and approval actions.
- **Polished Administration & Catalog Views**:
  - Styled Admin sidebar, Search facets & pagination, Communities & Collections cards, Access Control (EPeople & Groups), and Collection Edit → Assign Roles pages.
- **Dual Docker Environments**:
  - **Development stack** (`dev/docker-compose.dev.yml`) with live reload for `custom-ui/` changes on `http://localhost:4000`.
  - **Production stack** (`production/docker-compose.prod.yml`) with multi-stage Angular SSR + PM2 and Nginx HTTPS reverse proxy on `https://localhost`.

---

## Repository Structure

```text
Dspace-project/
├── custom-ui/                     # Custom Haramaya University Angular theme & config.yml
│   ├── config/config.yml
│   └── themes/
│       ├── custom/                # Theme components, MyDSpace dashboard, styles & assets
│       ├── eager-themes-components.ts
│       └── themes-listable-components.ts
├── dev/
│   └── docker-compose.dev.yml     # Live-reload dev override (Angular :4000 + REST :8080)
├── production/
│   ├── docker-compose.prod.yml    # Hardened prod override (Nginx TLS + PM2 SSR)
│   ├── Dockerfile.angular-prod    # Multi-stage Angular SSR build overlaying custom-ui
│   └── nginx/
│       ├── nginx.conf             # HTTP -> HTTPS redirect & /server + / reverse proxy
│       └── certs/                 # TLS certs (localhost.crt / localhost.key, gitignored)
├── scripts/
│   ├── start-dev.ps1              # Start the development stack
│   ├── start-prod.ps1             # Start (or -Build) the production stack
│   ├── backup-dspace.ps1          # Dump PostgreSQL DB & archive d10_assetstore volume
│   └── run-filter-media.ps1       # Run DSpace filter-media (thumbnails & full-text index)
├── DSpace-dspace-10.1/            # Base DSpace backend source & docker-compose.yml
├── dspace-angular-dspace-10.1/    # Base DSpace Angular docker/runtime configuration
├── .env.example                   # Environment variable template (copy to .env)
└── .gitignore
```

---

## Prerequisites

- **Docker Desktop** (with Docker Compose v2)
- **Windows PowerShell** (to run the helper scripts under `scripts/`)
- **OpenSSL** (only if generating new local TLS certificates)

---

## Initial Setup

1. **Create your `.env` file** from the example template:
   ```powershell
   Copy-Item .env.example .env
   ```
2. **Edit `.env`** and set a strong `POSTGRES_PASSWORD`, your public host/URLs, and (for production emails) your SMTP settings:
   ```env
   COMPOSE_PROJECT_NAME=d10
   POSTGRES_DB=dspace
   POSTGRES_USER=dspace
   POSTGRES_PASSWORD=CHANGE_ME_STRONG_DB_PASSWORD
   DSPACE_PUBLIC_HOST=localhost
   DSPACE_UI_URL=https://localhost
   DSPACE_SERVER_URL=https://localhost/server
   ```

---

## Running the Repository

### Option A: Development Mode (Live Reload for UI Changes)

Runs `dspacedb`, `dspacesolr`, `dspace`, and `dspace-angular` (`dspace/dspace-angular:dspace-10_x`) with `custom-ui/` mounted directly into the container:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\start-dev.ps1
```

- **UI:** `http://localhost:4000`
- **REST API:** `http://localhost:8080/server/api`
- **Solr:** `http://localhost:8983`

Edits to files inside `custom-ui/themes/custom/` trigger automatic recompilation inside `dspace-angular`.

---

### Option B: Production Mode (Nginx HTTPS + Angular SSR)

#### 1. Ensure TLS certificates exist
Place `localhost.crt` and `localhost.key` (or your domain certificate) in `production/nginx/certs/` (ignored by Git). For local self-signed testing:

```powershell
New-Item -ItemType Directory -Force -Path .\production\nginx\certs | Out-Null
openssl req -x509 -nodes -days 365 -newkey rsa:2048 `
  -keyout .\production\nginx\certs\localhost.key `
  -out .\production\nginx\certs\localhost.crt `
  -subj "/CN=localhost"
```

*(Optional)* To avoid browser self-signed warnings on Windows:
```powershell
certutil -user -addstore Root .\production\nginx\certs\localhost.crt
```

#### 2. Build and start the production stack
First run (or after editing `custom-ui/`):
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\start-prod.ps1 -Build
```

Subsequent starts without rebuilding the Angular image:
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\start-prod.ps1
```

- **Public HTTPS UI:** `https://localhost/` (port `80` redirects to `443`)
- **Public HTTPS REST API:** `https://localhost/server/api`
- Backend services (`dspacedb` `5432`, `dspacesolr` `8983`, `dspace` `8080`, `dspace-angular` `4000`) are bound to `127.0.0.1` only.

---

## Operations & Maintenance

### Backup Database & Assetstore
Creates a timestamped folder under `backups/` containing `dspace.dump` (PostgreSQL custom dump) and `assetstore.tar.gz` (`d10_assetstore` volume):
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\backup-dspace.ps1
```

### Generate Thumbnails & Extract Full Text (`filter-media`)
```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\run-filter-media.ps1
```

### DSpace User Management via CLI
Create a user or reset a password inside the running `dspace` container:
```powershell
# Add a new EPerson
docker exec -it dspace /dspace/bin/dspace user --add -m user@example.com -g First -s Last -p "StrongPass1!"

# Modify an existing EPerson's password
docker exec -it dspace /dspace/bin/dspace user --modify -m user@example.com -p "StrongPass1!"
```
> **Password policy:** Both `dev/docker-compose.dev.yml` and `production/docker-compose.prod.yml` enforce at least 8 characters with uppercase, lowercase, a digit, and a special character (`!?@#$%^&+=`).

---

## Security & Git Hygiene

- `.env`, `production/nginx/certs/*.key`, `production/nginx/certs/*.crt`, `backups/`, `node_modules/`, and `*.log` are excluded by `.gitignore`.
- Never commit `.env` credentials or private TLS keys to version control.
