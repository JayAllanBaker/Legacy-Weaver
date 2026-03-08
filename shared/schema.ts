import { sql } from "drizzle-orm";
import { pgTable, text, varchar, serial, integer, timestamp, boolean, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Users table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

// User profiles table
export const profiles = pgTable("profiles", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  firstName: text("first_name").notNull(),
  lastName: text("last_name"),
  nickname: text("nickname"),
  dateOfBirth: text("date_of_birth"),
  placeOfBirth: text("place_of_birth"),
  avatarUrl: text("avatar_url"),
  spouseName: text("spouse_name"),
  anniversary: text("anniversary"),
  children: jsonb("children").$type<Array<{ name: string; birthDate?: string }>>(),
  writingGoal: text("writing_goal"),
  focusTopics: text("focus_topics"),
  tone: text("tone"),
  enhancementPrompt: text("enhancement_prompt"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertProfileSchema = createInsertSchema(profiles).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertProfile = z.infer<typeof insertProfileSchema>;
export type Profile = typeof profiles.$inferSelect;

// LLM Settings table - separate configs for Chat and Transcription
export const llmSettings = pgTable("llm_settings", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }).unique(),
  
  // Chat Completion settings (for follow-up questions)
  chatProvider: text("chat_provider").notNull().default("openai"),
  chatModel: text("chat_model").notNull().default("gpt-4o"),
  chatApiKey: text("chat_api_key"),
  chatEndpoint: text("chat_endpoint"),
  chatDeploymentName: text("chat_deployment_name"),
  chatApiVersion: text("chat_api_version").default("2024-12-01-preview"),
  chatCustomHeaders: jsonb("chat_custom_headers").$type<Record<string, string>>(),
  chatMaxTokens: integer("chat_max_tokens"),
  chatTemperature: text("chat_temperature"),
  
  // Transcription settings (for Whisper/STT)
  transcriptionProvider: text("transcription_provider").notNull().default("openai"),
  transcriptionModel: text("transcription_model"),
  transcriptionApiKey: text("transcription_api_key"),
  transcriptionEndpoint: text("transcription_endpoint"),
  transcriptionDeploymentName: text("transcription_deployment_name"),
  transcriptionApiVersion: text("transcription_api_version").default("2024-12-01-preview"),
  transcriptionCustomHeaders: jsonb("transcription_custom_headers").$type<Record<string, string>>(),
  
  // Feature toggles
  autoTranscribe: boolean("auto_transcribe").notNull().default(true),
  aiInterviewer: boolean("ai_interviewer").notNull().default(true),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  
  // Legacy fields (kept for backward compatibility)
  provider: text("provider"),
  model: text("model"),
  apiKey: text("api_key"),
  customEndpoint: text("custom_endpoint"),
  azureDeploymentName: text("azure_deployment_name"),
  azureWhisperDeploymentName: text("azure_whisper_deployment_name"),
  azureApiVersion: text("azure_api_version"),
});

export const insertLLMSettingsSchema = createInsertSchema(llmSettings).omit({
  id: true,
  updatedAt: true,
});
export type InsertLLMSettings = z.infer<typeof insertLLMSettingsSchema>;
export type LLMSettings = typeof llmSettings.$inferSelect;

// Week progress table
export const weekProgress = pgTable("week_progress", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  weekId: integer("week_id").notNull(),
  isCompleted: boolean("is_completed").notNull().default(false),
  completedAt: timestamp("completed_at"),
});

export const insertWeekProgressSchema = createInsertSchema(weekProgress).omit({
  id: true,
});
export type InsertWeekProgress = z.infer<typeof insertWeekProgressSchema>;
export type WeekProgress = typeof weekProgress.$inferSelect;

// Recordings/Transcriptions table
export const recordings = pgTable("recordings", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  weekId: integer("week_id").notNull(),
  promptIndex: integer("prompt_index").notNull(),
  promptText: text("prompt_text").notNull(),
  transcription: text("transcription"),
  rawTranscription: text("raw_transcription"),
  enhancedNarrative: text("enhanced_narrative"),
  audioUrl: text("audio_url"),
  duration: integer("duration"),
  followUpQuestion: text("follow_up_question"),
  title: text("title"),
  tags: text("tags").array(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertRecordingSchema = createInsertSchema(recordings).omit({
  id: true,
  createdAt: true,
});
export type InsertRecording = z.infer<typeof insertRecordingSchema>;
export type Recording = typeof recordings.$inferSelect;

// Media uploads table
export const media = pgTable("media", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  weekId: integer("week_id"),
  promptIndex: integer("prompt_index"),
  fileName: text("file_name").notNull(),
  fileUrl: text("file_url").notNull(),
  fileType: text("file_type").notNull(),
  caption: text("caption"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertMediaSchema = createInsertSchema(media).omit({
  id: true,
  createdAt: true,
});
export type InsertMedia = z.infer<typeof insertMediaSchema>;
export type Media = typeof media.$inferSelect;

// Family members (invited users)
export const familyMembers = pgTable("family_members", {
  id: serial("id").primaryKey(),
  legacyOwnerId: varchar("legacy_owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  email: text("email").notNull(),
  name: text("name"),
  relation: text("relation"),
  status: text("status").notNull().default("pending"),
  invitedAt: timestamp("invited_at").defaultNow().notNull(),
  acceptedAt: timestamp("accepted_at"),
});

export const insertFamilyMemberSchema = createInsertSchema(familyMembers).omit({
  id: true,
  invitedAt: true,
});
export type InsertFamilyMember = z.infer<typeof insertFamilyMemberSchema>;
export type FamilyMember = typeof familyMembers.$inferSelect;

// Comments table
export const comments = pgTable("comments", {
  id: serial("id").primaryKey(),
  legacyOwnerId: varchar("legacy_owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  authorId: varchar("author_id").notNull().references(() => users.id),
  chapterId: integer("chapter_id").notNull(),
  content: text("content").notNull(),
  likes: integer("likes").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertCommentSchema = createInsertSchema(comments).omit({
  id: true,
  likes: true,
  createdAt: true,
});
export type InsertComment = z.infer<typeof insertCommentSchema>;
export type Comment = typeof comments.$inferSelect;
