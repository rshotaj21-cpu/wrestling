import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { goalsTable, gratitudeTable, insertGoalSchema, insertGratitudeSchema } from "@workspace/db/schema";
import { eq, sql, desc } from "drizzle-orm";

const router: IRouter = Router();

// Goals
router.get("/goals", async (_req, res) => {
  try {
    const goals = await db.select().from(goalsTable).orderBy(sql`${goalsTable.year} DESC, ${goalsTable.createdAt} ASC`);
    res.json(goals);
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch goals" });
  }
});

router.post("/goals", async (req, res) => {
  try {
    const data = insertGoalSchema.parse(req.body);
    const [goal] = await db.insert(goalsTable).values(data).returning();
    res.status(201).json(goal);
  } catch (e) {
    res.status(400).json({ error: "Invalid data" });
  }
});

router.put("/goals/:id", async (req, res) => {
  try {
    const data = insertGoalSchema.parse(req.body);
    const [goal] = await db.update(goalsTable).set(data).where(eq(goalsTable.id, Number(req.params.id))).returning();
    if (!goal) return res.status(404).json({ error: "Not found" });
    res.json(goal);
  } catch (e) {
    res.status(400).json({ error: "Invalid data" });
  }
});

router.delete("/goals/:id", async (req, res) => {
  try {
    await db.delete(goalsTable).where(eq(goalsTable.id, Number(req.params.id)));
    res.status(204).send();
  } catch (e) {
    res.status(500).json({ error: "Failed to delete" });
  }
});

// Gratitude
router.get("/gratitude", async (_req, res) => {
  try {
    const entries = await db.select().from(gratitudeTable).orderBy(desc(gratitudeTable.date));
    res.json(entries);
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch gratitude" });
  }
});

router.post("/gratitude", async (req, res) => {
  try {
    const data = insertGratitudeSchema.parse(req.body);
    const [entry] = await db.insert(gratitudeTable).values(data).returning();
    res.status(201).json(entry);
  } catch (e) {
    res.status(400).json({ error: "Invalid data" });
  }
});

router.put("/gratitude/:id", async (req, res) => {
  try {
    const data = insertGratitudeSchema.parse(req.body);
    const [entry] = await db.update(gratitudeTable).set(data).where(eq(gratitudeTable.id, Number(req.params.id))).returning();
    if (!entry) return res.status(404).json({ error: "Not found" });
    res.json(entry);
  } catch (e) {
    res.status(400).json({ error: "Invalid data" });
  }
});

router.delete("/gratitude/:id", async (req, res) => {
  try {
    await db.delete(gratitudeTable).where(eq(gratitudeTable.id, Number(req.params.id)));
    res.status(204).send();
  } catch (e) {
    res.status(500).json({ error: "Failed to delete" });
  }
});

export default router;
