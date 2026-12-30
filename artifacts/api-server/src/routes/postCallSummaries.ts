import { Router } from "express";
import { db } from "@workspace/db";
import { postCallSummaries, calls } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { GetPostCallSummaryParams } from "@workspace/api-zod";
import { requireAuth, getUserId } from "../middlewares/auth";

const router = Router();

router.get("/post-call-summaries/:callId", requireAuth, async (req, res) => {
  try {
    const { callId } = GetPostCallSummaryParams.parse({ callId: Number(req.params.callId) });
    const userId = getUserId(req);

    // Verify call belongs to user
    const [call] = await db
      .select()
      .from(calls)
      .where(and(eq(calls.id, callId), eq(calls.userId, userId)));

    if (!call) {
      res.status(404).json({ error: "Call not found" });
      return;
    }

    const [summary] = await db
      .select()
      .from(postCallSummaries)
      .where(eq(postCallSummaries.callId, callId));

    if (!summary) {
      res.status(404).json({ error: "Summary not found" });
      return;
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
