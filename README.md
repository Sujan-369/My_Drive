<div align="center">

# संचय

**A multi-tenant document management system for teams, built end to end as a self-directed internship project.**

[Live demo](https://victorious-desert-0312beb00.6.azurestaticapps.net) ·
[Architecture](docs/ARCHITECTURE.md) ·
[Getting started](#getting-started) ·
[Roadmap](#roadmap)

[![CI](https://github.com/Sujan-369/My_Drive/actions/workflows/ci.yml/badge.svg)](https://github.com/Sujan-369/My_Drive/actions/workflows/ci.yml)
![.NET](https://img.shields.io/badge/.NET-10-512BD4?logo=dotnet&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)
![Azure](https://img.shields.io/badge/Azure-Container%20Apps-0078D4?logo=microsoftazure&logoColor=white)

</div>

<p align="center">
  <img src="docs/screenshots/home.png" alt="Home screen" width="760" />
</p>

---

## What is this?

संचय (Sanchay, "to gather, to keep") is a document management system for teams and small organizations. Sign in with Google, organize files in nested folders, preview almost anything in the browser, share with teammates, and stay within a per-organization storage quota.

It is also a **learning project**: a deliberate exercise in building and operating a real service, with multi-tenancy, authentication, clean layering, automated tests against a real database, containerized deployment, and a CI/CD pipeline that ships to Azure without storing any cloud credentials. It was built remotely and self-directed as part of an internship.

> **Try it:** [victorious-desert-0312beb00.6.azurestaticapps.net](https://victorious-desert-0312beb00.6.azurestaticapps.net)
> The API scales to zero when idle, so the first request after a quiet period can take a few seconds. The app wakes it up as soon as the page loads.

## Screenshots

| Home | Documents (grid) | Bulk actions |
| --- | --- | --- |
| ![Home](docs/screenshots/home.png) | ![Documents](docs/screenshots/documents-grid.png) | ![Bulk actions](docs/screenshots/bulk-actions.png) |

| Preview | Insights | Sign in |
| --- | --- | --- |
| ![Preview](docs/screenshots/preview.png) | ![Insights](docs/screenshots/insights.png) | ![Sign in](docs/screenshots/sign-in.png) |

## Features

**Storage**
- Nested folders, multi-file upload with drag and drop, list and grid views, and download
- Rename, move (including drag and drop onto folders, breadcrumbs and tiles), star, bulk select, and a Trash with undo and automatic deletion after 30 days
- Case-insensitive search, a Ctrl+K command palette, Recent files and an activity log

**Preview everything**
- Images, video and audio stream straight from storage with seeking, PDFs render with zoom and fullscreen, text and code open inline, and Word, Excel and PowerPoint open through Office Online
- Thumbnails for images, videos and PDFs; anything else gets a clear file card instead of a blank pane

**Sharing and tenancy**
- Every account is its own organization, and data is isolated per organization
- Share files or folders as Viewer or Editor; a share on a folder covers everything inside it
- "Shared with me" lists everything, opens files in the previewer and browses shared folders

**Insights and guardrails**
- A dashboard: storage by type, uploads over the week, largest files and trash usage
- Per-organization storage quota (Trash counts until purged), a 100 MiB upload limit and an executable-type blocklist, enforced on both client and server
- Rate limiting, response compression and a `/api/health` endpoint

**Experience**
- Light, dark and system themes without a flash on load, a Nepali-inspired palette, skeleton screens, toasts with undo, and browser Back/Forward support
- Responsive layout with a mobile bottom bar and touch-sized controls

## Architecture

```mermaid
flowchart LR
    user([User]) --> spa
    subgraph Azure
        spa["React SPA<br/>Static Web Apps"]
        api["ASP.NET Core API<br/>Container Apps"]
        db[("PostgreSQL<br/>Flexible Server")]
        blob[("Blob Storage<br/>files and thumbnails")]
        kv["Key Vault<br/>secrets"]
    end
    ghcr["GitHub Container Registry"]
    google["Google Identity"]
    spa -- "HTTPS + JWT" --> api
    spa -. "sign-in" .-> google
    api -- "verify ID token" --> google
    api --> db
    api -- "sign read URLs" --> blob
    spa -- "stream and download via short-lived URLs" --> blob
    api -. "managed identity" .-> kv
    ghcr -. "image" .-> api
```

### How files are served

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as API
    participant S as Blob Storage
    B->>A: GET /api/files/{id}/url (JWT)
    A->>A: Owner, or shared with me (directly or via a parent folder)?
    A-->>B: Short-lived, read-only signed URL
    B->>S: GET blob (range requests for video seeking)
```

The API never proxies file bytes for previews or downloads, so a small container can serve large videos. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the data model, sharing rules, thumbnails and design decisions.

### Code layout

| Layer | Responsibility |
| --- | --- |
| `Sanchay.Core` | Entities and business rules (`FolderService`, `ShareService`, `UploadPolicy`, quota). No infrastructure dependencies |
| `Sanchay.Infrastructure` | EF Core and migrations, repositories, Blob storage, Google token validation, JWT, background jobs |
| `Sanchay` | HTTP surface: controllers, contracts, filters, middleware |
| `client` | React SPA organized by feature, with a shared design system |

## Tech stack

| Area | Technology |
| --- | --- |
| API | ASP.NET Core (.NET 10), EF Core, Npgsql |
| Database | PostgreSQL |
| File storage | Azure Blob Storage |
| Auth | Google Identity Services (OIDC) exchanged for a short-lived JWT |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, TanStack Query, shadcn/ui (Base UI), Sonner |
| PDF | PDF.js |
| Tests | xUnit, Testcontainers (PostgreSQL), `WebApplicationFactory` |
| CI/CD | GitHub Actions with OIDC federation to Azure, GitHub Container Registry |
| Hosting | Azure Container Apps, Static Web Apps, Key Vault |

## Engineering highlights

- **Tenant isolation by default.** The organization comes from a JWT claim and every query is scoped through EF Core global query filters, so a forgotten `WHERE` cannot leak data.
- **Inherited sharing, checked server-side.** Access walks up the folder tree to find a live share, and the API test suite covers the cross-tenant cases.
- **Files never pass through the API.** Signed, read-only, hour-scoped URLs let the browser stream video, show images and download files directly from storage.
- **Thumbnails without server CPU.** The browser builds them on upload (and backfills older files on demand), so the API container stays small.
- **Integration tests on real infrastructure.** Tests boot the real API against a throwaway PostgreSQL container, run the real migrations and use real JWTs. Only blob storage is faked.
- **Credential-free deployments.** GitHub Actions authenticates to Azure with OIDC, and the API reads secrets from Key Vault through a managed identity.
- **Fast by design.** Lazy-loaded heavy screens, hover prefetching, cached queries, no animated backgrounds, and `content-visibility` on long lists.
- **Safe schema changes.** Migrations apply on startup under EF Core's database-level lock.

## Getting started

### Prerequisites
- [.NET 10 SDK](https://dotnet.microsoft.com/download), [Node.js 24](https://nodejs.org/) and [Docker](https://www.docker.com/)
- A Google OAuth client ID with `http://localhost:5173` as an authorized JavaScript origin

### 1. Start PostgreSQL and the Blob emulator
```bash
docker compose up -d
```

### 2. Run the API
```bash
cd Sanchay
dotnet user-secrets set "Jwt:Key" "<at least 32 random characters>"
dotnet user-secrets set "Jwt:Issuer" "my-drive-api"
dotnet user-secrets set "Jwt:Audience" "my-drive-client"
dotnet user-secrets set "Google:ClientId" "<your Google OAuth client id>"
dotnet run
```
Database and storage settings for development live in `appsettings.Development.json`. The API listens on <http://localhost:5271>, applies migrations on startup and serves its reference at `/scalar` in Development.

### 3. Run the web app
```bash
cd client
npm install
```
Create `client/.env` with `VITE_API_BASE_URL=http://localhost:5271` and `VITE_GOOGLE_CLIENT_ID=<your client id>`, then:
```bash
npm run dev
```
Open <http://localhost:5173>.

## Configuration

Settings can be overridden with environment variables (use `__` for nesting, for example `Upload__MaxFileBytes`).

| Setting | Default | Purpose |
| --- | --- | --- |
| `Storage:OrgQuotaBytes` | `1073741824` (1 GiB) | Storage limit per organization, Trash included |
| `Upload:MaxFileBytes` | `104857600` (100 MiB) | Maximum size of a single file |
| `Upload:BlockedExtensions` | `.exe .msi .bat .cmd .com .scr .dll .vbs .ps1 .jar` | File types that cannot be uploaded |
| `Jwt:ExpiryMinutes` | `60` | Lifetime of an app token |
| `Cors:AllowedOrigins` | `localhost:5173`, `localhost:5174` | Origins allowed to call the API |
| `Database:MigrateOnStartup` | `true` | Apply pending EF Core migrations at boot |

## Testing

```bash
dotnet test                    # unit tests + integration tests (Docker required)
cd client && npm run lint && npm run build
```

## API overview

| Area | Endpoints |
| --- | --- |
| Auth | `POST /api/auth/google`, `GET /api/auth/me`, `POST /api/auth/me/clear-recent` |
| Folders | `GET/POST /api/folders`, rename, move, delete, restore, permanent delete, star, share |
| Files | `GET/POST /api/files`, `GET /{id}/url` (signed read URL), `PUT /{id}/thumbnail`, `GET /{id}/detail`, `GET /{id}/shares`, plus rename, move, delete, restore, star, share |
| Search | `GET /api/search?q=` |
| Sharing | `GET /api/shares/shared-with-me` |
| Activity | `GET /api/activity/recent` |
| Organization | `GET /api/organizations/storage-usage`, `/upload-policy`, `/insights` |
| Health | `GET /api/health`, `GET /api/ping` |

Every error response uses the same shape: `{ "message": "..." }`.

## Deployment

On every push to `main`, GitHub Actions builds, tests and deploys: the API image is pushed to GitHub Container Registry and rolled out to Azure Container Apps, and the SPA is published to Static Web Apps. Azure login uses OIDC federation, so no cloud credentials are stored. See [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

## Security

- Google ID tokens are validated server-side for signature and audience, then exchanged for a short-lived JWT.
- Tenant isolation is enforced centrally by query filters; cross-organization access requires an explicit share, and the list of who a file is shared with is visible to the owner only.
- File URLs are signed, read-only and expire within two hours.
- Sign-in attempts are rate limited, and every request has a per-user budget.
- Secrets come from Key Vault through a managed identity; nothing sensitive is committed.

Found a vulnerability? Please open a private report through the repository's **Security** tab.

## Roadmap

- [x] Preview for images, video, audio, PDF, text and Office files, with thumbnails
- [x] Browse shared folders; Insights dashboard; empty Trash; browser Back/Forward
- [x] Rate limiting, compression and a health endpoint
- [ ] Members, invites and Admin/Member roles (enables owner names and an activity actor)
- [ ] Document status workflow (Draft, In Review, Approved)
- [ ] Upload new versions and restore old ones (history is already modeled)
- [ ] Revoke shares, change permissions and share expiry in the UI
- [ ] Deep links to folders; folder download as a zip
- [ ] Structured logging, streaming uploads and malware scanning

## License

Released under the [MIT License](LICENSE).

## Author

Built by **Sujan** ([@Sujan-369](https://github.com/Sujan-369)) while learning cloud engineering.