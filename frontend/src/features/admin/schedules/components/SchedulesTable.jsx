import { useState, useEffect, useMemo } from "react";
import { Eye, Power, Edit, Trash2 } from "lucide-react";
import SortHeader from "../../shared/components/SortHeader";
import TablePagination from "../../shared/components/TablePagination";

export default function SchedulesTable({
  schedules = [],
  totalCount,
  sortField,
  sortDir,
  onSort,
  onDetail,
  onToggleStatus,
  onEdit,
  onDelete,
  getBarberName,
  canEdit = true,
  canToggle = true,
  canDelete = true
}) {
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  useEffect(() => {
    setCurrentPage(1);
  }, [schedules.length, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil((schedules?.length || 0) / itemsPerPage));
  const validPage = Math.min(Math.max(1, currentPage), totalPages);

  const paginatedSchedules = useMemo(() => {
    if (!schedules) return [];
    const start = (validPage - 1) * itemsPerPage;
    return schedules.slice(start, start + itemsPerPage);
  }, [schedules, validPage, itemsPerPage]);
  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] md:min-w-0 md:w-full xl:min-w-[800px] text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-border text-[10px] sm:text-xs uppercase tracking-wider text-muted-foreground">
              <th className="text-left py-2.5 px-2 md:px-3 lg:px-4 sm:py-3.5 font-semibold">
                <SortHeader label="Barbero" field="id_barbero" current={sortField} dir={sortDir} onSort={onSort} />
              </th>
              <th className="text-left py-2.5 px-2 md:px-3 lg:px-4 sm:py-3.5 font-semibold">Días</th>
              <th className="text-left py-2.5 px-2 md:px-3 lg:px-4 sm:py-3.5 font-semibold">
                <SortHeader label="Hora Inicio" field="hora_inicio" current={sortField} dir={sortDir} onSort={onSort} />
              </th>
              <th className="text-left py-2.5 px-2 md:px-3 lg:px-4 sm:py-3.5 font-semibold">
                <SortHeader label="Hora Fin" field="hora_fin" current={sortField} dir={sortDir} onSort={onSort} />
              </th>
              <th className="hidden xl:table-cell text-left py-2.5 px-2 md:px-3 lg:px-4 sm:py-3.5 font-semibold">Vigencia</th>
              <th className="text-left py-2.5 px-2 md:px-3 lg:px-4 sm:py-3.5 font-semibold">
                <SortHeader label="Estado" field="estado" current={sortField} dir={sortDir} onSort={onSort} />
              </th>
              <th className="text-right py-2.5 px-2 md:px-3 lg:px-4 sm:py-3.5 font-semibold">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {paginatedSchedules.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-xs sm:text-sm text-muted-foreground">
                  No se encontraron horarios
                </td>
              </tr>
            ) : (
              paginatedSchedules.map((schedule) => (
                <tr key={schedule.id_horario} className="table-row-accent border-b border-border hover:bg-accent/40 transition-colors">
                  <td className="py-2.5 px-2 md:px-3 lg:px-4 sm:py-3.5">
                    <span className="font-semibold text-foreground text-xs sm:text-sm">{getBarberName(schedule.id_barbero)}</span>
                  </td>
                  <td className="py-2.5 px-2 md:px-3 lg:px-4 sm:py-3.5">
                    <div className="flex flex-wrap gap-1">
                      {(Array.isArray(schedule.dias_semana) && schedule.dias_semana.length > 0 ? schedule.dias_semana : (schedule.dia_semana ? [schedule.dia_semana] : [])).map((dia) => (
                        <span
                          key={dia}
                          className="inline-block px-1.5 py-0.5 text-[10px] sm:text-xs bg-primary/10 text-primary rounded-md sm:rounded-lg font-semibold border border-primary/20"
                        >
                          {dia.slice(0, 3)}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td className="py-2.5 px-2 md:px-3 lg:px-4 sm:py-3.5 text-foreground font-mono text-xs sm:text-sm font-medium">{schedule.hora_inicio}</td>
                  <td className="py-2.5 px-2 md:px-3 lg:px-4 sm:py-3.5 text-foreground font-mono text-xs sm:text-sm font-medium">{schedule.hora_fin}</td>
                  <td className="hidden xl:table-cell py-2.5 px-2 md:px-3 lg:px-4 sm:py-3.5 text-xs">
                    {schedule.fecha_inicio || schedule.fecha_fin ? (
                      <div className="flex flex-col">
                        <span className="font-semibold text-foreground text-xs">
                          {schedule.fecha_inicio || "Desde inicio"}
                        </span>
                        <span className="text-muted-foreground text-[10px]">
                          hasta {schedule.fecha_fin || "Indefinido"}
                        </span>
                      </div>
                    ) : (
                      <span className="text-muted-foreground font-medium text-xs">Permanente</span>
                    )}
                  </td>
                  <td className="py-2.5 px-2 sm:py-3.5 sm:px-4">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 text-[10px] sm:text-xs font-bold rounded-full border ${
                        schedule.estado === 1 ? "badge-glow-success" : "badge-glow-destructive"
                      }`}
                    >
                      {schedule.estado === 1 ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td className="py-2.5 px-2 sm:py-3.5 sm:px-4">
                    <div className="flex items-center justify-end gap-0.5 sm:gap-1">
                      <button
                        onClick={() => onDetail(schedule)}
                        className="p-1 sm:p-2 hover:bg-accent rounded-lg text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                        title="Ver detalle"
                      >
                        <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      </button>
                      {canToggle && (
                        <button
                          onClick={() => onToggleStatus(schedule)}
                          className={`p-1 sm:p-2 hover:bg-accent rounded-lg transition-colors cursor-pointer ${
                            schedule.estado === 1 ? "text-emerald-500 bg-emerald-500/10 hover:bg-emerald-500/20" : "text-muted-foreground hover:text-foreground"
                          }`}
                          title={schedule.estado === 1 ? "Desactivar" : "Activar"}
                        >
                          <Power className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        </button>
                      )}
                      {canEdit && (
                        <button
                          onClick={() => onEdit(schedule)}
                          className="p-1 sm:p-2 hover:bg-accent rounded-lg text-primary hover:text-primary/80 transition-colors cursor-pointer"
                          title="Editar"
                        >
                          <Edit className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          onClick={() => onDelete(schedule)}
                          className="p-1 sm:p-2 hover:bg-accent rounded-lg text-destructive hover:text-destructive/80 transition-colors cursor-pointer"
                          title="Eliminar"
                        >
                          <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <TablePagination
        currentPage={validPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        totalItems={schedules.length}
        currentItemsCount={paginatedSchedules.length}
        itemsPerPage={itemsPerPage}
        entityName="horarios"
      />
    </>
  );
}
