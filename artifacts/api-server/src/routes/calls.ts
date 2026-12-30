import { Router } from "express";
import { db } from "@workspace/db";
import { calls, prospects, battleCards, postCallSummaries } from "@workspace/db";
import { eq, and, desc, count } from "drizzle-orm";
import {
  CreateCallBody,
  UpdateCallBody,
  ListCallsQueryParams,
  GetCallParams,
  UpdateCallParams,
  SummarizeCallParams,
} from "@workspace/api-zod";
import { requireAuth, getUserId } from "../middlewares/auth";
import { anthropic } from "@workspace/integrations-anthropic-ai";

const router = Router();

router.get("/calls", requireAuth, async (req, res) => {
  try {
    const query = ListCallsQueryParams.parse(req.query);
    const userId = getUserId(req);

    const conditions = [eq(calls.userId, userId)];
    if (query.prospectId) {
      conditions.push(eq(calls.prospectId, query.prospectId));
    }

    const allCalls = await db
      .select()
      .from(calls)
      .where(and(...conditions))
      .orderBy(desc(calls.createdAt))
      .limit(query.limit)
      .offset(query.offset);

    const [{ total }] = await db
      .select({ total: count() })
      .from(calls)
      .where(and(...conditions));

    res.json({
      calls: allCalls.map((c) => ({
        ...c,
        createdAt: c.createdAt.toISOString(),
        startedAt: c.startedAt?.toISOString() ?? null,
        endedAt: c.endedAt?.toISOString() ?? null,
        scheduledAt: c.scheduledAt?.toISOString() ?? null,
      })),
      total: Number(total),
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/calls", requireAuth, async (req, res) => {
  try {
    const body = CreateCallBody.parse(req.body);
    const userId = getUserId(req);

    const [call] = await db
      .insert(calls)
      .values({
        ...body,
        userId,
        status: body.status ?? "scheduled",
        scheduledAt: body.scheduledAt ? new Date(body.scheduledAt) : undefined,
      })
      .returning();

    res.status(201).json({
      ...call,
      createdAt: call.createdAt.toISOString(),
      startedAt: call.startedAt?.toISOString() ?? null,
      endedAt: call.endedAt?.toISOString() ?? null,
      scheduledAt: call.scheduledAt?.toISOString() ?? null,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/calls/:id", requireAuth, async (req, res) => {
  try {
    const { id } = GetCallParams.parse({ id: Number(req.params.id) });
    const userId = getUserId(req);

    const [call] = await db
      .select()
      .from(calls)
      .where(and(eq(calls.id, id), eq(calls.userId, userId)));

    if (!call) {
      res.status(404).json({ error: "Call not found" });
      return;
    }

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
      }
    }

    let postCallSummary = null;
    const [summary] = await db
      .select()
      .from(postCallSummaries)
      .where(eq(postCallSummaries.callId, id));
    if (summary) {
      postCallSummary = {
        ...summary,
        generatedAt: summary.generatedAt.toISOString(),
      };
    }

    res.json({
      ...call,
      createdAt: call.createdAt.toISOString(),
      startedAt: call.startedAt?.toISOString() ?? null,
      endedAt: call.endedAt?.toISOString() ?? null,
      scheduledAt: call.scheduledAt?.toISOString() ?? null,
      prospect,
      battleCard,
      postCallSummary,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/calls/:id", requireAuth, async (req, res) => {
  try {
    const { id } = UpdateCallParams.parse({ id: Number(req.params.id) });
    const body = UpdateCallBody.parse(req.body);
    const userId = getUserId(req);

    const [updated] = await db
      .update(calls)
      .set({
        ...body,
        endedAt: body.endedAt ? new Date(body.endedAt) : undefined,
      })
      .where(and(eq(calls.id, id), eq(calls.userId, userId)))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Call not found" });
      return;
    }

    res.json({
      ...updated,
      createdAt: updated.createdAt.toISOString(),
      startedAt: updated.startedAt?.toISOString() ?? null,
      endedAt: updated.endedAt?.toISOString() ?? null,
      scheduledAt: updated.scheduledAt?.toISOString() ?? null,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/calls/:id/summarize", requireAuth, async (req, res) => {
  try {
    const { id } = SummarizeCallParams.parse({ id: Number(req.params.id) });
    const userId = getUserId(req);

    const [call] = await db
      .select()
      .from(calls)
      .where(and(eq(calls.id, id), eq(calls.userId, userId)));

    if (!call) {
      res.status(404).json({ error: "Call not found" });
      return;
    }

    let prospectContext = "";
    if (call.prospectId) {
      const [p] = await db.select().from(prospects).where(eq(prospects.id, call.prospectId));
      if (p) {
        prospectContext = `Prospect: ${p.fullName}, ${p.title ?? ""} at ${p.company ?? "Unknown Company"}\n${p.customerProfileText ?? ""}`;
      }
    }

    const transcript = call.transcriptText ?? "No transcript available";

    const message = await anthropic.messages.create({
      model: "claude-haiku-4-5",
      max_tokens: 8192,
      messages: [
        {
          role: "user",
          content: `You are a sales coach analyzing a completed sales call. Generate a post-call summary.

${prospectContext}

TRANSCRIPT:
${transcript}

Respond with ONLY valid JSON in this exact format:
{
  "oneLineVerdict": "one-sentence summary of the call outcome",
  "sentiment": "hot" | "warm" | "cool" | "cold",
  "meddicFill": {
    "metrics": "...",
    "economicBuyer": "...",
    "decisionCriteria": "...",
    "decisionProcess": "...",
    "identifyPain": "...",
    "champion": "..."
  },
  "spinUsage": {
    "situation": "...",
    "problem": "...",
    "implication": "...",
    "needPayoff": "..."
  },
  "actionItems": [{"owner": "rep", "action": "...", "dueDate": "within 48 hours"}],
  "nextSteps": "Specific recommended next steps",
  "riskFactors": ["risk 1", "risk 2"]
}`,
        },
      ],
    });

    const content = message.content[0];
    let summaryData: Record<string, unknown> = {};
    if (content.type === "text") {
      try {
        summaryData = JSON.parse(content.text);
      } catch {
        summaryData = { oneLineVerdict: content.text, sentiment: "cool" };
      }
    }

    const existing = await db
      .select()
      .from(postCallSummaries)
      .where(eq(postCallSummaries.callId, id));

    let summary;
    if (existing.length > 0) {
      const [updated] = await db
        .update(postCallSummaries)
        .set({ ...summaryData, generatedAt: new Date() })
        .where(eq(postCallSummaries.callId, id))
        .returning();
      summary = updated;
    } else {
      const [created] = await db
        .insert(postCallSummaries)
        .values({ callId: id, ...summaryData })
        .returning();
      summary = created;
    }

    res.json({
      ...summary,
      generatedAt: summary.generatedAt.toISOString(),
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
