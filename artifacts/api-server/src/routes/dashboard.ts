import { Router } from "express";
import { db } from "@workspace/db";
import {
  calls,
  prospects,
  battleCards,
  postCallSummaries,
  deviceSessions,
} from "@workspace/db";
import { eq, and, desc, count, avg, gte, sql } from "drizzle-orm";
import { GetDashboardRecentCallsQueryParams } from "@workspace/api-zod";
import { requireAuth, getUserId } from "../middlewares/auth";

const router = Router();

router.get("/dashboard/stats", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [[{ totalProspects }], [{ totalCalls }], [{ callsThisWeek }], [{ battleCardsGenerated }], avgDurationResult, sentimentCounts] = await Promise.all([
      db.select({ totalProspects: count() }).from(prospects).where(eq(prospects.userId, userId)),
      db.select({ totalCalls: count() }).from(calls).where(eq(calls.userId, userId)),
      db
        .select({ callsThisWeek: count() })
        .from(calls)
        .where(and(eq(calls.userId, userId), gte(calls.createdAt, oneWeekAgo))),
      db
        .select({ battleCardsGenerated: count() })
        .from(battleCards)
        .innerJoin(prospects, eq(battleCards.prospectId, prospects.id))
        .where(eq(prospects.userId, userId)),
      db
        .select({ avg: avg(calls.durationSec) })
        .from(calls)
        .where(and(eq(calls.userId, userId), sql`${calls.durationSec} IS NOT NULL`)),
      db
        .select({ sentiment: postCallSummaries.sentiment, cnt: count() })
        .from(postCallSummaries)
        .innerJoin(calls, eq(postCallSummaries.callId, calls.id))
        .where(eq(calls.userId, userId))
        .groupBy(postCallSummaries.sentiment),
    ]);

    const sentimentMap = new Map(
      sentimentCounts.map((s) => [s.sentiment, Number(s.cnt)])
    );

    // Check if any device session has been seen in the last 60 seconds
    const sixtySecondsAgo = new Date(Date.now() - 60 * 1000);
    const activeSessions = await db
      .select()
      .from(deviceSessions)
      .where(
        and(
          eq(deviceSessions.userId, userId),
          gte(deviceSessions.lastSeenAt, sixtySecondsAgo)
        )
      )
      .limit(1);

    res.json({
      totalProspects: Number(totalProspects),
      totalCalls: Number(totalCalls),
      callsThisWeek: Number(callsThisWeek),
      battleCardsGenerated: Number(battleCardsGenerated),
      hotDeals: sentimentMap.get("hot") ?? 0,
      warmDeals: sentimentMap.get("warm") ?? 0,
      coolDeals: sentimentMap.get("cool") ?? 0,
      coldDeals: sentimentMap.get("cold") ?? 0,
      avgCallDurationSec: Math.round(Number(avgDurationResult[0]?.avg ?? 0)),
      isClientConnected: activeSessions.length > 0,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/dashboard/recent-calls", requireAuth, async (req, res) => {
  try {
    const query = GetDashboardRecentCallsQueryParams.parse(req.query);
    const userId = getUserId(req);

    const recentCalls = await db
      .select()
      .from(calls)
      .where(and(eq(calls.userId, userId), sql`${calls.status} != 'scheduled'`))
      .orderBy(desc(calls.createdAt))
      .limit(query.limit);

    const enriched = await Promise.all(
      recentCalls.map(async (call) => {
        let prospect = null;
        if (call.prospectId) {
          const [p] = await db
            .select()
            .from(prospects)
            .where(eq(prospects.id, call.prospectId));
          if (p) {
            prospect = {
              ...p,
              totalCalls: 0,
              lastContactedAt: null,
              createdAt: p.createdAt.toISOString(),
              updatedAt: p.updatedAt.toISOString(),
            };
          }
        }

        let postCallSummary = null;
        const [summary] = await db
          .select()
          .from(postCallSummaries)
          .where(eq(postCallSummaries.callId, call.id));
        if (summary) {
          postCallSummary = {
            ...summary,
            generatedAt: summary.generatedAt.toISOString(),
          };
        }

        return {
          ...call,
          createdAt: call.createdAt.toISOString(),
          startedAt: call.startedAt?.toISOString() ?? null,
          endedAt: call.endedAt?.toISOString() ?? null,
          scheduledAt: call.scheduledAt?.toISOString() ?? null,
          prospect,
          postCallSummary,
        };
      })
    );

    res.json({ calls: enriched });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/dashboard/upcoming-calls", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);

    const upcomingCalls = await db
      .select()
      .from(calls)
      .where(and(eq(calls.userId, userId), eq(calls.status, "scheduled")))
      .orderBy(calls.scheduledAt)
      .limit(10);

    const enriched = await Promise.all(
      upcomingCalls.map(async (call) => {
        let prospect = null;
        if (call.prospectId) {
          const [p] = await db
            .select()
            .from(prospects)
            .where(eq(prospects.id, call.prospectId));
          if (p) {
            prospect = {
              ...p,
              totalCalls: 0,
              lastContactedAt: null,
              createdAt: p.createdAt.toISOString(),
              updatedAt: p.updatedAt.toISOString(),
            };
          }
        }

        let battleCard = null;
        let battleCardStatus: "ready" | "needs_review" | "not_started" = "not_started";
        if (call.battleCardId) {
          const [bc] = await db
            .select()
            .from(battleCards)
            .where(eq(battleCards.id, call.battleCardId));
          if (bc) {
            battleCard = {
              ...bc,
              createdAt: bc.createdAt.toISOString(),
              generatedAt: bc.generatedAt?.toISOString() ?? null,
              lastUsedAt: bc.lastUsedAt?.toISOString() ?? null,
            };
            battleCardStatus = bc.generatedAt ? "ready" : "needs_review";
          }
        } else if (call.prospectId) {
          // Check if there's any battle card for this prospect
          const [bc] = await db
            .select()
            .from(battleCards)
            .where(eq(battleCards.prospectId, call.prospectId))
            .limit(1);
          if (bc) {
            battleCardStatus = bc.generatedAt ? "ready" : "needs_review";
          }
        }

        return {
          id: call.id,
          scheduledAt: call.scheduledAt?.toISOString() ?? null,
          callType: call.callType ?? null,
          status: call.status,
          prospect,
          battleCard,
          battleCardStatus,
        };
      })
    );

    res.json({ calls: enriched });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
