import { Router } from "express";
import { db } from "@workspace/db";
import { battleCards, prospects, productContexts } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import {
  CreateBattleCardBody,
  UpdateBattleCardBody,
  ListBattleCardsQueryParams,
  GetBattleCardParams,
  UpdateBattleCardParams,
  DeleteBattleCardParams,
  GenerateBattleCardParams,
} from "@workspace/api-zod";
import { requireAuth, getUserId } from "../middlewares/auth";
import { anthropic } from "@workspace/integrations-anthropic-ai";

const router = Router();

router.get("/battle-cards", requireAuth, async (req, res) => {
  try {
    const query = ListBattleCardsQueryParams.parse(req.query);
    const userId = getUserId(req);

    // Validate the prospect belongs to user if filtering by prospectId
    if (query.prospectId) {
      const [prospect] = await db
        .select()
        .from(prospects)
        .where(and(eq(prospects.id, query.prospectId), eq(prospects.userId, userId)));
      if (!prospect) {
        res.status(404).json({ error: "Prospect not found" });
        return;
      }
    }

    const cards = query.prospectId
      ? await db
          .select()
          .from(battleCards)
          .where(eq(battleCards.prospectId, query.prospectId))
          .orderBy(desc(battleCards.createdAt))
      : await db
          .select()
          .from(battleCards)
          .innerJoin(prospects, eq(battleCards.prospectId, prospects.id))
          .where(eq(prospects.userId, userId))
          .orderBy(desc(battleCards.createdAt))
          .then((rows) => rows.map((r) => r.battle_cards));

    res.json({
      battleCards: cards.map((bc) => ({
        ...bc,
        createdAt: bc.createdAt.toISOString(),
        generatedAt: bc.generatedAt?.toISOString() ?? null,
        lastUsedAt: bc.lastUsedAt?.toISOString() ?? null,
      })),
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/battle-cards", requireAuth, async (req, res) => {
  try {
    const body = CreateBattleCardBody.parse(req.body);
    const userId = getUserId(req);

    // Validate prospect belongs to user
    const [prospect] = await db
      .select()
      .from(prospects)
      .where(and(eq(prospects.id, body.prospectId), eq(prospects.userId, userId)));

    if (!prospect) {
      res.status(404).json({ error: "Prospect not found" });
      return;
    }

    const [card] = await db.insert(battleCards).values(body).returning();

    res.status(201).json({
      ...card,
      createdAt: card.createdAt.toISOString(),
      generatedAt: card.generatedAt?.toISOString() ?? null,
      lastUsedAt: card.lastUsedAt?.toISOString() ?? null,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/battle-cards/:id", requireAuth, async (req, res) => {
  try {
    const { id } = GetBattleCardParams.parse({ id: Number(req.params.id) });
    const userId = getUserId(req);

    const [card] = await db
      .select({ battleCards })
      .from(battleCards)
      .innerJoin(prospects, eq(battleCards.prospectId, prospects.id))
      .where(and(eq(battleCards.id, id), eq(prospects.userId, userId)));

    if (!card) {
      res.status(404).json({ error: "Battle card not found" });
      return;
    }

    res.json({
      ...card.battleCards,
      createdAt: card.battleCards.createdAt.toISOString(),
      generatedAt: card.battleCards.generatedAt?.toISOString() ?? null,
      lastUsedAt: card.battleCards.lastUsedAt?.toISOString() ?? null,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/battle-cards/:id", requireAuth, async (req, res) => {
  try {
    const { id } = UpdateBattleCardParams.parse({ id: Number(req.params.id) });
    const body = UpdateBattleCardBody.parse(req.body);
    const userId = getUserId(req);

    // Verify ownership via prospect join
    const [existing] = await db
      .select({ battleCards })
      .from(battleCards)
      .innerJoin(prospects, eq(battleCards.prospectId, prospects.id))
      .where(and(eq(battleCards.id, id), eq(prospects.userId, userId)));

    if (!existing) {
      res.status(404).json({ error: "Battle card not found" });
      return;
    }

    const [updated] = await db
      .update(battleCards)
      .set(body)
      .where(eq(battleCards.id, id))
      .returning();

    res.json({
      ...updated,
      createdAt: updated.createdAt.toISOString(),
      generatedAt: updated.generatedAt?.toISOString() ?? null,
      lastUsedAt: updated.lastUsedAt?.toISOString() ?? null,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/battle-cards/:id", requireAuth, async (req, res) => {
  try {
    const { id } = DeleteBattleCardParams.parse({ id: Number(req.params.id) });
    const userId = getUserId(req);

    const [existing] = await db
      .select({ battleCards })
      .from(battleCards)
      .innerJoin(prospects, eq(battleCards.prospectId, prospects.id))
      .where(and(eq(battleCards.id, id), eq(prospects.userId, userId)));

    if (!existing) {
      res.status(404).json({ error: "Battle card not found" });
      return;
    }

    await db.delete(battleCards).where(eq(battleCards.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/battle-cards/:id/generate", requireAuth, async (req, res) => {
  try {
    const { id } = GenerateBattleCardParams.parse({ id: Number(req.params.id) });
    const userId = getUserId(req);

    const [existing] = await db
      .select({ battleCards, prospects })
      .from(battleCards)
      .innerJoin(prospects, eq(battleCards.prospectId, prospects.id))
      .where(and(eq(battleCards.id, id), eq(prospects.userId, userId)));

    if (!existing) {
      res.status(404).json({ error: "Battle card not found" });
      return;
    }

    const { battleCards: card, prospects: prospect } = existing;

    let productContext = null;
    if (card.productContextId) {
      const [pc] = await db
        .select()
        .from(productContexts)
        .where(eq(productContexts.id, card.productContextId));
      productContext = pc;
    } else {
      // Pick the user's first product context if available
      const [pc] = await db
        .select()
        .from(productContexts)
        .where(eq(productContexts.userId, userId))
        .limit(1);
      productContext = pc;
    }

    const productContextSummary = productContext
      ? `Product: ${productContext.productName}
One-liner: ${productContext.oneLiner ?? ""}
FAQ: ${productContext.faqDocs?.slice(0, 2000) ?? ""}
Technical docs: ${productContext.technicalDocs?.slice(0, 2000) ?? ""}`
      : "No product context available.";

    const goalsText = (card.goals as string[] | null)?.join(", ") ?? "Close the deal";

    const message = await anthropic.messages.create({
      model: "claude-haiku-4-5",
      max_tokens: 8192,
      messages: [
        {
          role: "user",
          content: `You are a senior sales strategist generating a comprehensive battle card for a ${card.callType} call.

PROSPECT:
Name: ${prospect.fullName}
Title: ${prospect.title ?? "Unknown"}
Company: ${prospect.company ?? "Unknown Company"}
Profile: ${prospect.customerProfileText ?? "No profile available."}

PRODUCT CONTEXT:
${productContextSummary}

CALL GOALS: ${goalsText}
CUSTOM NOTES: ${card.customNotes ?? "None"}

Generate a comprehensive battle card. Respond with ONLY valid JSON:
{
  "goals": ["specific goal 1", "specific goal 2", "specific goal 3"],
  "expectedObjections": [
    {
      "objection": "exact objection they might raise",
      "rebuttal": "punchy 2-3 sentence rebuttal that validates first then redirects",
      "sources": ["battle card", "product doc"]
    }
  ],
  "talkingPoints": ["talking point 1", "talking point 2", "talking point 3", "talking point 4"],
  "qualifyingQuestions": ["question 1?", "question 2?", "question 3?", "question 4?"],
  "competitorPositioning": {
    "summary": "our key differentiation",
    "competitors": [{"name": "Competitor", "ourAdvantage": "why we win"}]
  }
}

Make the content punchy, specific to ${prospect.company ?? "this company"}, and actionable. This rep will be on a live call — every word counts.`,
        },
      ],
    });

    const content = message.content[0];
    let generated: Record<string, unknown> = {};
    if (content.type === "text") {
      try {
        generated = JSON.parse(content.text);
      } catch {
        generated = {};
      }
    }

    const [updated] = await db
      .update(battleCards)
      .set({
        ...generated,
        generatedAt: new Date(),
        isActive: true,
      })
      .where(eq(battleCards.id, id))
      .returning();

    res.json({
      ...updated,
      createdAt: updated.createdAt.toISOString(),
      generatedAt: updated.generatedAt?.toISOString() ?? null,
      lastUsedAt: updated.lastUsedAt?.toISOString() ?? null,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
