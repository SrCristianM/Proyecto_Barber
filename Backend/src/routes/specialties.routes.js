import { Router } from "express";
import { SpecialtiesController } from "../controllers/specialties.controller.js";
import { authenticate, optionalAuth } from "../middlewares/auth.middleware.js";
import { authorizePermission } from "../middlewares/rbac.middleware.js";

const router = Router();

// Catálogo de especialidades (Lectura pública / cualquier cliente para agendar)
router.get("/", optionalAuth, SpecialtiesController.getAll);
router.get("/:id", optionalAuth, SpecialtiesController.getById);

// Gestión de especialidades protegida por permisos de barberos
router.post(
  "/",
  authenticate,
  authorizePermission("barberos", "crear"),
  SpecialtiesController.create
);

router.put(
  "/:id",
  authenticate,
  authorizePermission("barberos", "editar"),
  SpecialtiesController.update
);

router.patch(
  "/:id/toggle",
  authenticate,
  authorizePermission("barberos", "activar"),
  SpecialtiesController.toggleStatus
);

router.delete(
  "/:id",
  authenticate,
  authorizePermission("barberos", "eliminar"),
  SpecialtiesController.delete
);

export { router as specialtiesRoutes };
export default router;
