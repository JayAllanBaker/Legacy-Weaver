
# Existing Application Enhancement Plan
## iOS Voice Capture + Transcription + Export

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

# Replit AI Implementation Prompt

Use the following prompt inside Replit AI or Agent.

You are a senior full stack engineer working inside an existing Replit project.

Your task is to extend the current application by adding mobile voice capture capabilities and transcript export functionality.

Do not redesign the system from scratch. Instead extend the current architecture and reuse existing authentication, database models, and API structure where possible.

Add the following new capabilities.

Voice Recording

Allow users to record audio directly from their mobile device.

Requirements

One tap recording  
Pause and resume recording  
Visual recording indicator  
Save or discard recordings  

Each recording should create a new entry in the existing system.

Transcription

Audio recordings must automatically generate transcripts.

Store both

Raw transcript  
Edited transcript  

The raw transcript must always remain unchanged.

Editing

Allow transcripts to be edited in the UI while preserving the original transcript.

Each entry should contain

Audio file  
Raw transcript  
Edited transcript  
Timestamp  
Optional title  
Optional tags  

Browsing

Users must be able to

Browse recorded memories  
Search transcripts  
Play back audio  
Edit transcripts  

Offline Capture

Users must be able to record audio without internet connectivity.

Offline recordings should

Store locally  
Sync automatically once connectivity returns  

Transcription Engine

Support either

OpenAI Whisper API  
Existing transcription services  
Apple Speech Framework on iOS  

Export and Backup

Users must always have control of their data.

Add export capability for

Raw transcripts  
Edited transcripts  
Audio recordings  

Supported formats

TXT  
Markdown  
JSON  
ZIP archive containing audio and transcripts  

Exports should support

Direct download  
Apple Files  
AirDrop  
iCloud Drive  
Email sharing  

API Extensions

Add new endpoints to the existing API.

POST /audio/upload  
POST /transcription/process  
GET /entries  
PUT /entries/{id}  
GET /export  

Export Structure

exports/
  user_id/
    entry_001/
      audio.wav
      transcript_raw.txt
      transcript_edited.md

Ensure compatibility with the existing authentication system.

Provide

Architecture changes  
Database schema changes  
API additions  
iOS client architecture  
Offline sync strategy  
Export system design  

---

# System Extension Architecture

These features should extend the existing system.

Reuse

Existing authentication  
Existing user model  
Existing storage layer  
Existing API gateway  

---

# Database Additions

If these tables do not exist, add them.

## Audio Files

| Column | Type |
|------|------|
id | uuid |
entry_id | uuid |
file_path | text |
created_at | timestamp |

## Transcripts

| Column | Type |
|------|------|
id | uuid |
entry_id | uuid |
raw_text | text |
edited_text | text |
created_at | timestamp |

---

# Audio Processing Pipeline

Recording  
Upload  
Transcription  
Storage  
Editing  
Export  

---

# iOS Client Architecture

The mobile client should integrate with the existing backend.

Recommended stack

SwiftUI  
MVVM architecture  
REST API communication  

Local Storage

Core Data or SQLite  
Local file storage for audio recordings  

Offline behavior

Record audio locally first  
Sync automatically when internet becomes available  

---

# Export System

Users must be able to export their full archive.

Export formats

TXT  
Markdown  
JSON  
ZIP archive  

Example export structure

exports/
 user_id/
   entry_001/
     audio.wav
     transcript_raw.txt
     transcript_edited.md

---

# Replace Default Replit Favicon

Create file:

/public/favicon.svg

<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<rect width="100" height="100" rx="20" fill="#111827"/>
<circle cx="50" cy="50" r="28" fill="#3B82F6"/>
<path d="M50 28 v44" stroke="white" stroke-width="6" stroke-linecap="round"/>
<circle cx="50" cy="72" r="6" fill="white"/>
</svg>

Add to HTML head

<link rel="icon" type="image/svg+xml" href="/favicon.svg">

---

# Apple Application Icons

Required sizes

20x20 – Notifications  
29x29 – Settings  
40x40 – Spotlight  
60x60 – iPhone Home Screen  
76x76 – iPad  
83.5x83.5 – iPad Pro  
1024x1024 – App Store  

---

# Splash Screen Assets

Recommended sizes

iPhone SE – 640x1136  
iPhone 14 – 1170x2532  
iPhone Pro Max – 1290x2796  
iPad – 2048x2732  

---

# Icon Generation Script

Install dependency

npm install sharp

Create

scripts/generate-icons.js

const sharp = require("sharp");

const sizes = [20,29,40,60,76,83.5,1024];

sizes.forEach(size=>{
  sharp("assets/icon-master.png")
    .resize(size,size)
    .toFile(`assets/icons/icon-${size}.png`);
});

Run

node scripts/generate-icons.js

---

# Project Folder Structure

/assets
/icons
/splash
/favicon

/backend
/audio
/transcription
/export

/frontend
/components
/voice-capture

/mobile
/ios
/swiftui

/scripts
/generate-icons.js

---

# Implementation Roadmap

Phase 1
Audio recording  
Audio upload  
Transcription pipeline  

Phase 2
Transcript editing  
Search and browsing  

Phase 3
Offline recording and sync  

Phase 4
Export and backup  

Phase 5
iOS client release  

---

# Key Design Principle

Users must always retain full ownership of their memories and transcripts.

The system must guarantee

Data portability  
Offline capture  
Reliable export
