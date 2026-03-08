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

## Tasks

### T001: Voice Recording
Allow users to record audio directly from their mobile device.

- **Details**:
  - One tap recording
  - Pause and resume recording
  - Visual recording indicator
  - Save or discard recordings
  - Each recording should create a new entry in the existing system

### T002: Transcription
Audio recordings must automatically generate transcripts.

- **Details**:
  - Store both Raw transcript and Edited transcript
  - The raw transcript must always remain unchanged
  - Support either OpenAI Whisper API, existing transcription services, or Apple Speech Framework on iOS

### T003: Transcript Editing
Allow transcripts to be edited in the UI while preserving the original transcript.

- **Details**:
  - Each entry should contain: Audio file, Raw transcript, Edited transcript, Timestamp, Optional title, Optional tags

### T004: Browsing
- **Details**:
  - Browse recorded memories
  - Search transcripts
  - Play back audio
  - Edit transcripts

### T005: Offline Capture
Users must be able to record audio without internet connectivity.

- **Details**:
  - Store locally
  - Sync automatically once connectivity returns

### T006: Export and Backup
Users must always have control of their data.

- **Details**:
  - Export capability for: Raw transcripts, Edited transcripts, Audio recordings
  - Supported formats: TXT, Markdown, JSON, ZIP archive containing audio and transcripts
  - Exports should support: Direct download, Apple Files, AirDrop, iCloud Drive, Email sharing

### T007: API Extensions
Add new endpoints to the existing API.

- **Details**:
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

### T008: Database Additions
If these tables do not exist, add them.

- **Audio Files**:

  | Column | Type |
  |--------|------|
  | id | uuid |
  | entry_id | uuid |
  | file_path | text |
  | created_at | timestamp |

- **Transcripts**:

  | Column | Type |
  |--------|------|
  | id | uuid |
  | entry_id | uuid |
  | raw_text | text |
  | edited_text | text |
  | created_at | timestamp |

### T009: iOS Client Architecture
The mobile client should integrate with the existing backend.

- **Details**:
  - Recommended stack: SwiftUI, MVVM architecture, REST API communication
  - Local Storage: Core Data or SQLite, Local file storage for audio recordings
  - Offline behavior: Record audio locally first, Sync automatically when internet becomes available

### T010: Replace Default Replit Favicon
- **Details**:
  - Create `/public/favicon.svg` with custom SVG
  - Add to HTML head: `<link rel="icon" type="image/svg+xml" href="/favicon.svg">`

### T011: Apple Application Icons
- **Details**:
  - Required sizes: 20x20, 29x29, 40x40, 60x60, 76x76, 83.5x83.5, 1024x1024
  - Icon generation script using `sharp`

### T012: Splash Screen Assets
- **Details**:
  - iPhone SE – 640x1136
  - iPhone 14 – 1170x2532
  - iPhone Pro Max – 1290x2796
  - iPad – 2048x2732

---

## Implementation Roadmap

**Phase 1**: Audio recording, Audio upload, Transcription pipeline (T001, T002, T007, T008)

**Phase 2**: Transcript editing, Search and browsing (T003, T004)

**Phase 3**: Offline recording and sync (T005)

**Phase 4**: Export and backup (T006)

**Phase 5**: iOS client release, Apple assets, Favicon (T009, T010, T011, T012)

---

## Key Design Principle

Users must always retain full ownership of their memories and transcripts.

The system must guarantee:
- Data portability
- Offline capture
- Reliable export
