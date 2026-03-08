import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { llmService } from "./llm-service";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import session from "express-session";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import PDFDocument from "pdfkit";
import archiver from "archiver";
import multer from "multer";
import path from "path";
import fs from "fs";
import { insertUserSchema, insertProfileSchema, insertLLMSettingsSchema, insertRecordingSchema, insertMediaSchema, insertFamilyMemberSchema, insertCommentSchema } from "@shared/schema";
import { z } from "zod";

const audioUploadDir = path.join(process.cwd(), "uploads", "audio");
if (!fs.existsSync(audioUploadDir)) {
  fs.mkdirSync(audioUploadDir, { recursive: true });
}

const SAFE_AUDIO_EXT: Record<string, string> = {
  'audio/webm': '.webm',
  'audio/wav': '.wav',
  'audio/mp3': '.mp3',
  'audio/mpeg': '.mp3',
  'audio/mp4': '.m4a',
  'audio/m4a': '.m4a',
  'audio/ogg': '.ogg',
  'audio/x-m4a': '.m4a',
};

const safeAudioStorage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, audioUploadDir),
  filename: (_req, file, cb) => {
    const ext = SAFE_AUDIO_EXT[file.mimetype] || '.webm';
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, uniqueName);
  },
});

const audioUpload = multer({
  storage: safeAudioStorage,
  limits: { fileSize: 50 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (SAFE_AUDIO_EXT[file.mimetype]) {
      cb(null, true);
    } else {
      cb(new Error('Only audio files are allowed'));
    }
  },
});

const JWT_SECRET = process.env.JWT_SECRET || (() => {
  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET environment variable must be set in production");
  }
  return "legacy-jwt-dev-secret-for-development-only";
})();
const JWT_EXPIRES_IN = "7d";

function generateToken(userId: string): string {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

function verifyToken(token: string): { userId: string } | null {
  try {
    return jwt.verify(token, JWT_SECRET) as { userId: string };
  } catch {
    return null;
  }
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Session configuration
  app.use(
    session({
      secret: process.env.SESSION_SECRET || "legacy-app-secret-key-change-in-production",
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: process.env.NODE_ENV === "production",
        maxAge: 1000 * 60 * 60 * 24 * 7, // 1 week
      },
    })
  );

  // Passport configuration
  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new LocalStrategy(
      { usernameField: "email" },
      async (email, password, done) => {
        try {
          const user = await storage.getUserByEmail(email);
          if (!user) {
            return done(null, false, { message: "Invalid email or password" });
          }

          const isValid = await bcrypt.compare(password, user.password);
          if (!isValid) {
            return done(null, false, { message: "Invalid email or password" });
          }

          return done(null, user);
        } catch (error) {
          return done(error);
        }
      }
    )
  );

  passport.serializeUser((user: any, done) => {
    done(null, user.id);
  });

  passport.deserializeUser(async (id: string, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user);
    } catch (error) {
      done(error);
    }
  });

  // Middleware to check authentication (supports both session and JWT)
  const requireAuth = async (req: any, res: any, next: any) => {
    // First check session auth (for web)
    if (req.isAuthenticated()) {
      return next();
    }
    
    // Then check JWT auth (for mobile)
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.substring(7);
      const decoded = verifyToken(token);
      
      if (decoded) {
        const user = await storage.getUser(decoded.userId);
        if (user) {
          req.user = user;
          return next();
        }
      }
    }
    
    res.status(401).json({ error: "Not authenticated" });
  };

  // Auth routes (support both web session and mobile JWT)
  app.post("/api/auth/signup", async (req, res) => {
    try {
      const { email, password } = insertUserSchema.parse(req.body);
      const isMobile = req.headers["x-client-type"] === "mobile";

      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ error: "Email already registered" });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await storage.createUser({ email, password: hashedPassword });

      if (isMobile) {
        // For mobile: return JWT token
        const token = generateToken(user.id);
        res.json({ 
          user: { id: user.id, email: user.email },
          token,
          expiresIn: JWT_EXPIRES_IN
        });
      } else {
        // For web: create session
        req.login(user, (err) => {
          if (err) {
            return res.status(500).json({ error: "Login failed after signup" });
          }
          res.json({ user: { id: user.id, email: user.email } });
        });
      }
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      res.status(500).json({ error: "Signup failed" });
    }
  });

  app.post("/api/auth/login", async (req, res, next) => {
    const isMobile = req.headers["x-client-type"] === "mobile";
    
    passport.authenticate("local", (err: any, user: any, info: any) => {
      if (err) {
        return res.status(500).json({ error: "Login failed" });
      }
      if (!user) {
        return res.status(401).json({ error: info?.message || "Invalid credentials" });
      }
      
      if (isMobile) {
        // For mobile: return JWT token
        const token = generateToken(user.id);
        res.json({ 
          user: { id: user.id, email: user.email },
          token,
          expiresIn: JWT_EXPIRES_IN
        });
      } else {
        // For web: create session
        req.login(user, (loginErr) => {
          if (loginErr) {
            return res.status(500).json({ error: "Login failed" });
          }
          res.json({ user: { id: user.id, email: user.email } });
        });
      }
    })(req, res, next);
  });

  app.post("/api/auth/logout", (req, res) => {
    req.logout(() => {
      res.json({ success: true });
    });
  });
  
  // Token refresh endpoint for mobile
  app.post("/api/auth/refresh", requireAuth, async (req, res) => {
    const user = req.user as any;
    const token = generateToken(user.id);
    res.json({ token, expiresIn: JWT_EXPIRES_IN });
  });

  app.get("/api/auth/me", requireAuth, (req, res) => {
    const user = req.user as any;
    res.json({ user: { id: user.id, email: user.email } });
  });

  // Profile routes
  app.get("/api/profile", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const profile = await storage.getProfile(user.id);
      res.json(profile || null);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch profile" });
    }
  });

  app.post("/api/profile", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const profileData = insertProfileSchema.parse({ ...req.body, userId: user.id });
      const profile = await storage.createProfile(profileData);
      res.json(profile);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      res.status(500).json({ error: "Failed to create profile" });
    }
  });

  app.put("/api/profile", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const profile = await storage.updateProfile(user.id, req.body);
      res.json(profile);
    } catch (error) {
      res.status(500).json({ error: "Failed to update profile" });
    }
  });

  // LLM Settings routes
  app.get("/api/llm-settings", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const settings = await storage.getLLMSettings(user.id);
      res.json(settings || null);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch LLM settings" });
    }
  });

  app.post("/api/llm-settings", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      console.log("[LLM Settings] Received body:", JSON.stringify(req.body, null, 2));
      const settingsData = insertLLMSettingsSchema.parse({ ...req.body, userId: user.id });
      console.log("[LLM Settings] Parsed data:", JSON.stringify(settingsData, null, 2));
      const settings = await storage.upsertLLMSettings(settingsData);
      res.json(settings);
    } catch (error) {
      console.log("[LLM Settings] Error:", error);
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      res.status(500).json({ error: "Failed to save LLM settings" });
    }
  });

  app.post("/api/llm-settings/health-check", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const service = (req.query.service as "chat" | "transcription") || "chat";
      const settings = await storage.getLLMSettings(user.id);
      
      if (!settings) {
        return res.json({ success: false, message: "No LLM settings configured" });
      }
      
      const result = await llmService.healthCheck(settings, service);
      res.json(result);
    } catch (error: any) {
      res.json({ success: false, message: error.message || "Health check failed" });
    }
  });

  // Week Progress routes
  app.get("/api/week-progress", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const progress = await storage.getWeekProgress(user.id);
      res.json(progress);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch week progress" });
    }
  });

  app.put("/api/week-progress/:weekId", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const weekId = parseInt(req.params.weekId);
      const { isCompleted } = req.body;
      const progress = await storage.updateWeekProgress(user.id, weekId, isCompleted);
      res.json(progress);
    } catch (error) {
      res.status(500).json({ error: "Failed to update week progress" });
    }
  });

  // Recording routes
  app.get("/api/recordings", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const recordings = await storage.getAllRecordings(user.id);
      res.json(recordings);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch recordings" });
    }
  });

  app.get("/api/recordings/:weekId", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const weekId = parseInt(req.params.weekId);
      const recordings = await storage.getRecordingsByWeek(user.id, weekId);
      res.json(recordings);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch recordings" });
    }
  });

  app.post("/api/recordings", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const recordingData = insertRecordingSchema.parse({ ...req.body, userId: user.id });
      const recording = await storage.createRecording(recordingData);
      res.json(recording);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      res.status(500).json({ error: "Failed to create recording" });
    }
  });

  app.put("/api/recordings/:id", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const id = parseInt(req.params.id);
      const recording = await storage.updateRecording(id, user.id, req.body);
      if (!recording) {
        return res.status(404).json({ error: "Recording not found or unauthorized" });
      }
      res.json(recording);
    } catch (error) {
      res.status(500).json({ error: "Failed to update recording" });
    }
  });

  app.delete("/api/recordings/:id", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const id = parseInt(req.params.id);
      const deleted = await storage.deleteRecording(id, user.id);
      if (!deleted) {
        return res.status(404).json({ error: "Recording not found or unauthorized" });
      }
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete recording" });
    }
  });

  app.post("/api/recordings/:id/enhance", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const id = parseInt(req.params.id);
      
      const recordings = await storage.getAllRecordings(user.id);
      const recording = recordings.find(r => r.id === id);
      
      if (!recording) {
        return res.status(404).json({ error: "Recording not found" });
      }
      
      if (!recording.transcription) {
        return res.status(400).json({ error: "No transcription to enhance" });
      }

      const [settings, profile] = await Promise.all([
        storage.getLLMSettings(user.id),
        storage.getProfile(user.id),
      ]);

      if (!settings) {
        return res.status(400).json({ error: "LLM settings not configured" });
      }

      const weekThemes: Record<number, string> = {
        1: "The Why and the Basics",
        2: "Childhood Home and Early Memories",
        3: "School and Growing Up",
        4: "Family Stories and Traditions",
        5: "Becoming an Adult",
        6: "Love Story and Marriage",
        7: "Becoming a Dad",
        8: "Work, Calling, and Character",
        9: "Money, Hardship, and Resilience",
        10: "Faith, Beliefs, and Values",
        11: "Health, Aging, and Regrets",
        12: "The Legacy Letter",
      };

      const result = await llmService.enhanceNarrative(
        recording.transcription,
        {
          userName: profile?.firstName || "User",
          promptText: recording.promptText || "",
          weekTheme: weekThemes[recording.weekId] || "Life Story",
          tone: profile?.tone || undefined,
          writingGoal: profile?.writingGoal || undefined,
          enhancementPrompt: profile?.enhancementPrompt || undefined,
        },
        settings
      );

      if (result.error) {
        return res.status(500).json({ error: result.error });
      }

      const updated = await storage.updateRecording(id, user.id, {
        enhancedNarrative: result.narrative,
      });

      res.json({ enhancedNarrative: result.narrative });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Failed to enhance recording" });
    }
  });

  // Media routes
  app.get("/api/media", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const media = await storage.getAllMedia(user.id);
      res.json(media);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch media" });
    }
  });

  app.get("/api/media/:weekId", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const weekId = parseInt(req.params.weekId);
      const media = await storage.getMediaByWeek(user.id, weekId);
      res.json(media);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch media" });
    }
  });

  app.post("/api/media", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const mediaData = insertMediaSchema.parse({ ...req.body, userId: user.id });
      const media = await storage.createMedia(mediaData);
      res.json(media);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      res.status(500).json({ error: "Failed to create media" });
    }
  });

  // Family Member routes
  app.get("/api/family-members", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const members = await storage.getFamilyMembers(user.id);
      res.json(members);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch family members" });
    }
  });

  app.post("/api/family-members", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const memberData = insertFamilyMemberSchema.parse({ ...req.body, legacyOwnerId: user.id });
      const member = await storage.createFamilyMember(memberData);
      res.json(member);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      res.status(500).json({ error: "Failed to invite family member" });
    }
  });

  app.put("/api/family-members/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { status } = req.body;
      const member = await storage.updateFamilyMemberStatus(id, status);
      res.json(member);
    } catch (error) {
      res.status(500).json({ error: "Failed to update family member" });
    }
  });

  app.delete("/api/family-members/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteFamilyMember(id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete family member" });
    }
  });

  // Comment routes
  app.get("/api/comments/:chapterId", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const chapterId = parseInt(req.params.chapterId);
      const comments = await storage.getCommentsByChapter(user.id, chapterId);
      res.json(comments);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch comments" });
    }
  });

  app.post("/api/comments", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const commentData = insertCommentSchema.parse({ ...req.body, authorId: user.id });
      const comment = await storage.createComment(commentData);
      res.json(comment);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      res.status(500).json({ error: "Failed to create comment" });
    }
  });

  app.delete("/api/comments/:id", requireAuth, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteComment(id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete comment" });
    }
  });

  // AI/LLM routes
  app.post("/api/ai/transcribe", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const { audioData } = req.body;
      
      if (!audioData) {
        return res.status(400).json({ error: "Audio data is required" });
      }

      const settings = await storage.getLLMSettings(user.id);
      
      if (!settings || !settings.autoTranscribe) {
        return res.json({ text: "", error: "Auto-transcription is disabled" });
      }

      const result = await llmService.transcribe(audioData, settings);
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: "Transcription failed" });
    }
  });

  app.post("/api/ai/follow-up", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const { prompt, transcription, weekTheme } = req.body;

      if (!prompt || !transcription || !weekTheme) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      const settings = await storage.getLLMSettings(user.id);
      
      if (!settings || !settings.aiInterviewer) {
        return res.json({ question: "", error: "AI interviewer is disabled" });
      }

      const profile = await storage.getProfile(user.id);
      
      const context = {
        userName: profile?.firstName || "User",
        spouseName: profile?.spouseName || undefined,
        children: profile?.children || [],
        weekTheme,
      };

      const result = await llmService.generateFollowUpQuestion(
        prompt,
        transcription,
        context,
        settings
      );
      
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: "Failed to generate follow-up question" });
    }
  });

  // Audio file upload endpoint
  app.post("/api/audio/upload", requireAuth, audioUpload.single('audio'), async (req, res) => {
    try {
      const user = req.user as any;
      const file = req.file;

      if (!file) {
        return res.status(400).json({ error: "No audio file provided" });
      }

      const audioUrl = `/uploads/audio/${file.filename}`;
      const { weekId, promptIndex, promptText, title, tags } = req.body;

      let parsedTags: string[] | null = null;
      if (tags) {
        try {
          parsedTags = JSON.parse(tags);
          if (!Array.isArray(parsedTags)) parsedTags = null;
        } catch { parsedTags = null; }
      }

      const recording = await storage.createRecording({
        userId: user.id,
        weekId: parseInt(weekId) || 1,
        promptIndex: parseInt(promptIndex) || 0,
        promptText: typeof promptText === 'string' ? promptText : "Voice capture",
        audioUrl,
        title: typeof title === 'string' ? title : null,
        tags: parsedTags,
        transcription: null,
        duration: null,
      });

      res.json(recording);
    } catch (error: any) {
      if (error.message === 'Only audio files are allowed') {
        return res.status(400).json({ error: error.message });
      }
      res.status(500).json({ error: "Failed to upload audio" });
    }
  });

  // Transcription processing endpoint
  app.post("/api/transcription/process", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const { recordingId, audioData } = req.body;

      if (!recordingId && !audioData) {
        return res.status(400).json({ error: "Either recordingId or audioData is required" });
      }

      const settings = await storage.getLLMSettings(user.id);
      if (!settings) {
        return res.status(400).json({ error: "LLM settings not configured" });
      }

      let base64Audio = audioData;

      if (recordingId && !audioData) {
        const recordings = await storage.getAllRecordings(user.id);
        const recording = recordings.find(r => r.id === parseInt(recordingId));
        if (!recording) {
          return res.status(404).json({ error: "Recording not found" });
        }
        if (!recording.audioUrl) {
          return res.status(400).json({ error: "Recording has no audio file" });
        }

        const audioPath = path.join(process.cwd(), recording.audioUrl);
        if (!fs.existsSync(audioPath)) {
          return res.status(404).json({ error: "Audio file not found on disk" });
        }
        base64Audio = fs.readFileSync(audioPath).toString('base64');
      }

      const result = await llmService.transcribe(base64Audio, settings);

      if (result.text && recordingId) {
        const rid = parseInt(recordingId);
        await storage.updateRecording(rid, user.id, {
          transcription: result.text,
        });
        await storage.setRawTranscription(rid, user.id, result.text);
      }

      res.json(result);
    } catch (error) {
      res.status(500).json({ error: "Transcription processing failed" });
    }
  });

  // Serve uploaded audio files with ownership check
  app.use("/uploads/audio", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const filename = path.basename(req.path);
      const expectedUrl = `/uploads/audio/${filename}`;

      const recordings = await storage.getAllRecordings(user.id);
      const ownsFile = recordings.some(r => r.audioUrl === expectedUrl);
      if (!ownsFile) {
        return res.status(403).json({ error: "Access denied" });
      }

      const filePath = path.join(audioUploadDir, filename);
      if (fs.existsSync(filePath)) {
        res.set({
          'Content-Disposition': 'attachment',
          'X-Content-Type-Options': 'nosniff',
        });
        res.sendFile(filePath);
      } else {
        res.status(404).json({ error: "File not found" });
      }
    } catch (error) {
      res.status(500).json({ error: "Failed to serve file" });
    }
  });

  // Entries endpoints (aliases for recordings with additional fields)
  app.get("/api/entries", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const recordings = await storage.getAllRecordings(user.id);
      const entries = recordings.map(r => ({
        id: r.id,
        weekId: r.weekId,
        promptIndex: r.promptIndex,
        promptText: r.promptText,
        title: r.title,
        tags: r.tags,
        audioUrl: r.audioUrl,
        rawTranscription: r.rawTranscription,
        editedTranscription: r.transcription,
        enhancedNarrative: r.enhancedNarrative,
        duration: r.duration,
        followUpQuestion: r.followUpQuestion,
        createdAt: r.createdAt,
      }));
      res.json(entries);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch entries" });
    }
  });

  app.put("/api/entries/:id", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const id = parseInt(req.params.id);
      const { title, tags, editedTranscription } = req.body;

      const updateData: any = {};
      if (title !== undefined) updateData.title = title === null ? null : title;
      if (tags !== undefined) updateData.tags = tags === null || (Array.isArray(tags) && tags.length === 0) ? null : tags;
      if (editedTranscription !== undefined) updateData.transcription = editedTranscription === null ? null : editedTranscription;

      const recording = await storage.updateRecording(id, user.id, updateData);
      if (!recording) {
        return res.status(404).json({ error: "Entry not found" });
      }
      res.json(recording);
    } catch (error) {
      res.status(500).json({ error: "Failed to update entry" });
    }
  });

  // Export: TXT
  app.get("/api/export/txt", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const view = (req.query.view as string) || "edited";
      const [profile, recordings] = await Promise.all([
        storage.getProfile(user.id),
        storage.getAllRecordings(user.id),
      ]);
      const name = profile?.firstName || "My";

      const lines: string[] = [];
      lines.push(`${name}'s Legacy`);
      lines.push(`Exported ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}`);
      lines.push("=".repeat(60));
      lines.push("");

      const byWeek = new Map<number, typeof recordings>();
      for (const r of recordings) {
        const arr = byWeek.get(r.weekId) || [];
        arr.push(r);
        byWeek.set(r.weekId, arr);
      }
      for (const weekId of Array.from(byWeek.keys()).sort((a, b) => a - b)) {
        const recs = byWeek.get(weekId)!;
        lines.push(`Week ${weekId}`);
        lines.push("-".repeat(40));
        for (const r of recs) {
          if (r.title) lines.push(`Title: ${r.title}`);
          lines.push(`Prompt: ${r.promptText}`);
          lines.push(`Date: ${new Date(r.createdAt!).toLocaleDateString()}`);
          const text = view === "raw" ? (r.rawTranscription || r.transcription) : (r.transcription || r.rawTranscription);
          lines.push("");
          lines.push(text || "(No transcript)");
          lines.push("");
          if (r.tags && r.tags.length > 0) lines.push(`Tags: ${r.tags.join(", ")}`);
          lines.push("");
        }
        lines.push("");
      }

      const content = lines.join("\n");
      const fileName = `${name}_Legacy_${view}.txt`;
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
      res.send(content);
    } catch (error) {
      res.status(500).json({ error: "Failed to export TXT" });
    }
  });

  // Export: Markdown
  app.get("/api/export/markdown", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const view = (req.query.view as string) || "edited";
      const [profile, recordings] = await Promise.all([
        storage.getProfile(user.id),
        storage.getAllRecordings(user.id),
      ]);
      const name = profile?.firstName || "My";

      const lines: string[] = [];
      lines.push(`# ${name}'s Legacy`);
      lines.push("");
      lines.push(`*Exported ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}*`);
      lines.push("");
      lines.push("---");
      lines.push("");

      const byWeek = new Map<number, typeof recordings>();
      for (const r of recordings) {
        const arr = byWeek.get(r.weekId) || [];
        arr.push(r);
        byWeek.set(r.weekId, arr);
      }
      for (const weekId of Array.from(byWeek.keys()).sort((a, b) => a - b)) {
        const recs = byWeek.get(weekId)!;
        lines.push(`## Week ${weekId}`);
        lines.push("");
        for (const r of recs) {
          const heading = r.title || r.promptText;
          lines.push(`### ${heading}`);
          lines.push("");
          lines.push(`> ${r.promptText}`);
          lines.push("");
          lines.push(`*${new Date(r.createdAt!).toLocaleDateString()}*`);
          lines.push("");
          const text = view === "raw" ? (r.rawTranscription || r.transcription) : (r.transcription || r.rawTranscription);
          lines.push(text || "(No transcript)");
          lines.push("");
          if (r.tags && r.tags.length > 0) {
            lines.push(`**Tags:** ${r.tags.map(t => `\`${t}\``).join(", ")}`);
            lines.push("");
          }
          lines.push("---");
          lines.push("");
        }
      }

      const content = lines.join("\n");
      const fileName = `${name}_Legacy_${view}.md`;
      res.setHeader("Content-Type", "text/markdown; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
      res.send(content);
    } catch (error) {
      res.status(500).json({ error: "Failed to export Markdown" });
    }
  });

  // Export: JSON
  app.get("/api/export/json", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const [profile, recordings, llmSettingsData] = await Promise.all([
        storage.getProfile(user.id),
        storage.getAllRecordings(user.id),
        storage.getLLMSettings(user.id),
      ]);

      const sensitiveHeaderKeys = ["authorization", "x-api-key", "api-key", "x-auth-token", "cookie", "proxy-authorization"];
      const redactHeaders = (headers: Record<string, string> | null | undefined) => {
        if (!headers) return undefined;
        const redacted: Record<string, string> = {};
        for (const [key, value] of Object.entries(headers)) {
          redacted[key] = sensitiveHeaderKeys.includes(key.toLowerCase()) ? "[REDACTED]" : value;
        }
        return redacted;
      };

      const sanitizedLLMSettings = llmSettingsData ? {
        chatProvider: llmSettingsData.chatProvider,
        chatModel: llmSettingsData.chatModel,
        chatEndpoint: llmSettingsData.chatEndpoint,
        chatDeploymentName: llmSettingsData.chatDeploymentName,
        chatApiVersion: llmSettingsData.chatApiVersion,
        chatCustomHeaders: redactHeaders(llmSettingsData.chatCustomHeaders),
        chatMaxTokens: llmSettingsData.chatMaxTokens,
        chatTemperature: llmSettingsData.chatTemperature,
        transcriptionProvider: llmSettingsData.transcriptionProvider,
        transcriptionModel: llmSettingsData.transcriptionModel,
        transcriptionEndpoint: llmSettingsData.transcriptionEndpoint,
        transcriptionDeploymentName: llmSettingsData.transcriptionDeploymentName,
        transcriptionApiVersion: llmSettingsData.transcriptionApiVersion,
        transcriptionCustomHeaders: redactHeaders(llmSettingsData.transcriptionCustomHeaders),
        autoTranscribe: llmSettingsData.autoTranscribe,
        aiInterviewer: llmSettingsData.aiInterviewer,
      } : null;

      const exportData = {
        exportedAt: new Date().toISOString(),
        profile: profile ? {
          firstName: profile.firstName,
          lastName: profile.lastName,
          nickname: profile.nickname,
          dateOfBirth: profile.dateOfBirth,
          placeOfBirth: profile.placeOfBirth,
          spouseName: profile.spouseName,
          anniversary: profile.anniversary,
          children: profile.children,
          writingGoal: profile.writingGoal,
          focusTopics: profile.focusTopics,
          tone: profile.tone,
          enhancementPrompt: profile.enhancementPrompt,
        } : null,
        llmSettings: sanitizedLLMSettings,
        entries: recordings.map(r => ({
          id: r.id,
          weekId: r.weekId,
          promptIndex: r.promptIndex,
          promptText: r.promptText,
          title: r.title,
          tags: r.tags,
          rawTranscription: r.rawTranscription,
          editedTranscription: r.transcription,
          enhancedNarrative: r.enhancedNarrative,
          audioUrl: r.audioUrl,
          duration: r.duration,
          createdAt: r.createdAt,
        })),
      };

      const name = profile?.firstName || "My";
      const fileName = `${name}_Legacy_export.json`;
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
      res.json(exportData);
    } catch (error) {
      res.status(500).json({ error: "Failed to export JSON" });
    }
  });

  // Export: ZIP archive with audio and transcripts
  app.get("/api/export/zip", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const [profile, recordings, llmSettingsData] = await Promise.all([
        storage.getProfile(user.id),
        storage.getAllRecordings(user.id),
        storage.getLLMSettings(user.id),
      ]);
      const name = profile?.firstName || "My";
      const fileName = `${name}_Legacy_archive.zip`;

      res.setHeader("Content-Type", "application/zip");
      res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);

      const archive = archiver("zip", { zlib: { level: 5 } });
      archive.on("error", (err: Error) => {
        if (!res.headersSent) res.status(500).json({ error: "ZIP creation failed" });
      });
      archive.pipe(res);

      const configExport: Record<string, any> = {};
      if (profile) {
        configExport.profile = {
          firstName: profile.firstName,
          lastName: profile.lastName,
          nickname: profile.nickname,
          dateOfBirth: profile.dateOfBirth,
          placeOfBirth: profile.placeOfBirth,
          spouseName: profile.spouseName,
          anniversary: profile.anniversary,
          children: profile.children,
          writingGoal: profile.writingGoal,
          focusTopics: profile.focusTopics,
          tone: profile.tone,
          enhancementPrompt: profile.enhancementPrompt,
        };
      }
      if (llmSettingsData) {
        const sensitiveKeys = ["authorization", "x-api-key", "api-key", "x-auth-token", "cookie", "proxy-authorization"];
        const redact = (h: Record<string, string> | null | undefined) => {
          if (!h) return undefined;
          const r: Record<string, string> = {};
          for (const [k, v] of Object.entries(h)) r[k] = sensitiveKeys.includes(k.toLowerCase()) ? "[REDACTED]" : v;
          return r;
        };
        configExport.llmSettings = {
          chatProvider: llmSettingsData.chatProvider,
          chatModel: llmSettingsData.chatModel,
          chatEndpoint: llmSettingsData.chatEndpoint,
          chatDeploymentName: llmSettingsData.chatDeploymentName,
          chatApiVersion: llmSettingsData.chatApiVersion,
          chatCustomHeaders: redact(llmSettingsData.chatCustomHeaders),
          chatMaxTokens: llmSettingsData.chatMaxTokens,
          chatTemperature: llmSettingsData.chatTemperature,
          transcriptionProvider: llmSettingsData.transcriptionProvider,
          transcriptionModel: llmSettingsData.transcriptionModel,
          transcriptionEndpoint: llmSettingsData.transcriptionEndpoint,
          transcriptionDeploymentName: llmSettingsData.transcriptionDeploymentName,
          transcriptionApiVersion: llmSettingsData.transcriptionApiVersion,
          transcriptionCustomHeaders: redact(llmSettingsData.transcriptionCustomHeaders),
          autoTranscribe: llmSettingsData.autoTranscribe,
          aiInterviewer: llmSettingsData.aiInterviewer,
        };
      }
      if (Object.keys(configExport).length > 0) {
        archive.append(JSON.stringify(configExport, null, 2), { name: "config.json" });
      }

      const byWeek = new Map<number, typeof recordings>();
      for (const r of recordings) {
        const arr = byWeek.get(r.weekId) || [];
        arr.push(r);
        byWeek.set(r.weekId, arr);
      }

      let entryIndex = 0;
      for (const weekId of Array.from(byWeek.keys()).sort((a, b) => a - b)) {
        const recs = byWeek.get(weekId)!;
        const weekDir = `week_${String(weekId).padStart(2, "0")}`;

        for (const r of recs) {
          entryIndex++;
          const entryDir = `${weekDir}/entry_${String(entryIndex).padStart(3, "0")}`;

          if (r.rawTranscription || r.transcription) {
            const rawText = r.rawTranscription || r.transcription || "";
            archive.append(rawText, { name: `${entryDir}/transcript_raw.txt` });
          }

          if (r.transcription) {
            const editedLines = [
              `# ${r.title || r.promptText}`,
              "",
              `> ${r.promptText}`,
              "",
              `*${new Date(r.createdAt!).toLocaleDateString()}*`,
              "",
              r.transcription,
            ];
            if (r.tags && r.tags.length > 0) {
              editedLines.push("", `**Tags:** ${r.tags.join(", ")}`);
            }
            archive.append(editedLines.join("\n"), { name: `${entryDir}/transcript_edited.md` });
          }

          if (r.audioUrl) {
            const audioFileName = path.basename(r.audioUrl);
            const audioPath = path.join(audioUploadDir, audioFileName);
            if (fs.existsSync(audioPath)) {
              const ext = path.extname(audioFileName);
              archive.file(audioPath, { name: `${entryDir}/audio${ext}` });
            }
          }
        }
      }

      await archive.finalize();
    } catch (error) {
      if (!res.headersSent) {
        res.status(500).json({ error: "Failed to create ZIP archive" });
      }
    }
  });

  // PDF Export endpoint
  app.get("/api/export/pdf", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      
      // Fetch all data before sending headers
      const [profile, recordings] = await Promise.all([
        storage.getProfile(user.id),
        storage.getAllRecordings(user.id),
      ]);

      const weekThemes: Record<number, string> = {
        1: "The Why and the Basics",
        2: "Childhood Home and Early Memories",
        3: "School and Growing Up",
        4: "Family Stories and Traditions",
        5: "Becoming an Adult",
        6: "Love Story and Marriage",
        7: "Becoming a Dad",
        8: "Work, Calling, and Character",
        9: "Money, Hardship, and Resilience",
        10: "Faith, Beliefs, and Values",
        11: "Health, Aging, and Regrets",
        12: "The Legacy Letter",
      };

      // Group recordings by week
      const recordingsByWeek = new Map<number, typeof recordings>();
      for (const rec of recordings) {
        if (rec.transcription || rec.enhancedNarrative) {
          const existing = recordingsByWeek.get(rec.weekId) || [];
          existing.push(rec);
          recordingsByWeek.set(rec.weekId, existing);
        }
      }

      // Create PDF document
      const doc = new PDFDocument({
        size: "letter",
        margins: { top: 72, bottom: 72, left: 72, right: 72 },
        info: {
          Title: `${profile?.firstName || "My"} Legacy`,
          Author: `${profile?.firstName || ""} ${profile?.lastName || ""}`.trim(),
        },
      });

      // Set response headers
      const fileName = `${profile?.firstName || "My"}_Legacy_${new Date().toISOString().split("T")[0]}.pdf`;
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);
      
      // Create a promise that resolves when the PDF stream finishes
      const streamFinished = new Promise<void>((resolve, reject) => {
        doc.on("end", resolve);
        doc.on("error", reject);
      });
      
      doc.pipe(res);

      // Title page
      doc.fontSize(36).font("Helvetica-Bold");
      doc.moveDown(6);
      doc.text(`${profile?.firstName || "My"} Legacy`, { align: "center" });
      doc.moveDown(1);
      doc.fontSize(16).font("Helvetica");
      doc.text("A Collection of Life Stories", { align: "center" });
      doc.moveDown(2);
      doc.fontSize(12).font("Helvetica-Oblique");
      doc.text(`Created ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}`, { align: "center" });

      // Chapters
      const sortedWeeks = Array.from(recordingsByWeek.keys()).sort((a, b) => a - b);
      
      for (const weekId of sortedWeeks) {
        const weekRecordings = recordingsByWeek.get(weekId) || [];
        if (weekRecordings.length === 0) continue;

        doc.addPage();

        // Chapter title
        doc.fontSize(12).font("Helvetica-Bold").fillColor("#666666");
        doc.text(`CHAPTER ${weekId}`, { align: "center" });
        doc.moveDown(0.5);
        doc.fontSize(24).font("Helvetica-Bold").fillColor("#000000");
        doc.text(weekThemes[weekId] || `Chapter ${weekId}`, { align: "center" });
        doc.moveDown(1);

        // Decorative line
        const centerX = doc.page.width / 2;
        doc.moveTo(centerX - 50, doc.y).lineTo(centerX + 50, doc.y).stroke("#cccccc");
        doc.moveDown(1.5);

        // Content
        for (let i = 0; i < weekRecordings.length; i++) {
          const rec = weekRecordings[i];
          const content = rec.enhancedNarrative || rec.transcription || "";
          
          if (!content) continue;

          // Check if we need a new page
          if (doc.y > doc.page.height - 150) {
            doc.addPage();
          }

          // Prompt as section header (if exists)
          if (rec.promptText) {
            doc.fontSize(10).font("Helvetica-Oblique").fillColor("#888888");
            doc.text(rec.promptText, { align: "left" });
            doc.moveDown(0.5);
          }

          // Story content
          doc.fontSize(11).font("Helvetica").fillColor("#333333");
          
          // Split into paragraphs and render
          const paragraphs = content.split(/\n\n+/);
          for (let p = 0; p < paragraphs.length; p++) {
            const para = paragraphs[p].trim();
            if (!para) continue;
            
            doc.text(para, {
              align: "justify",
              lineGap: 4,
            });
            doc.moveDown(0.8);
          }

          // Add some space between recordings
          if (i < weekRecordings.length - 1) {
            doc.moveDown(0.5);
          }
        }

        // End of chapter marker
        doc.moveDown(1);
        doc.fontSize(10).font("Helvetica-Oblique").fillColor("#999999");
        doc.text(`— End of Chapter ${weekId} —`, { align: "center" });
      }

      // Final page
      doc.addPage();
      doc.moveDown(8);
      doc.fontSize(14).font("Helvetica-Oblique").fillColor("#666666");
      doc.text("Your story continues...", { align: "center" });
      doc.moveDown(2);
      doc.fontSize(10).font("Helvetica").fillColor("#999999");
      doc.text("Generated with Legacy - Preserving stories for generations to come", { align: "center" });

      doc.end();
      
      // Wait for the stream to finish before returning
      await streamFinished;
    } catch (error: any) {
      console.error("PDF generation error:", error);
      if (!res.headersSent) {
        res.status(500).json({ error: error.message || "Failed to generate PDF" });
      }
    }
  });

  return httpServer;
}
