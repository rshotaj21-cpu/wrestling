import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const scProgramsTable = pgTable("sc_programs", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  durationWeeks: integer("duration_weeks").notNull().default(4),
  isActive: boolean("is_active").notNull().default(false),
  weeklyPlan: text("weekly_plan"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertScProgramSchema = createInsertSchema(scProgramsTable).omit({ id: true, createdAt: true });
export type InsertScProgram = z.infer<typeof insertScProgramSchema>;
export type ScProgram = typeof scProgramsTable.$inferSelect;
