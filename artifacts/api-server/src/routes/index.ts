import { Router, type IRouter } from "express";
import healthRouter from "./health";
import smartAssignmentRouter from "./smart-assignment";

const router: IRouter = Router();

router.use(healthRouter);
router.use(smartAssignmentRouter);

export default router;
