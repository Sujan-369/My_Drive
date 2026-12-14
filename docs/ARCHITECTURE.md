# Architecture

## Data model

```mermaid
erDiagram
    Organization ||--o{ User : has
    Organization ||--o{ Folder : owns
    Organization ||--o{ DriveFile : owns
    Folder ||--o{ Folder : contains
    Folder ||--o{ DriveFile : contains
    DriveFile ||--|{ FileVersion : has
    User ||--o{ Share : "receives"
    Organization ||--o{ ActivityLog : records
```

Every query on `Folder`, `DriveFile`, `User` and `ActivityLog` is scoped to the caller's organization by a global EF Core query filter. Soft-deleted rows are filtered too, and the Trash endpoints opt out explicitly.

## Sharing rules

- Only the owning organization can share, and shares are per user (Viewer or Editor).
- A share on a folder grants access to everything inside it: the repositories walk up the parent chain until they find a live share.
- Recipients can browse, preview and download. Editing a shared item requires an explicit Editor share on that item.
- "Who has access" is visible to the owner only.

## Serving files

1. The browser asks `GET /api/files/{id}/url`.
2. The API checks ownership or a share (direct or inherited), then signs a read-only URL for the blob. Signing is local computation with no storage round trip.
3. The browser loads the URL directly: `<img>`, `<video>` (range requests make seeking work) or a download with `Content-Disposition: attachment`.
4. The URL expires on a clock-hour boundary one to two hours out, so repeat requests return the same URL and browsers can cache it.

### Thumbnails

Thumbnails are WebP files at `{orgId}/thumbs/{fileId}.webp`, produced in the browser and stored through `PUT /api/files/{id}/thumbnail`. The file list includes a signed thumbnail URL for images, videos and PDFs. When one is missing (a file uploaded before thumbnails existed), the tile builds it once from the original and stores it. The two-request concurrency queue keeps the browser responsive. No database column or migration is needed, because the path is derived from the file id.

### Preview tiers

| Type | How it renders |
| --- | --- |
| Image, video, audio | Native elements on the signed URL |
| PDF | PDF.js with zoom, fullscreen and pinch |
| Text and code (up to 1 MiB) | Fetched through the API and shown inline |
| Word, Excel, PowerPoint | Office Online viewer on the signed URL |
| Anything else | A file card with type, size and a Download button |

## Decisions

| Decision | Why |
| --- | --- |
| GitHub Container Registry instead of Azure Container Registry | Saves about $5 a month on a tight credit budget and removes a registry credential from the deployment |
| One PostgreSQL server for several apps | The database is the dominant cost; databases are cheap, servers are not |
| Signed storage URLs instead of proxying bytes | A small container can serve large videos, and downloads no longer buffer in the browser |
| Thumbnails built in the browser | No server CPU or image library, and the work happens while the user is already waiting |
| No migration for thumbnails | The blob path is derived from the file id, so existing rows keep working |
| Light/dark theme through CSS variables | One set of semantic tokens; no per-component color branches |
| Remove the animated background | It forced style recalculation on every frame; removing it made scrolling, hovering and the palette feel instant |
| Members, invites and roles deferred | They change auth and the schema on a live database, so they get their own release |

## Operations

- Migrations run on startup under EF Core's database-level lock, which is safe with more than one replica.
- `/api/health` reports database connectivity for Container Apps probes.
- The Container App scales to zero. The first request after idle takes a few seconds and the frontend warms it on page load.
- Budget alerts are set on the Azure subscription.