import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { settingsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

const DEFAULT_SETTINGS = { weeklySessionsTarget: 3, monthlySessionGoal: 10, goalType: "monthly" };

router.get("/settings", async (_req, res) => {
  try {
    const rows = await db.select().from(settingsTable);
    if (rows.length === 0) {
      const [row] = await db.insert(settingsTable).values(DEFAULT_SETTINGS).returning();
      return res.json(row);
    }
    res.json(rows[0]);
  } catch (e) {
    res.status(500).json({ error: "Failed to fetch settings" });
  }
});

router.put("/settings", async (req, res) => {
  try {
    const { weeklySessionsTarget, monthlySessionGoal, goalType } = req.body;
    const rows = await db.select().from(settingsTable);
    let row;
    const updates: any = {};
    if (weeklySessionsTarget !== undefined) updates.weeklySessionsTarget = weeklySessionsTarget;
    if (monthlySessionGoal !== undefined) updates.monthlySessionGoal = monthlySessionGoal;
    if (goalType !== undefined) updates.goalType = goalType;

    if (rows.length === 0) {
      [row] = await db.insert(settingsTable).values({ ...DEFAULT_SETTINGS, ...updates }).returning();
    } else {
      [row] = await db.update(settingsTable).set(updates).where(eq(settingsTable.id, rows[0].id)).returning();
    }
    res.json(row);
  } catch (e) {
    res.status(500).json({ error: "Failed to update settings" });
  }
});

export default router;
