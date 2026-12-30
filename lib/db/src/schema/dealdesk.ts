import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

// ── Prospects ────────────────────────────────────────────────────────────────
export const prospects = pgTable("prospects", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  fullName: text("full_name").notNull(),
  title: text("title"),
  company: text("company"),
  companyDomain: text("company_domain"),
  linkedInUrl: text("linkedin_url"),
  photoUrl: text("photo_url"),
  customerProfileText: text("customer_profile_text"),
  enrichedData: jsonb("enriched_data"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertProspectSchema = createInsertSchema(prospects).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertProspect = z.infer<typeof insertProspectSchema>;
export type Prospect = typeof prospects.$inferSelect;

// ── Product Contexts ─────────────────────────────────────────────────────────
export const productContexts = pgTable("product_contexts", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  productName: text("product_name").notNull(),
  oneLiner: text("one_liner"),
  features: jsonb("features"),
  pricing: jsonb("pricing"),
  faqDocs: text("faq_docs"),
  competitorMatrix: jsonb("competitor_matrix"),
  caseStudies: jsonb("case_studies"),
  technicalDocs: text("technical_docs"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertProductContextSchema = createInsertSchema(productContexts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertProductContext = z.infer<typeof insertProductContextSchema>;
export type ProductContext = typeof productContexts.$inferSelect;

// ── Battle Cards ─────────────────────────────────────────────────────────────
export const battleCards = pgTable("battle_cards", {
  id: serial("id").primaryKey(),
  prospectId: integer("prospect_id").notNull().references(() => prospects.id, { onDelete: "cascade" }),
  productContextId: integer("product_context_id").references(() => productContexts.id),
  callType: text("call_type").notNull().default("discovery"),
  goals: jsonb("goals"),
  expectedObjections: jsonb("expected_objections"),
  talkingPoints: jsonb("talking_points"),
  qualifyingQuestions: jsonb("qualifying_questions"),
  competitorPositioning: jsonb("competitor_positioning"),
  customNotes: text("custom_notes"),
  isActive: boolean("is_active").default(false).notNull(),
  generatedAt: timestamp("generated_at"),
  lastUsedAt: timestamp("last_used_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertBattleCardSchema = createInsertSchema(battleCards).omit({
  id: true,
  createdAt: true,
});
export type InsertBattleCard = z.infer<typeof insertBattleCardSchema>;
export type BattleCard = typeof battleCards.$inferSelect;

// ── Calls ────────────────────────────────────────────────────────────────────
export const calls = pgTable("calls", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  prospectId: integer("prospect_id").references(() => prospects.id),
  battleCardId: integer("battle_card_id").references(() => battleCards.id),
  startedAt: timestamp("started_at"),
  endedAt: timestamp("ended_at"),
  durationSec: integer("duration_sec"),
  callType: text("call_type"),
  captureMethod: text("capture_method"),
  recordingUrl: text("recording_url"),
  transcriptText: text("transcript_text"),
  transcriptDiarized: jsonb("transcript_diarized"),
  liveCoachingShown: jsonb("live_coaching_shown"),
  status: text("status").notNull().default("scheduled"),
  scheduledAt: timestamp("scheduled_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertCallSchema = createInsertSchema(calls).omit({
  id: true,
  createdAt: true,
});
export type InsertCall = z.infer<typeof insertCallSchema>;
export type Call = typeof calls.$inferSelect;

// ── Post-Call Summaries ──────────────────────────────────────────────────────
export const postCallSummaries = pgTable("post_call_summaries", {
  id: serial("id").primaryKey(),
  callId: integer("call_id").notNull().references(() => calls.id, { onDelete: "cascade" }),
  oneLineVerdict: text("one_line_verdict"),
  sentiment: text("sentiment"),
  meddicFill: jsonb("meddic_fill"),
  spinUsage: jsonb("spin_usage"),
  actionItems: jsonb("action_items"),
  nextSteps: text("next_steps"),
  riskFactors: jsonb("risk_factors"),
  generatedAt: timestamp("generated_at").defaultNow().notNull(),
});

export const insertPostCallSummarySchema = createInsertSchema(postCallSummaries).omit({
  id: true,
  generatedAt: true,
});
export type InsertPostCallSummary = z.infer<typeof insertPostCallSummarySchema>;
export type PostCallSummary = typeof postCallSummaries.$inferSelect;

// ── Device Sessions ──────────────────────────────────────────────────────────
export const deviceSessions = pgTable("device_sessions", {
  id: serial("id").primaryKey(),
  userId: text("user_id").notNull(),
  deviceId: text("device_id").notNull(),
  deviceName: text("device_name"),
  lastSeenAt: timestamp("last_seen_at").defaultNow().notNull(),
  appVersion: text("app_version"),
});

export const insertDeviceSessionSchema = createInsertSchema(deviceSessions).omit({
  id: true,
});
export type InsertDeviceSession = z.infer<typeof insertDeviceSessionSchema>;
export type DeviceSession = typeof deviceSessions.$inferSelect;
