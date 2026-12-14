# Changelog

## 1.0.0 (December 2026)
### Added
- Preview for images, video, audio, PDF, text and Office files; thumbnails for images, videos and PDFs
- Signed read URLs for streaming and downloads; browsing and previewing of shared folders
- Insights dashboard, empty Trash with days remaining, browser Back/Forward support
- Rate limiting, response compression and `/api/health`
- Integration tests for read URLs, inherited sharing and thumbnail permissions

### Changed
- Light, dark and system themes; redesigned shell, sign-in and tables; skeleton screens everywhere
- Downloads stream straight from storage instead of buffering in the browser
- Only the owning organization can see who a file is shared with

### Fixed
- Slow scrolling, hovering and command palette caused by the animated background
- Drag and drop in grid view; focus returning to the theme button after the command palette closes

## 0.x
- Initial platform: Google sign-in, multi-tenant storage, folders and files, sharing, Trash, search, activity log, quotas, CI/CD to Azure, rebrand to संचय.