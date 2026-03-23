import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { scProgramsTable, insertScProgramSchema } from "@workspace/db/schema";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/sc-programs", async (_req, res) => {
  try {
    const rows = await db.select().from(scProgramsTable).orderBy(scProgramsTable.createdAt);
    res.json(rows);
  } catch {
    res.status(500).json({ error: "Failed to fetch programs" });
  }
});

router.post("/sc-programs", async (req, res) => {
  try {
    const data = insertScProgramSchema.parse(req.body);
    const [row] = await db.insert(scProgramsTable).values(data).returning();
    res.status(201).json(row);
  } catch {
    res.status(400).json({ error: "Invalid data" });
  }
});

router.put("/sc-programs/:id", async (req, res) => {
  try {
    const data = insertScProgramSchema.parse(req.body);
    const [row] = await db.update(scProgramsTable).set(data).where(eq(scProgramsTable.id, Number(req.params.id))).returning();
    if (!row) return res.status(404).json({ error: "Not found" });
    res.json(row);
  } catch {
    res.status(400).json({ error: "Invalid data" });
  }
});

router.delete("/sc-programs/:id", async (req, res) => {
  try {
    await db.delete(scProgramsTable).where(eq(scProgramsTable.id, Number(req.params.id)));
    res.status(204).send();
  } catch {
    res.status(500).json({ error: "Failed to delete" });
  }
});

export default router;
