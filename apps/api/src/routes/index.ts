import { Router } from "express";
import { prisma } from "../config/prisma.js";
import { sendSuccess } from "../utils/response.js";
import { adminRouter } from "./admin.routes.js";
import { authRouter } from "./auth.routes.js";
import { bookingRouter } from "./booking.routes.js";
import { eventRouter } from "./event.routes.js";

const router = Router();

router.get("/health", async (_req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  sendSuccess(res, 200, "NOCTURNE API is healthy", {
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

router.use("/auth", authRouter);
router.use("/events", eventRouter);
router.use("/bookings", bookingRouter);
router.use("/admin", adminRouter);

export { router as apiRouter };
