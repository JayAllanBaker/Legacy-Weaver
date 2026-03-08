# Legacy - Life Story Recording App

## Overview

Legacy is a web and mobile application that helps users record, preserve, and share their life stories for future generations. The app guides users through a 12-week structured journey with themed prompts, audio recording capabilities, AI-powered transcription, and follow-up questions. Users can add photos, receive family comments, and ultimately create a digital legacy book.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript, using Vite as the build tool
- **Routing**: Wouter for client-side routing (lightweight alternative to React Router)
- **State Management**: TanStack React Query for server state and caching
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS v4 with custom theme variables for a "timeless journal" aesthetic (cream/paper backgrounds, leather brown accents, sage green highlights)
- **Fonts**: Libre Baskerville, Merriweather (serif), DM Sans (sans-serif)
- **Animations**: Framer Motion for page transitions and micro-interactions

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript with ES modules
- **API Pattern**: RESTful endpoints under `/api` prefix
- **Authentication**: Session-based auth with Passport.js (local strategy) plus JWT tokens for mobile clients
- **Password Security**: bcrypt for hashing

### Mobile App
- **Framework**: React Native with Expo SDK 50
- **Navigation**: React Navigation (native stack)
- **Audio**: expo-av for recording functionality
- **Secure Storage**: expo-secure-store for auth tokens
- **Build System**: EAS (Expo Application Services) for iOS/Android builds

### Data Storage
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM with drizzle-kit for migrations
- **Schema Location**: `shared/schema.ts` (shared between client and server)
- **Key Tables**: users, profiles, llmSettings, weekProgress, recordings, media, familyMembers, comments

### AI/LLM Integration
- **Providers Supported**: OpenAI, Azure OpenAI, Anthropic, Custom/Local endpoints (Ollama, LM Studio, vLLM, etc.)
- **Features**: Audio transcription (Whisper API), AI-powered follow-up question generation, narrative enhancement
- **Configuration**: User-configurable API keys, model selection, custom headers, max tokens, temperature stored in database
- **Custom Endpoints**: Base URL auto-appends `/chat/completions` for chat and `/audio/transcriptions` for transcription
- **Security**: API keys never included in exports; sensitive custom headers redacted in backups

### Build System
- **Client Build**: Vite outputs to `dist/public`
- **Server Build**: esbuild bundles server code with select dependencies to `dist/index.cjs`
- **Development**: Vite dev server with HMR proxied through Express

## External Dependencies

### Third-Party Services
- **LLM Providers**: OpenAI API, Azure OpenAI, Anthropic Claude (user-provided API keys)
- **Database**: PostgreSQL (requires DATABASE_URL environment variable)

### Key Environment Variables
- `DATABASE_URL` - PostgreSQL connection string (required)
- `JWT_SECRET` - Secret for JWT token signing (required in production)
- `SESSION_SECRET` - Express session secret

### Notable NPM Packages
- `drizzle-orm` / `drizzle-kit` - Database ORM and migrations
- `@tanstack/react-query` - Server state management
- `framer-motion` - Animations
- `passport` / `passport-local` - Authentication
- `bcrypt` - Password hashing
- `jsonwebtoken` - JWT handling for mobile auth
- `express-session` - Session management
- `multer` - Multipart file upload handling (audio uploads)

### Audio/Voice Recording
- **Web**: Browser MediaRecorder API with pause/resume support
- **Mobile**: expo-av with pause/resume support
- **Upload**: Multer handles multipart audio file uploads to `uploads/audio/`
- **Flow**: Record -> Save/Discard -> Transcribe -> Store raw + edited transcripts
- **Schema**: `recordings` table stores `rawTranscription` (immutable) and `transcription` (editable)

### API Endpoints (CR001)
- `POST /api/audio/upload` - Upload audio files (multipart form)
- `POST /api/transcription/process` - Transcribe audio by recordingId or raw audioData
- `GET /api/entries` - List all entries with raw/edited transcription views
- `PUT /api/entries/:id` - Update entry title, tags, edited transcription
- `GET /api/export/txt?view=raw|edited` - Export transcripts as plain text
- `GET /api/export/markdown?view=raw|edited` - Export transcripts as Markdown
- `GET /api/export/json` - Export all data as JSON
- `GET /api/export/zip` - ZIP archive with audio files + raw/edited transcripts per entry
- `GET /api/export/pdf` - Formatted PDF legacy book

### Offline Support (Phase 3 - CR001)
- **Web**: IndexedDB-based offline queue stores audio as base64 when offline or transcription fails
- **Mobile**: expo-file-system persists audio files to documentDirectory, metadata queued in SecureStore
- **Sync**: Auto-sync on connectivity change + 30s polling interval; never deletes unsynced recordings on transient failures
- **UI**: SyncStatus component in dashboard/session headers shows offline/syncing/synced states with pending count

### Mobile Screens (Phase 5 - CR001)
- **AuthScreen**: Sign in/sign up with email/password
- **ProfileSetupScreen**: 3-step profile wizard
- **DashboardScreen**: 12-chapter journey overview with progress, nav to Entries/Export/Settings
- **SessionScreen**: Audio recording with pause/resume, transcription, follow-up questions
- **SettingsScreen**: AI provider configuration
- **EntriesScreen**: Browse/search entries, raw/edited toggle, inline editing, audio playback with auth
- **ExportScreen**: Download TXT/Markdown/JSON/ZIP via iOS Share sheet (AirDrop, Files, iCloud)

### Apple Assets (Phase 5 - CR001)
- **Favicon**: Custom SVG at `client/public/favicon.svg` (journal book + mic badge)
- **Apple Touch Icon**: `client/public/apple-touch-icon.png` (180x180)
- **App Icons**: `mobile/assets/icons/icon-{size}x{size}.png` — sizes 20–1024px
- **Splash Screens**: `mobile/assets/splash/splash-{device}.png` — iPhone SE/14/Pro Max, iPad
- **Generation Script**: `scripts/generate-apple-assets.ts` using `sharp`

### Mobile-Specific Dependencies
- `expo-av` - Audio recording and playback
- `expo-secure-store` - Secure credential storage
- `expo-file-system` - Local audio file persistence for offline queue + export downloads
- `@react-native-community/netinfo` - Connectivity detection for auto-sync
- `expo-in-app-purchases` - Monetization capability
- `sharp` - Apple asset generation (dev dependency)