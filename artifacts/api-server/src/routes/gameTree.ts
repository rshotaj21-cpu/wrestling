import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { gameTreeTable, insertGameTreeSchema } from "@workspace/db/schema";
import { eq, sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/game-tree", async (_req, res) => {
  try {
    const entries = await db.select().from(gameTreeTable).orderBy(sql`${gameTreeTable.createdAt} ASC`);
    res.json(entries);
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch game tree" });
  }
});

router.post("/game-tree", async (req, res) => {
  try {
    const data = insertGameTreeSchema.parse(req.body);
    const [entry] = await db.insert(gameTreeTable).values(data).returning();
    res.status(201).json(entry);
  } catch (e) {
    res.status(400).json({ error: "Invalid data" });
  }
});

router.put("/game-tree/:id", async (req, res) => {
  try {
    const data = insertGameTreeSchema.parse(req.body);
    const [entry] = await db.update(gameTreeTable).set(data).where(eq(gameTreeTable.id, Number(req.params.id))).returning();
    if (!entry) return res.status(404).json({ error: "Not found" });
    res.json(entry);
  } catch (e) {
    res.status(400).json({ error: "Invalid data" });
  }
});

router.delete("/game-tree/:id", async (req, res) => {
  try {
    await db.delete(gameTreeTable).where(eq(gameTreeTable.id, Number(req.params.id)));
    res.status(204).send();
  } catch (e) {
    res.status(500).json({ error: "Failed to delete" });
  }
});

export default router;
