import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { sessionsTable, sparringTable, competitionsTable, focusTable } from "@workspace/db/schema";
import { eq, gte, lte, and, sql, sum } from "drizzle-orm";

const router: IRouter = Router();

router.get("/stats", async (_req, res) => {
  try {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;

    const startOfYear = `${year}-01-01`;
    const startOfMonth = `${year}-${String(month).padStart(2, "0")}-01`;

    const dayOfWeek = now.getDay();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - dayOfWeek);
    const weekStr = startOfWeek.toISOString().split("T")[0];

    const [totalSessionsResult] = await db.select({ count: sql<number>`count(*)` }).from(sessionsTable);
    const [weekResult] = await db.select({ count: sql<number>`count(*)` }).from(sessionsTable).where(gte(sessionsTable.date, weekStr));
    const [monthResult] = await db.select({ count: sql<number>`count(*)` }).from(sessionsTable).where(gte(sessionsTable.date, startOfMonth));
    const [yearResult] = await db.select({ count: sql<number>`count(*)` }).from(sessionsTable).where(gte(sessionsTable.date, startOfYear));

    const [sparringResult] = await db.select({ total: sum(sparringTable.rounds) }).from(sparringTable);
    const [avgRatingResult] = await db.select({ avg: sql<number>`avg(${sessionsTable.rating})` }).from(sessionsTable);
    const [avgEnduranceResult] = await db.select({ avg: sql<number>`avg(${sparringTable.enduranceRating})` }).from(sparringTable);

    const [upcomingResult] = await db.select({ count: sql<number>`count(*)` }).from(competitionsTable).where(eq(competitionsTable.status, "upcoming"));
    const [totalCompsResult] = await db.select({ count: sql<number>`count(*)` }).from(competitionsTable);
    const [winsResult] = await db.select({ total: sum(competitionsTable.wins) }).from(competitionsTable);
    const [lossesResult] = await db.select({ total: sum(competitionsTable.losses) }).from(competitionsTable);
    const [matchesResult] = await db.select({ total: sum(competitionsTable.totalMatches) }).from(competitionsTable);

    const [focusResult] = await db.select({ count: sql<number>`count(*)` }).from(focusTable);

    res.json({
      totalSessions: Number(totalSessionsResult.count) || 0,
      sessionsThisWeek: Number(weekResult.count) || 0,
      sessionsThisMonth: Number(monthResult.count) || 0,
      sessionsThisYear: Number(yearResult.count) || 0,
      totalSparringRounds: Number(sparringResult.total) || 0,
      avgSessionRating: avgRatingResult.avg ? Number(avgRatingResult.avg) : null,
      avgEnduranceRating: avgEnduranceResult.avg ? Number(avgEnduranceResult.avg) : null,
      upcomingCompetitions: Number(upcomingResult.count) || 0,
      totalCompetitions: Number(totalCompsResult.count) || 0,
      totalCompetitionMatches: Number(matchesResult.total) || 0,
      totalWins: Number(winsResult.total) || 0,
      totalLosses: Number(lossesResult.total) || 0,
      totalFocusSessions: Number(focusResult.count) || 0,
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Failed to fetch stats" });
  }
});

export default router;
