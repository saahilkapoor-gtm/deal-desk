import { Router } from "express";
import { db } from "@workspace/db";
import { prospects, battleCards, calls } from "@workspace/db";
import { eq, and, ilike, desc, count, sql } from "drizzle-orm";
import {
  CreateProspectBody,
  ListProspectsQueryParams,
  UpdateProspectBody,
  GetProspectParams,
  UpdateProspectParams,
  DeleteProspectParams,
} from "@workspace/api-zod";
import { requireAuth, getUserId } from "../middlewares/auth";

const router = Router();

router.get("/prospects", requireAuth, async (req, res) => {
  try {
    const query = ListProspectsQueryParams.parse(req.query);
    const userId = getUserId(req);

    const conditions = [eq(prospects.userId, userId)];
    if (query.search) {
      conditions.push(
        sql`(${prospects.fullName} ILIKE ${`%${query.search}%`} OR ${prospects.company} ILIKE ${`%${query.search}%`})`
      );
    }

    const allProspects = await db
      .select()
      .from(prospects)
      .where(and(...conditions))
      .orderBy(desc(prospects.updatedAt))
      .limit(query.limit)
      .offset(query.offset);

    const [{ total }] = await db
      .select({ total: count() })
      .from(prospects)
      .where(and(...conditions));

    // Enrich with call counts
    const callCounts = await db
      .select({ prospectId: calls.prospectId, cnt: count() })
      .from(calls)
      .where(eq(calls.userId, userId))
      .groupBy(calls.prospectId);

    const callCountMap = new Map(callCounts.map((c) => [c.prospectId, Number(c.cnt)]));

    const enriched = allProspects.map((p) => ({
      ...p,
      totalCalls: callCountMap.get(p.id) ?? 0,
      lastContactedAt: null,
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
    }));

    res.json({ prospects: enriched, total: Number(total) });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/prospects", requireAuth, async (req, res) => {
  try {
    const body = CreateProspectBody.parse(req.body);
    const userId = getUserId(req);

    const [prospect] = await db
      .insert(prospects)
      .values({ ...body, userId })
      .returning();

    res.status(201).json({
      ...prospect,
      totalCalls: 0,
      lastContactedAt: null,
      createdAt: prospect.createdAt.toISOString(),
      updatedAt: prospect.updatedAt.toISOString(),
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/prospects/:id", requireAuth, async (req, res) => {
  try {
    const { id } = GetProspectParams.parse({ id: Number(req.params.id) });
    const userId = getUserId(req);

    const [prospect] = await db
      .select()
      .from(prospects)
      .where(and(eq(prospects.id, id), eq(prospects.userId, userId)));

    if (!prospect) {
      res.status(404).json({ error: "Prospect not found" });
      return;
    }

    const prospectBattleCards = await db
      .select()
      .from(battleCards)
      .where(eq(battleCards.prospectId, id))
      .orderBy(desc(battleCards.createdAt));

    const prospectCalls = await db
      .select()
      .from(calls)
      .where(and(eq(calls.prospectId, id), eq(calls.userId, userId)))
      .orderBy(desc(calls.createdAt))
      .limit(10);

    res.json({
      ...prospect,
      totalCalls: prospectCalls.length,
      lastContactedAt: null,
      createdAt: prospect.createdAt.toISOString(),
      updatedAt: prospect.updatedAt.toISOString(),
      battleCards: prospectBattleCards.map((bc) => ({
        ...bc,
        createdAt: bc.createdAt.toISOString(),
        generatedAt: bc.generatedAt?.toISOString() ?? null,
        lastUsedAt: bc.lastUsedAt?.toISOString() ?? null,
      })),
      calls: prospectCalls.map((c) => ({
        ...c,
        createdAt: c.createdAt.toISOString(),
        startedAt: c.startedAt?.toISOString() ?? null,
        endedAt: c.endedAt?.toISOString() ?? null,
        scheduledAt: c.scheduledAt?.toISOString() ?? null,
      })),
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/prospects/:id", requireAuth, async (req, res) => {
  try {
    const { id } = UpdateProspectParams.parse({ id: Number(req.params.id) });
    const body = UpdateProspectBody.parse(req.body);
    const userId = getUserId(req);

    const [updated] = await db
      .update(prospects)
      .set({ ...body, updatedAt: new Date() })
      .where(and(eq(prospects.id, id), eq(prospects.userId, userId)))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Prospect not found" });
      return;
    }

    res.json({
      ...updated,
      totalCalls: 0,
      lastContactedAt: null,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/prospects/:id", requireAuth, async (req, res) => {
  try {
    const { id } = DeleteProspectParams.parse({ id: Number(req.params.id) });
    const userId = getUserId(req);

    await db
      .delete(prospects)
      .where(and(eq(prospects.id, id), eq(prospects.userId, userId)));

    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
