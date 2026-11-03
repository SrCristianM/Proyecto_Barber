import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, Trash2, Power, ArrowLeft, Loader2, ShieldAlert, Archive, CheckCircle2 } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

export default function UserConflictModal({
  conflict,
  onDeactivate,
  onArchiveDelete,
  onCascadeDelete,
  onClose
}) {
  const [currentView, setCurrentView] = useState("options"); // "options" | "confirm-archive" | "confirm-cascade"
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  if (!conflict || !conflict.user) return null;
  const { user, message } = conflict;

  const handleExecuteArchive = async () => {
    try {
      setIsProcessing(true);
      await onArchiveDelete(user);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExecuteCascade = async () => {
    try {
      setIsProcessing(true);
      await onCascadeDelete(user);
    } finally {
      setIsProcessing(false);
    }
  };

  const modalContent = (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 bg-black/40 backdrop-blur-xs flex items-center justify-center z-[9999] p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isProcessing && onClose) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.93, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.93, y: 15 }}
        transition={{ type: "spring", damping: 25, stiffness: 350 }}
        className="w-full max-w-lg bg-card border border-border rounded-2xl shadow-2xl overflow-hidden my-auto"
      >
        <AnimatePresence mode="wait">
          {currentView === "options" && (
            /* Vista 1: Opciones de Resolución (Desactivar vs Retirar con Historial vs Purgado en Cascada) */
            <motion.div
              key="view-options"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.15 }}
              className="p-6 space-y-4"
            >
              {/* Encabezado */}
              <div className="flex flex-col items-center text-center gap-2.5">
                <div className="w-13 h-13 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500 shadow-inner">
                  <AlertTriangle className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-foreground">Usuario con Historial Asociado</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    ¿Cómo deseas gestionar a esta cuenta en el sistema?
                  </p>
                </div>
              </div>

              {/* Tarjeta Informativa del Usuario */}
              <div className="p-3 bg-muted/40 border border-border rounded-xl flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-foreground text-sm">
                    {user.nombre} {user.apellido}
                  </p>
                  <p className="text-muted-foreground">{user.correo}</p>
                </div>
                <div className="text-right">
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary border border-primary/20">
                    {user.rol || "Usuario"}
                  </span>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    {user.estado === 1 ? "Estado: Activo" : "Estado: Inactivo"}
                  </p>
                </div>
              </div>

              {/* Mensaje de Detalle de Referencias */}
              <p className="text-xs text-muted-foreground leading-relaxed text-center sm:text-left">
                {message ||
                  `El usuario cuenta con ventas, citas o despachos registrados que no pueden dejarse huérfanos sin alterar la contabilidad.`}
              </p>

              {/* Comparativa de Opciones */}
              <div className="space-y-2 text-xs">
                {/* Opción 1: Eliminar y Preservar Historial (Recomendada) */}
                <div className="p-3 bg-blue-500/10 border border-blue-500/25 rounded-xl flex items-start gap-2.5">
                  <Archive className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-foreground">Eliminar Cuenta (Preservar Historial):</span>{" "}
                    <span className="text-muted-foreground">
                      Retira y oculta al usuario de la lista activa y revoca accesos, pero <strong>conserva el 100% de sus ventas y citas en caja</strong>.
                    </span>
                  </div>
                </div>

                {/* Opción 2: Desactivar */}
                <div className="p-3 bg-amber-500/10 border border-amber-500/25 rounded-xl flex items-start gap-2.5">
                  <Power className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-foreground">Desactivar Usuario:</span>{" "}
                    <span className="text-muted-foreground">
                      Bloquea el acceso temporal o definitivo. Sigue apareciendo en la lista con estado "Inactivo".
                    </span>
                  </div>
                </div>

                {/* Opción 3: Cascada */}
                <div className="p-3 bg-destructive/10 border border-destructive/25 rounded-xl flex items-start gap-2.5">
                  <Trash2 className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-foreground">Eliminar de todas formas (Cascada):</span>{" "}
                    <span className="text-muted-foreground">
                      Borra absolutamente todo (usuario + todas sus ventas y citas). Ideal solo para pruebas.
                    </span>
                  </div>
                </div>
              </div>

              {/* Botones de Acción */}
              <div className="space-y-2 pt-2">
                <div className="flex flex-col sm:flex-row gap-2">
                  {/* Botón Principal: Eliminar Preservando Historial */}
                  <button
                    type="button"
                    onClick={() => setCurrentView("confirm-archive")}
                    className="flex-1 py-2.5 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-all text-xs sm:text-sm font-semibold cursor-pointer shadow-xs flex items-center justify-center gap-1.5"
                  >
                    <Archive className="h-4 w-4" />
                    Eliminar (Preservar Historial)
                  </button>

                  {/* Botón Desactivar */}
                  {user.estado === 1 && (
                    <button
                      type="button"
                      onClick={onDeactivate}
                      className="py-2.5 px-3 bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30 rounded-xl transition-all text-xs sm:text-sm font-medium cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <Power className="h-4 w-4" />
                      Desactivar
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-1 border-t border-border">
                  <button
                    type="button"
                    onClick={onClose}
                    className="py-2 px-3 text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  >
                    Cerrar
                  </button>

                  <button
                    type="button"
                    onClick={() => setCurrentView("confirm-cascade")}
                    className="py-1.5 px-2.5 text-xs text-destructive/80 hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Eliminar todo en cascada (Pruebas)
                  </button>
                </div>
              </div>
            </motion.div>
          )}

          {currentView === "confirm-archive" && (
            /* Vista 2: Confirmación de Retiro con Preservación Contable */
            <motion.div
              key="view-archive-confirm"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              transition={{ duration: 0.15 }}
              className="p-6 space-y-4"
            >
              <div className="flex flex-col items-center text-center gap-2.5">
                <div className="w-13 h-13 rounded-full bg-blue-500/10 border border-blue-500/25 flex items-center justify-center text-blue-500 shadow-inner">
                  <Archive className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-foreground">
                    ¿Retirar Cuenta y Preservar Historial?
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Protege la contabilidad del negocio retirando al usuario
                  </p>
                </div>
              </div>

              <div className="p-4 bg-blue-500/10 border border-blue-500/25 rounded-xl space-y-2.5 text-xs text-foreground leading-relaxed">
                <p className="font-semibold text-blue-600 dark:text-blue-400 flex items-center gap-1.5 text-sm">
                  <CheckCircle2 className="h-4 w-4" />
                  Garantía de Integridad Contable
                </p>
                <p>
                  Al confirmar, el sistema realizará las siguientes acciones de forma automática:
                </p>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground pl-1">
                  <li>
                    Se retira a <strong>"{user.nombre} {user.apellido}"</strong> del listado de usuarios activos.
                  </li>
                  <li>Se revoca su contraseña y se anulan tokens de acceso o invitaciones.</li>
                  <li>
                    <strong>Sus ventas, cobros y citas agendadas permanecerán 100% intactas</strong> en los reportes de ingresos y cierres de caja.
                  </li>
                </ul>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => setCurrentView("options")}
                  className="flex-1 py-2.5 px-4 bg-background border border-border rounded-xl hover:bg-accent transition-colors text-foreground text-sm font-medium cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Volver
                </button>

                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={handleExecuteArchive}
                  className="flex-1 py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-all text-sm font-semibold cursor-pointer shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Retirando cuenta...
                    </>
                  ) : (
                    <>
                      <Archive className="h-4 w-4" />
                      Sí, Retirar Cuenta
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          )}

          {currentView === "confirm-cascade" && (
            /* Vista 3: Confirmación Estricta de Eliminación Forzada en Cascada */
            <motion.div
              key="view-cascade-confirm"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              transition={{ duration: 0.15 }}
              className="p-6 space-y-4"
            >
              <div className="flex flex-col items-center text-center gap-2.5">
                <div className="w-13 h-13 rounded-full bg-destructive/10 border border-destructive/20 flex items-center justify-center text-destructive shadow-inner animate-pulse">
                  <ShieldAlert className="h-7 w-7" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-destructive">
                    ¿Confirmar Eliminación Forzada en Cascada?
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Esta acción es irreversible y permanente
                  </p>
                </div>
              </div>

              <div className="p-4 bg-destructive/10 border border-destructive/30 rounded-xl space-y-2 text-xs text-foreground leading-relaxed">
                <p className="font-semibold text-destructive flex items-center gap-1.5 text-sm">
                  <AlertTriangle className="h-4 w-4" />
                  Atención: Se purgarán todos los datos vinculados
                </p>
                <p>
                  Estás a punto de eliminar definitivamente al usuario{" "}
                  <strong>"{user.nombre} {user.apellido}"</strong> junto con todos sus registros:
                </p>
                <ul className="list-disc list-inside space-y-1 text-muted-foreground pl-1">
                  <li>Todas sus citas agendadas y reservas (pasadas y futuras).</li>
                  <li>Todas sus ventas registradas y detalles de consumo.</li>
                  <li>Registros de compras, despachos de insumos e inventario.</li>
                </ul>
                <p className="font-medium text-destructive pt-1">
                  Recomendado únicamente para limpiar datos de prueba o pruebas de desarrollo.
                </p>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={() => setCurrentView("options")}
                  className="flex-1 py-2.5 px-4 bg-background border border-border rounded-xl hover:bg-accent transition-colors text-foreground text-sm font-medium cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Volver
                </button>

                <button
                  type="button"
                  disabled={isProcessing}
                  onClick={handleExecuteCascade}
                  className="flex-1 py-2.5 px-4 bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-xl transition-all text-sm font-semibold cursor-pointer shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Eliminando en cascada...
                    </>
                  ) : (
                    <>
                      <Trash2 className="h-4 w-4" />
                      Sí, Purgar Todo
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );

  return typeof document !== "undefined" ? createPortal(modalContent, document.body) : modalContent;
}
