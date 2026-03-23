import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const gameTreeTable = pgTable("game_tree", {
  id: serial("id").primaryKey(),
  primaryTechnique: text("primary_technique").notNull(),
  opponentReaction: text("opponent_reaction").notNull(),
  counter: text("counter").notNull(),
  followUp: text("follow_up"),
  notes: text("notes"),
  category: text("category").notNull().default("offense"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertGameTreeSchema = createInsertSchema(gameTreeTable).omit({ id: true, createdAt: true });
export type InsertGameTree = z.infer<typeof insertGameTreeSchema>;
export type GameTree = typeof gameTreeTable.$inferSelect;
