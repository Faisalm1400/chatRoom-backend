
import { Router } from "express";

import { CallController } from "./call.controller";
import { authMiddleware } from "../../middlewares/auth.middleware";



const router = Router();

router.use(authMiddleware);

router.get("/history", CallController.getHistory);

router.get("/active", CallController.getActiveCalls);

router.get("/:callId", CallController.getCall);

export default router;
