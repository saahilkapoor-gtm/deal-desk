import { Router, type IRouter } from "express";
import healthRouter from "./health";
import prospectsRouter from "./prospects";
import battleCardsRouter from "./battleCards";
import productContextsRouter from "./productContexts";
import callsRouter from "./calls";
import postCallSummariesRouter from "./postCallSummaries";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(prospectsRouter);
router.use(battleCardsRouter);
router.use(productContextsRouter);
router.use(callsRouter);
router.use(postCallSummariesRouter);
router.use(dashboardRouter);

export default router;
