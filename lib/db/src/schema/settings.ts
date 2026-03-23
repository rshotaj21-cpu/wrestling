import { pgTable, text, serial, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const settingsTable = pgTable("user_settings", {
  id: serial("id").primaryKey(),
  weeklySessionsTarget: integer("weekly_sessions_target").notNull().default(3),
  monthlySessionGoal: integer("monthly_session_goal").notNull().default(10),
  goalType: text("goal_type").notNull().default("monthly"),
});

export const insertSettingsSchema = createInsertSchema(settingsTable).omit({ id: true });
export type InsertSettings = z.infer<typeof insertSettingsSchema>;
export type Settings = typeof settingsTable.$inferSelect;
