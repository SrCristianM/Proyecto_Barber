import { useState, useEffect, useMemo } from "react";
import { User, Eye, Power, Edit, Trash2, Star } from "lucide-react";
import SortHeader from "../../shared/components/SortHeader";
import TablePagination from "../../shared/components/TablePagination";

export default function BarbersTable({
  barbers = [],
  totalCount,
  sortField,
  sortDir,
  onSort,
  onDetail,
  onToggleStatus,
  onEdit,
  onDelete,
  canEdit = true,
  canToggle = true,
  canDelete = true
}) {
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  useEffect(() => {
    setCurrentPage(1);
  }, [barbers.length, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil((barbers?.length || 0) / itemsPerPage));
  const validPage = Math.min(Math.max(1, currentPage), totalPages);

  const paginatedBarbers = useMemo(() => {
    if (!barbers) return [];
    const start = (validPage - 1) * itemsPerPage;
    return barbers.slice(start, start + itemsPerPage);
  }, [barbers, validPage, itemsPerPage]);
  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] md:min-w-0 md:w-full xl:min-w-[750px] text-left text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/20 text-muted-foreground text-[10px] sm:text-xs uppercase tracking-wider">
              <th className="py-2.5 px-2 md:px-3 lg:px-4 sm:py-3.5 font-bold">
                <SortHeader label="Barbero" field="nombre" current={sortField} dir={sortDir} onSort={onSort} />
              </th>
              <th className="py-2.5 px-2 md:px-3 lg:px-4 sm:py-3.5 font-bold">
                <SortHeader label="Especialidad" field="especialidad" current={sortField} dir={sortDir} onSort={onSort} />
              </th>
              <th className="hidden xl:table-cell py-2.5 px-2 md:px-3 lg:px-4 sm:py-3.5 font-bold">
                <SortHeader label="Correo" field="correo" current={sortField} dir={sortDir} onSort={onSort} />
              </th>
              <th className="py-2.5 px-2 md:px-3 lg:px-4 sm:py-3.5 font-bold">Ocupación Hoy</th>
              <th className="py-2.5 px-2 md:px-3 lg:px-4 sm:py-3.5 font-bold">
                <SortHeader label="Estado" field="estado" current={sortField} dir={sortDir} onSort={onSort} />
              </th>
              <th className="text-right py-2.5 px-2 md:px-3 lg:px-4 sm:py-3.5 font-bold">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paginatedBarbers.map((barber) => {
              const citasHoy = Number(barber.citas_hoy ?? 0);
              const turnosTotales = Number(barber.turnos_hoy ?? 20);
              const occPct = barber.ocupacion_pct !== undefined 
                ? Number(barber.ocupacion_pct) 
                : Math.min(100, Math.round((citasHoy / (turnosTotales || 20)) * 100));
              const occText = barber.ocupacion_texto || (citasHoy === 0 ? "Agenda libre" : `${citasHoy}/${turnosTotales} turnos`);
              const isActive = barber.estado === 1;

              return (
                <tr
                  key={barber.id_barbero}
                  id={`row-bar-${barber.id_barbero}`}
                  data-highlight-id={`bar-${barber.id_barbero}`}
                  className="table-row-accent transition-colors"
                >
                  <td className="py-2.5 px-2 md:px-3 lg:px-4 sm:py-3.5">
                    <div className="flex items-center gap-2 sm:gap-3">
                      {barber.imagen_url ? (
                        <img
                          src={barber.imagen_url}
                          alt={`${barber.nombre} ${barber.apellido}`}
                          className="w-7 h-7 sm:w-9 md:w-10 sm:h-9 md:h-10 rounded-lg sm:rounded-xl object-cover border border-primary/30 shadow-xs shrink-0"
                        />
                      ) : (
                        <div className="w-7 h-7 sm:w-9 md:w-10 sm:h-9 md:h-10 bg-primary/10 rounded-lg sm:rounded-xl flex items-center justify-center text-primary font-bold border border-primary/20 shrink-0">
                          <User className="h-3.5 w-3.5 sm:h-4.5 sm:w-4.5 md:h-5 md:w-5 text-primary" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-bold text-foreground text-xs sm:text-sm truncate max-w-[120px] sm:max-w-[160px] md:max-w-[180px] lg:max-w-none">{barber.nombre} {barber.apellido}</p>
                        <div className="flex items-center gap-1.5 text-[10px] sm:text-xs text-muted-foreground truncate max-w-[120px] sm:max-w-[160px] md:max-w-[180px] lg:max-w-none">
                          {barber.documento && <span>Doc: {barber.documento}</span>}
                          {barber.documento && barber.telefono && <span>•</span>}
                          <span>{barber.telefono || "Sin teléfono"}</span>
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 px-2 md:px-3 lg:px-4 sm:py-3.5 text-foreground text-xs sm:text-sm font-medium">
                    <div>{barber.especialidad || "—"}</div>
                    <div className="flex items-center gap-1 text-[11px] font-bold text-amber-500 mt-0.5">
                      <Star className={`w-3 h-3 ${Number(barber.total_calificaciones || barber.reviewsCount || 0) > 0 ? "fill-amber-500" : "text-amber-500/40"}`} />
                      <span>{Number(barber.calificacion ?? barber.rating ?? 0).toFixed(1)}</span>
                      <span className="text-muted-foreground font-normal text-[10px]">
                        ({Number(barber.total_calificaciones ?? barber.reviewsCount ?? 0)} op.)
                      </span>
                    </div>
                  </td>
                  <td className="hidden xl:table-cell py-2.5 px-2 md:px-3 lg:px-4 sm:py-3.5 text-muted-foreground text-xs">{barber.correo}</td>
                  <td className="py-2.5 px-2 md:px-3 lg:px-4 sm:py-3.5">
                    {/* Recuadro Profesional de Ocupación */}
                    <div className="p-2 sm:p-2.5 rounded-xl bg-card/75 border border-border/70 hover:border-primary/40 transition-colors shadow-xs space-y-1.5 min-w-[120px] sm:min-w-[145px]">
                      <div className="flex items-center justify-between gap-1 text-[11px] sm:text-xs">
                        <div className="flex items-center gap-1.5 font-black font-mono">
                          <span className={`w-2 h-2 rounded-full shrink-0 ${
                            occPct >= 80 
                              ? "bg-amber-500 shadow-[0_0_8px_#f59e0b]" 
                              : occPct > 0 
                              ? "bg-emerald-500 shadow-[0_0_8px_#10b981]" 
                              : "bg-muted-foreground/40"
                          }`} />
                          <span className={occPct >= 80 ? "text-amber-500 font-black" : occPct > 0 ? "text-foreground font-bold" : "text-muted-foreground font-medium"}>
                            {occPct}%
                          </span>
                        </div>
                        <span className="px-1.5 py-0.5 rounded-md text-[9px] sm:text-[10px] font-bold bg-secondary/80 text-muted-foreground border border-border/40 whitespace-nowrap">
                          {occText}
                        </span>
                      </div>
                      <div className="w-full h-1.5 sm:h-2 bg-secondary rounded-full overflow-hidden border border-border/40">
                        <div
                          style={{ width: `${Math.max(occPct, occPct > 0 ? 6 : 0)}%` }}
                          className={`h-full rounded-full transition-all duration-500 ${
                            occPct >= 80
                              ? "bg-gradient-to-r from-amber-500 to-[#DFB755] shadow-[0_0_8px_rgba(223,183,85,0.4)]"
                              : occPct > 0
                              ? "bg-gradient-to-r from-emerald-500 to-teal-400 shadow-[0_0_8px_rgba(16,185,129,0.3)]"
                              : "bg-transparent"
                          }`}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 px-2 sm:py-3.5 sm:px-4">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 text-[10px] sm:text-xs font-bold rounded-full border ${isActive ? "badge-glow-success" : "badge-glow-destructive"
                        }`}
                    >
                      {isActive ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td className="py-2.5 px-2 sm:py-3.5 sm:px-4 text-right">
                    <div className="flex items-center justify-end gap-0.5 sm:gap-1">
                      <button
                        type="button"
                        onClick={() => onDetail(barber)}
                        className="p-1 sm:p-1.5 hover:bg-accent rounded-lg text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                        title="Ver detalle"
                      >
                        <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      </button>
                      {canToggle && (
                        <button
                          type="button"
                          onClick={() => onToggleStatus(barber)}
                          className={`p-1 sm:p-1.5 hover:bg-accent rounded-lg transition-colors cursor-pointer ${isActive ? "text-emerald-500 hover:text-amber-500" : "text-muted-foreground hover:text-emerald-500"
                            }`}
                          title={isActive ? "Desactivar" : "Activar"}
                        >
                          <Power className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        </button>
                      )}
                      {canEdit && (
                        <button
                          type="button"
                          onClick={() => onEdit(barber)}
                          className="p-1 sm:p-1.5 hover:bg-accent text-primary rounded-lg transition-colors cursor-pointer"
                          title="Editar"
                        >
                          <Edit className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => onDelete(barber)}
                          className="p-1 sm:p-1.5 hover:bg-destructive/10 text-muted-foreground hover:text-destructive rounded-lg transition-colors cursor-pointer"
                          title="Eliminar"
                        >
                          <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <TablePagination
        currentPage={validPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        totalItems={barbers.length}
        currentItemsCount={paginatedBarbers.length}
        itemsPerPage={itemsPerPage}
        entityName="barberos"
      />
    </>
  );
}
