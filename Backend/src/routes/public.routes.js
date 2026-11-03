import { Router } from "express";
import { PublicController } from "../controllers/public.controller.js";

const router = Router();

// Catálogo público de solo lectura para la Landing Page
router.get("/landing", PublicController.getLandingCatalog);
router.get("/services", PublicController.getLandingCatalog);
router.get("/barbers", PublicController.getLandingCatalog);
router.get("/packages", PublicController.getLandingCatalog);

export default router;
