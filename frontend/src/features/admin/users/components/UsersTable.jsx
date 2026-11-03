import { useState, useEffect, useMemo } from "react";
import { User, Eye, Power, Edit, Trash2, Mail, Send, Clock } from "lucide-react";
import SortHeader from "../../shared/components/SortHeader";
import TablePagination from "../../shared/components/TablePagination";
import { ROLES } from "../../../../shared/types/database";

export default function UsersTable({
  users = [],
  totalCount,
  sortField,
  sortDir,
  onSort,
  onDetail,
  onToggleStatus,
  onEdit,
  onDelete,
  onResendInvitation,
  canEdit = true,
  canToggle = true,
  canDelete = true
}) {
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  useEffect(() => {
    setCurrentPage(1);
  }, [users.length, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil((users?.length || 0) / itemsPerPage));
  const validPage = Math.min(Math.max(1, currentPage), totalPages);

  const paginatedUsers = useMemo(() => {
    if (!users) return [];
    const start = (validPage - 1) * itemsPerPage;
    return users.slice(start, start + itemsPerPage);
  }, [users, validPage, itemsPerPage]);

  const getRoleName = (id_rol) => {
    const r = ROLES.find((role) => role.id_rol === Number(id_rol));
    return r ? r.nombre_rol : "Sin Rol";
  };

  return (
    <>
      <div className="overflow-x-auto -mx-1 sm:mx-0">
        <table className="w-full min-w-[480px] md:min-w-0 md:w-full lg:min-w-[650px] text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="text-left py-2 px-2 md:px-3 lg:px-4 sm:py-3">
                <SortHeader label="Usuario" field="nombre" current={sortField} dir={sortDir} onSort={onSort} />
              </th>
              <th className="text-left py-2 px-2 md:px-3 lg:px-4 sm:py-3">
                <SortHeader label="Rol" field="id_rol" current={sortField} dir={sortDir} onSort={onSort} />
              </th>
              <th className="text-left py-2 px-2 md:px-3 lg:px-4 sm:py-3">
                <SortHeader label="Fecha Registro" field="fecha_registro" current={sortField} dir={sortDir} onSort={onSort} />
              </th>
              <th className="text-left py-2 px-2 md:px-3 lg:px-4 sm:py-3">
                <SortHeader label="Estado" field="estado" current={sortField} dir={sortDir} onSort={onSort} />
              </th>
              <th className="text-right py-2 px-2 md:px-3 lg:px-4 sm:py-3 text-[11px] sm:text-xs font-medium text-muted-foreground whitespace-nowrap">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {paginatedUsers.map((user) => (
              <tr
                key={user.id_usuario}
                id={`row-usr-${user.id_usuario}`}
                data-highlight-id={`usr-${user.id_usuario}`}
                className="table-row-accent border-b border-border transition-colors"
              >
                <td className="py-2.5 px-2 sm:py-3.5 sm:px-4">
                  <div className="flex items-center gap-1.5 sm:gap-3">
                    <div className="w-7 h-7 sm:w-9 sm:h-9 bg-primary/10 rounded-md sm:rounded-xl flex items-center justify-center text-primary font-bold border border-primary/20 shrink-0">
                      <User className="h-3.5 w-3.5 sm:h-4.5 sm:w-4.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-bold text-foreground text-xs sm:text-sm line-clamp-1 max-w-[110px] sm:max-w-none">{user.nombre} {user.apellido}</p>
                      <p className="text-[11px] sm:text-xs text-muted-foreground truncate max-w-[110px] sm:max-w-none">
                        {user.correo}{user.documento ? ` • ${user.documento}` : ""}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="py-2.5 px-2 sm:py-3.5 sm:px-4 text-foreground text-xs sm:text-sm font-medium whitespace-nowrap">{getRoleName(user.id_rol)}</td>
                <td className="py-2.5 px-2 sm:py-3.5 sm:px-4 text-muted-foreground text-[11px] sm:text-xs whitespace-nowrap">{user.fecha_registro}</td>
                <td className="py-2.5 px-2 sm:py-3.5 sm:px-4">
                  {user.eliminado === 1 ? (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 sm:px-2.5 sm:py-0.5 text-[10px] sm:text-xs font-bold rounded-full border border-blue-500/30 bg-blue-500/10 text-blue-400 whitespace-nowrap">
                      Archivado
                    </span>
                  ) : user.cuenta_activada === 0 || (user.token_invitacion && user.token_invitacion !== null) ? (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 sm:px-2.5 sm:py-0.5 text-[10px] sm:text-xs font-bold rounded-full border border-amber-500/30 bg-amber-500/10 text-amber-400 whitespace-nowrap shadow-[0_0_10px_rgba(245,158,11,0.15)]">
                      <Clock className="h-3 w-3 animate-pulse" />
                      Invitación Pendiente
                    </span>
                  ) : (
                    <span
                      className={`inline-flex items-center px-1.5 py-0.5 sm:px-2.5 sm:py-0.5 text-[10px] sm:text-xs font-bold rounded-full border whitespace-nowrap ${user.estado === 1 ? "badge-glow-success" : "badge-glow-destructive"
                        }`}
                    >
                      {user.estado === 1 ? "Activo" : "Inactivo"}
                    </span>
                  )}
                </td>
                <td className="py-2.5 px-2 sm:py-4 sm:px-4">
                    <div className="flex items-center justify-end gap-1 sm:gap-2">
                      {(user.cuenta_activada === 0 || user.token_invitacion) && onResendInvitation && (
                        <button
                          onClick={() => onResendInvitation(user)}
                          className="p-1 sm:p-2 hover:bg-background rounded-md sm:rounded-lg text-[#C9A24A] hover:text-[#E8C466] hover:bg-amber-500/10 cursor-pointer transition-colors"
                          title="Reenviar correo de invitación y copiar enlace"
                        >
                          <Send className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        </button>
                      )}
                      <button onClick={() => onDetail(user)} className="p-1 sm:p-2 hover:bg-background rounded-md sm:rounded-lg text-foreground cursor-pointer" title="Ver detalle">
                        <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      </button>
                      {canToggle && (
                        <button
                          onClick={() => onToggleStatus(user)}
                          className={`p-1 sm:p-2 hover:bg-background rounded-md sm:rounded-lg cursor-pointer ${user.estado === 1 ? "text-success hover:text-warning" : "text-muted-foreground hover:text-success"}`}
                          title={user.estado === 1 ? "Desactivar" : "Activar"}
                        >
                          <Power className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        </button>
                      )}
                      {canEdit && (
                        <button onClick={() => onEdit(user)} className="p-1 sm:p-2 hover:bg-background rounded-md sm:rounded-lg text-primary cursor-pointer" title="Editar">
                          <Edit className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        </button>
                      )}
                      {canDelete && (
                        <button onClick={() => onDelete(user)} className="p-1 sm:p-2 hover:bg-background rounded-md sm:rounded-lg text-destructive cursor-pointer" title="Eliminar">
                          <Trash2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                        </button>
                      )}
                    </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <TablePagination
        currentPage={validPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
        totalItems={users.length}
        currentItemsCount={paginatedUsers.length}
        itemsPerPage={itemsPerPage}
        entityName="usuarios"
      />
    </>
  );
}
