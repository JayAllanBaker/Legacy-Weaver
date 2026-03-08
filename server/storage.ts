import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";
import { eq, and, desc } from "drizzle-orm";
import * as schema from "@shared/schema";
import type {
  User, InsertUser,
  Profile, InsertProfile,
  LLMSettings, InsertLLMSettings,
  WeekProgress, InsertWeekProgress,
  Recording, InsertRecording,
  Media, InsertMedia,
  FamilyMember, InsertFamilyMember,
  Comment, InsertComment,
} from "@shared/schema";

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

const db = drizzle(pool, { schema });

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Profile operations
  getProfile(userId: string): Promise<Profile | undefined>;
  createProfile(profile: InsertProfile): Promise<Profile>;
  updateProfile(userId: string, profile: Partial<InsertProfile>): Promise<Profile | undefined>;
  
  // LLM Settings operations
  getLLMSettings(userId: string): Promise<LLMSettings | undefined>;
  upsertLLMSettings(settings: InsertLLMSettings): Promise<LLMSettings>;
  
  // Week Progress operations
  getWeekProgress(userId: string): Promise<WeekProgress[]>;
  updateWeekProgress(userId: string, weekId: number, isCompleted: boolean): Promise<WeekProgress>;
  
  // Recording operations
  getAllRecordings(userId: string): Promise<Recording[]>;
  getRecordingsByWeek(userId: string, weekId: number): Promise<Recording[]>;
  createRecording(recording: InsertRecording): Promise<Recording>;
  updateRecording(id: number, userId: string, data: Partial<InsertRecording>): Promise<Recording | undefined>;
  setRawTranscription(id: number, userId: string, text: string): Promise<Recording | undefined>;
  deleteRecording(id: number, userId: string): Promise<boolean>;
  
  // Media operations
  getAllMedia(userId: string): Promise<Media[]>;
  getMediaByWeek(userId: string, weekId: number): Promise<Media[]>;
  createMedia(media: InsertMedia): Promise<Media>;
  
  // Family Member operations
  getFamilyMembers(legacyOwnerId: string): Promise<FamilyMember[]>;
  createFamilyMember(member: InsertFamilyMember): Promise<FamilyMember>;
  updateFamilyMemberStatus(id: number, status: string): Promise<FamilyMember | undefined>;
  deleteFamilyMember(id: number): Promise<void>;
  
  // Comment operations
  getCommentsByChapter(legacyOwnerId: string, chapterId: number): Promise<Comment[]>;
  createComment(comment: InsertComment): Promise<Comment>;
  deleteComment(id: number): Promise<void>;
}

export class PostgresStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(schema.users).where(eq(schema.users.id, id)).limit(1);
    return user;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(schema.users).where(eq(schema.users.email, email)).limit(1);
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(schema.users).values(insertUser).returning();
    return user;
  }

  // Profile operations
  async getProfile(userId: string): Promise<Profile | undefined> {
    const [profile] = await db.select().from(schema.profiles).where(eq(schema.profiles.userId, userId)).limit(1);
    return profile;
  }

  async createProfile(profile: InsertProfile): Promise<Profile> {
    const [newProfile] = await db.insert(schema.profiles).values(profile).returning();
    return newProfile;
  }

  async updateProfile(userId: string, profileData: Partial<InsertProfile>): Promise<Profile | undefined> {
    const [updated] = await db
      .update(schema.profiles)
      .set({ ...profileData, updatedAt: new Date() })
      .where(eq(schema.profiles.userId, userId))
      .returning();
    return updated;
  }

  // LLM Settings operations
  async getLLMSettings(userId: string): Promise<LLMSettings | undefined> {
    const [settings] = await db.select().from(schema.llmSettings).where(eq(schema.llmSettings.userId, userId)).limit(1);
    return settings;
  }

  async upsertLLMSettings(settings: InsertLLMSettings): Promise<LLMSettings> {
    const existing = await this.getLLMSettings(settings.userId);
    
    if (existing) {
      const [updated] = await db
        .update(schema.llmSettings)
        .set({ ...settings, updatedAt: new Date() })
        .where(eq(schema.llmSettings.userId, settings.userId))
        .returning();
      return updated;
    } else {
      const [created] = await db.insert(schema.llmSettings).values(settings).returning();
      return created;
    }
  }

  // Week Progress operations
  async getWeekProgress(userId: string): Promise<WeekProgress[]> {
    return await db.select().from(schema.weekProgress).where(eq(schema.weekProgress.userId, userId));
  }

  async updateWeekProgress(userId: string, weekId: number, isCompleted: boolean): Promise<WeekProgress> {
    const existing = await db
      .select()
      .from(schema.weekProgress)
      .where(and(eq(schema.weekProgress.userId, userId), eq(schema.weekProgress.weekId, weekId)))
      .limit(1);

    if (existing.length > 0) {
      const [updated] = await db
        .update(schema.weekProgress)
        .set({ isCompleted, completedAt: isCompleted ? new Date() : null })
        .where(and(eq(schema.weekProgress.userId, userId), eq(schema.weekProgress.weekId, weekId)))
        .returning();
      return updated;
    } else {
      const [created] = await db
        .insert(schema.weekProgress)
        .values({ userId, weekId, isCompleted, completedAt: isCompleted ? new Date() : null })
        .returning();
      return created;
    }
  }

  // Recording operations
  async getAllRecordings(userId: string): Promise<Recording[]> {
    return await db
      .select()
      .from(schema.recordings)
      .where(eq(schema.recordings.userId, userId))
      .orderBy(schema.recordings.weekId, schema.recordings.promptIndex, desc(schema.recordings.createdAt));
  }

  async getRecordingsByWeek(userId: string, weekId: number): Promise<Recording[]> {
    return await db
      .select()
      .from(schema.recordings)
      .where(and(eq(schema.recordings.userId, userId), eq(schema.recordings.weekId, weekId)))
      .orderBy(desc(schema.recordings.createdAt));
  }

  async createRecording(recording: InsertRecording): Promise<Recording> {
    const values = {
      ...recording,
      rawTranscription: recording.transcription || null,
    };
    const [newRecording] = await db.insert(schema.recordings).values(values).returning();
    return newRecording;
  }

  async updateRecording(id: number, userId: string, data: Partial<InsertRecording>): Promise<Recording | undefined> {
    const { rawTranscription, ...safeData } = data as any;
    const [updated] = await db
      .update(schema.recordings)
      .set(safeData)
      .where(and(eq(schema.recordings.id, id), eq(schema.recordings.userId, userId)))
      .returning();
    return updated;
  }

  async setRawTranscription(id: number, userId: string, text: string): Promise<Recording | undefined> {
    const [existing] = await db.select().from(schema.recordings)
      .where(and(eq(schema.recordings.id, id), eq(schema.recordings.userId, userId)))
      .limit(1);
    if (!existing || existing.rawTranscription) return existing;
    const [updated] = await db
      .update(schema.recordings)
      .set({ rawTranscription: text })
      .where(and(eq(schema.recordings.id, id), eq(schema.recordings.userId, userId)))
      .returning();
    return updated;
  }

  async deleteRecording(id: number, userId: string): Promise<boolean> {
    const result = await db
      .delete(schema.recordings)
      .where(and(eq(schema.recordings.id, id), eq(schema.recordings.userId, userId)))
      .returning();
    return result.length > 0;
  }

  // Media operations
  async getAllMedia(userId: string): Promise<Media[]> {
    return await db
      .select()
      .from(schema.media)
      .where(eq(schema.media.userId, userId))
      .orderBy(desc(schema.media.createdAt));
  }

  async getMediaByWeek(userId: string, weekId: number): Promise<Media[]> {
    return await db
      .select()
      .from(schema.media)
      .where(and(eq(schema.media.userId, userId), eq(schema.media.weekId, weekId)))
      .orderBy(desc(schema.media.createdAt));
  }

  async createMedia(media: InsertMedia): Promise<Media> {
    const [newMedia] = await db.insert(schema.media).values(media).returning();
    return newMedia;
  }

  // Family Member operations
  async getFamilyMembers(legacyOwnerId: string): Promise<FamilyMember[]> {
    return await db
      .select()
      .from(schema.familyMembers)
      .where(eq(schema.familyMembers.legacyOwnerId, legacyOwnerId))
      .orderBy(desc(schema.familyMembers.invitedAt));
  }

  async createFamilyMember(member: InsertFamilyMember): Promise<FamilyMember> {
    const [newMember] = await db.insert(schema.familyMembers).values(member).returning();
    return newMember;
  }

  async updateFamilyMemberStatus(id: number, status: string): Promise<FamilyMember | undefined> {
    const [updated] = await db
      .update(schema.familyMembers)
      .set({ status, acceptedAt: status === "accepted" ? new Date() : null })
      .where(eq(schema.familyMembers.id, id))
      .returning();
    return updated;
  }

  async deleteFamilyMember(id: number): Promise<void> {
    await db.delete(schema.familyMembers).where(eq(schema.familyMembers.id, id));
  }

  // Comment operations
  async getCommentsByChapter(legacyOwnerId: string, chapterId: number): Promise<Comment[]> {
    return await db
      .select()
      .from(schema.comments)
      .where(and(eq(schema.comments.legacyOwnerId, legacyOwnerId), eq(schema.comments.chapterId, chapterId)))
      .orderBy(desc(schema.comments.createdAt));
  }

  async createComment(comment: InsertComment): Promise<Comment> {
    const [newComment] = await db.insert(schema.comments).values(comment).returning();
    return newComment;
  }

  async deleteComment(id: number): Promise<void> {
    await db.delete(schema.comments).where(eq(schema.comments.id, id));
  }
}

export const storage = new PostgresStorage();
