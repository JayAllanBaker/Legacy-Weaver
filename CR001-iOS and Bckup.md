# CR001-iOS and Bckup.md
# Existing Application Enhancement Plan — iOS Voice Capture + Transcription + Export

## Overview

This document describes how to extend an existing Replit-hosted application by adding:

1. iOS mobile support
2. Voice recording capture
3. Automatic transcription
4. Transcript editing
5. Offline capture capability
6. Data export and backup
7. Proper Apple assets (icons and splash screens)
8. A favicon to replace the default Replit icon

The purpose of these enhancements is to allow users to capture thoughts and memories quickly from their phone, rather than needing to log into the web interface on a laptop.

These features must integrate with the existing authentication system, backend API, and database wherever possible.

---

## Objective

Extend the current Legacy application by adding mobile voice capture capabilities and transcript export functionality. Do not redesign the system from scratch. Instead extend the current architecture and reuse existing authentication, database models, and API structure where possible.

---

## Task Checklist

### Phase 1 — Audio Recording, Upload, Transcription Pipeline

- [x] **T001: Voice Recording** ✅
  - One tap recording
  - Pause and resume recording
  - Visual recording indicator
  - Save or discard recordings
  - Each recording should create a new entry in the existing system

- [x] **T002: Transcription** ✅
  - Store both Raw transcript and Edited transcript
  - The raw transcript must always remain unchanged
  - Support either OpenAI Whisper API, existing transcription services, or Apple Speech Framework on iOS

- [x] **T007: API Extensions** ✅
  - POST /audio/upload
  - POST /transcription/process
  - GET /entries
  - PUT /entries/{id}
  - GET /export
  - Export structure:
    ```
    exports/
      user_id/
        entry_001/
          audio.wav
          transcript_raw.txt
          transcript_edited.md
    ```
  - Ensure compatibility with the existing authentication system

- [x] **T008: Database Additions** ✅
  - Audio Files table (id, entry_id, file_path, created_at)
  - Transcripts table (id, entry_id, raw_text, edited_text, created_at)

### Phase 2 — Transcript Editing, Search & Browsing

- [x] **T003: Transcript Editing** ✅
  - Each entry should contain: Audio file, Raw transcript, Edited transcript, Timestamp, Optional title, Optional tags

- [x] **T004: Browsing** ✅
  - Browse recorded memories
  - Search transcripts
  - Play back audio
  - Edit transcripts

### Phase 3 — Offline Recording & Sync

- [x] **T005: Offline Capture** ✅
  - Store locally
  - Sync automatically once connectivity returns

### Phase 4 — Export & Backup

- [x] **T006: Export and Backup** ✅
  - Export capability for: Raw transcripts, Edited transcripts, Audio recordings
  - Supported formats: TXT, Markdown, JSON, ZIP archive containing audio and transcripts
  - Exports should support: Direct download, Apple Files, AirDrop, iCloud Drive, Email sharing

### Phase 5 — iOS Client, Apple Assets, Favicon

- [x] **T009: iOS Client Architecture** ✅
  - React Native/Expo mobile app (existing architecture extended, not SwiftUI)
  - Added EntriesScreen: browse/search entries, raw/edited toggle, inline editing, audio playback
  - Added ExportScreen: download TXT/Markdown/JSON/ZIP via iOS Share sheet (AirDrop, Files, etc.)
  - Navigation: Dashboard header icons for Entries (📖), Export (📤), Settings (⚙️)
  - API client: added getBaseUrl(), getToken() helpers for file download auth
  - Offline behavior: existing offline queue (expo-file-system + SecureStore) + auto-sync

- [x] **T010: Replace Default Replit Favicon** ✅
  - Created `/public/favicon.svg` — journal book with microphone badge in Legacy brand colors
  - Updated HTML head: `<link rel="icon" type="image/svg+xml" href="/favicon.svg">`
  - Added `<link rel="apple-touch-icon" href="/apple-touch-icon.png">`

- [x] **T011: Apple Application Icons** ✅
  - Generated sizes: 20, 29, 40, 60, 76, 83, 120, 152, 167, 180, 1024
  - Output: `mobile/assets/icons/icon-{size}x{size}.png`
  - Web apple-touch-icon: `client/public/apple-touch-icon.png` (180x180)
  - Generation script: `scripts/generate-apple-assets.ts` using `sharp`

- [x] **T012: Splash Screen Assets** ✅
  - iPhone SE – 640x1136: `mobile/assets/splash/splash-iphone-se.png`
  - iPhone 14 – 1170x2532: `mobile/assets/splash/splash-iphone-14.png`
  - iPhone Pro Max – 1290x2796: `mobile/assets/splash/splash-iphone-pro-max.png`
  - iPad – 2048x2732: `mobile/assets/splash/splash-ipad.png`

---

## Key Design Principle

Users must always retain full ownership of their memories and transcripts.

The system must guarantee:
- Data portability
- Offline capture
- Reliable export

---

## Change Log

| Date | Change | Tasks Affected |
|------|--------|----------------|
| 2026-03-08 | Initial plan created from uploaded feature extension document | All |
| 2026-03-08 | Renamed from CR110 to CR001 | — |
| 2026-03-08 | Added task checkboxes and change log | — |
| 2026-03-08 | Implemented T001: Voice Recording — added pause/resume, save/discard flow, visual paused indicator on both web and mobile | T001 |
| 2026-03-08 | T001 bug fixes: fixed duration capture using ref, blocked prompt navigation during recording, improved mobile error resilience on failed transcription | T001 |
| 2026-03-08 | Implemented T002: Added rawTranscription column to recordings table, auto-populated on create, immutable on update | T002, T008 |
| 2026-03-08 | Implemented T007: Added POST /api/audio/upload (multer file upload), POST /api/transcription/process, GET /api/entries, PUT /api/entries/:id, audio file serving | T007 |
| 2026-03-08 | Implemented T008: Extended recordings schema with rawTranscription, title, tags fields; added setRawTranscription storage method | T008 |
| 2026-03-08 | Added API client methods for audio upload, transcription processing, entries CRUD on both web and mobile clients | T007 |
| 2026-03-08 | Security hardening: forced safe file extensions on uploads, added file ownership checks on audio serving, safe response headers, validated upload metadata | T007 |
| 2026-03-08 | Phase 1 complete — all tasks (T001, T002, T007, T008) implemented and security-reviewed | Phase 1 |
| 2026-03-08 | Implemented T003/T004: New /entries page with full-text search across transcripts/titles/tags, week filtering, Raw/Edited transcript toggle, inline editing for title/tags/transcription, audio playback with progress bar, entry cards with metadata | T003, T004 |
| 2026-03-08 | Added Entries nav link to dashboard header, registered /entries route in App.tsx | T003, T004 |
| 2026-03-08 | Phase 2 complete — all tasks (T003, T004) implemented | Phase 2 |
| 2026-03-08 | Implemented T005: Web offline queue using IndexedDB — recordings saved locally when offline or transcription fails, auto-syncs on reconnect with retry logic (max 3 retries) | T005 |
| 2026-03-08 | Implemented T005: Mobile offline queue using expo-file-system + SecureStore — audio files persisted to documentDirectory, queued metadata in SecureStore, auto-sync via @react-native-community/netinfo connectivity listener | T005 |
| 2026-03-08 | Added SyncStatus component to web dashboard and session headers — shows offline/syncing/synced/error states with pending count | T005 |
| 2026-03-08 | Mobile auto-sync service starts on app launch, polls every 30s, syncs on connectivity change, alerts user on sync completion | T005 |
| 2026-03-08 | Phase 3 complete — T005 implemented for both web and mobile | Phase 3 |
| 2026-03-08 | Implemented T006: Added export endpoints — GET /api/export/txt, /api/export/markdown (both support ?view=raw|edited), /api/export/json, /api/export/zip (ZIP with audio + raw/edited transcripts per entry) | T006 |
| 2026-03-08 | Added /export page with download buttons for all formats (TXT raw/edited, Markdown raw/edited, JSON, ZIP, PDF), category grouping, download status indicators | T006 |
| 2026-03-08 | Added Export nav link to dashboard header, registered /export route in App.tsx | T006 |
| 2026-03-08 | Phase 4 complete — T006 implemented | Phase 4 |
| 2026-03-08 | Implemented T009: Added EntriesScreen to mobile app — browse/search entries, raw/edited transcript toggle, inline title/transcription editing, audio playback via expo-av | T009 |
| 2026-03-08 | Implemented T009: Added ExportScreen to mobile app — download TXT (raw/edited), Markdown, JSON, ZIP via expo-file-system + iOS Share sheet for AirDrop/Files/iCloud | T009 |
| 2026-03-08 | Added Entries and Export navigation to mobile Dashboard header, registered screens in App.tsx navigator, added API client helpers (getBaseUrl, getToken) | T009 |
| 2026-03-08 | Implemented T010: Created custom SVG favicon (journal book + mic badge in brand colors), updated HTML head with SVG favicon + apple-touch-icon links | T010 |
| 2026-03-08 | Implemented T011: Generated Apple app icons at 11 sizes (20–1024px) using sharp, output to mobile/assets/icons/, plus apple-touch-icon.png for web | T011 |
| 2026-03-08 | Implemented T012: Generated splash screen PNGs for iPhone SE, iPhone 14, iPhone Pro Max, iPad, output to mobile/assets/splash/ | T012 |
| 2026-03-08 | Phase 5 complete — all tasks (T009, T010, T011, T012) implemented | Phase 5 |
