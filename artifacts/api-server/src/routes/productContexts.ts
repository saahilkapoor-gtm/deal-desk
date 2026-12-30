import { Router } from "express";
import { db } from "@workspace/db";
import { productContexts } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";
import {
  CreateProductContextBody,
  UpdateProductContextBody,
  GetProductContextParams,
  UpdateProductContextParams,
  DeleteProductContextParams,
} from "@workspace/api-zod";
import { requireAuth, getUserId } from "../middlewares/auth";

const router = Router();

router.get("/product-contexts", requireAuth, async (req, res) => {
  try {
    const userId = getUserId(req);
    const contexts = await db
      .select()
      .from(productContexts)
      .where(eq(productContexts.userId, userId))
      .orderBy(desc(productContexts.updatedAt));

    res.json({
      productContexts: contexts.map((c) => ({
        ...c,
        createdAt: c.createdAt.toISOString(),
        updatedAt: c.updatedAt.toISOString(),
      })),
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/product-contexts", requireAuth, async (req, res) => {
  try {
    const body = CreateProductContextBody.parse(req.body);
    const userId = getUserId(req);

    const [context] = await db
      .insert(productContexts)
      .values({ ...body, userId })
      .returning();

    res.status(201).json({
      ...context,
      createdAt: context.createdAt.toISOString(),
      updatedAt: context.updatedAt.toISOString(),
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/product-contexts/:id", requireAuth, async (req, res) => {
  try {
    const { id } = GetProductContextParams.parse({ id: Number(req.params.id) });
    const userId = getUserId(req);

    const [context] = await db
      .select()
      .from(productContexts)
      .where(and(eq(productContexts.id, id), eq(productContexts.userId, userId)));

    if (!context) {
      res.status(404).json({ error: "Product context not found" });
      return;
    }

    res.json({
      ...context,
      createdAt: context.createdAt.toISOString(),
      updatedAt: context.updatedAt.toISOString(),
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.put("/product-contexts/:id", requireAuth, async (req, res) => {
  try {
    const { id } = UpdateProductContextParams.parse({ id: Number(req.params.id) });
    const body = UpdateProductContextBody.parse(req.body);
    const userId = getUserId(req);

    const [updated] = await db
      .update(productContexts)
      .set({ ...body, updatedAt: new Date() })
      .where(and(eq(productContexts.id, id), eq(productContexts.userId, userId)))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Product context not found" });
      return;
    }

    res.json({
      ...updated,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.delete("/product-contexts/:id", requireAuth, async (req, res) => {
  try {
    const { id } = DeleteProductContextParams.parse({ id: Number(req.params.id) });
    const userId = getUserId(req);

    await db
      .delete(productContexts)
      .where(and(eq(productContexts.id, id), eq(productContexts.userId, userId)));

    res.status(204).send();
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
