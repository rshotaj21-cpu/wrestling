import { pgTable, text, serial, integer, date, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const goalsTable = pgTable("goals", {
  id: serial("id").primaryKey(),
  year: integer("year").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  category: text("category").notNull().default("performance"),
  completed: boolean("completed").notNull().default(false),
  targetDate: date("target_date"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const gratitudeTable = pgTable("gratitude", {
  id: serial("id").primaryKey(),
  date: date("date").notNull(),
  entry: text("entry").notNull(),
  mood: integer("mood"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertGoalSchema = createInsertSchema(goalsTable).omit({ id: true, createdAt: true });
export const insertGratitudeSchema = createInsertSchema(gratitudeTable).omit({ id: true, createdAt: true });

export type InsertGoal = z.infer<typeof insertGoalSchema>;
export type InsertGratitude = z.infer<typeof insertGratitudeSchema>;
export type Goal = typeof goalsTable.$inferSelect;
export type Gratitude = typeof gratitudeTable.$inferSelect;
