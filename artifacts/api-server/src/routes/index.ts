import { Router, type IRouter } from "express";
import healthRouter from "./health";
import sessionsRouter from "./sessions";
import sparringRouter from "./sparring";
import techniquesRouter from "./techniques";
import competitionsRouter from "./competitions";
import focusRouter from "./focus";
import statsRouter from "./stats";

const router: IRouter = Router();

router.use(healthRouter);
router.use(sessionsRouter);
router.use(sparringRouter);
router.use(techniquesRouter);
router.use(competitionsRouter);
router.use(focusRouter);
router.use(statsRouter);

export default router;
