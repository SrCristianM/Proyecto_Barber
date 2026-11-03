import { executeQuery, isDatabaseConnected } from "../config/db.js";
import { mockStore } from "../config/mockStore.js";

const PODIUM_MEDALS = [
  { color: "bg-amber-500/20 text-amber-500 border-amber-500/40", badge: "Turno Principal", rank: 1 },
  { color: "bg-slate-300/20 text-slate-300 border-slate-300/40", badge: "Estación 2", rank: 2 },
  { color: "bg-amber-700/20 text-amber-600 border-amber-700/40", badge: "Estación 3", rank: 3 }
];

const MONTH_NAMES = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

function getWeekRange(dateStr) {
  const d = new Date(dateStr + "T12:00:00");
  const day = d.getDay();
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(d);
  monday.setDate(d.getDate() + diffToMonday);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return {
    monday: monday.toISOString().split("T")[0],
    sunday: sunday.toISOString().split("T")[0]
  };
}

export class DashboardRepository {
  static async getAdminMetrics(filters = {}) {
    const colombiaNow = new Date().toLocaleString("en-CA", { timeZone: "America/Bogota", hour12: false });
    const today = colombiaNow.split(",")[0].trim();
    const currentYear = today.substring(0, 4);
    const currentMonth = today.substring(5, 7);

    const {
      period = "day", // 'day' | 'week' | 'month' | 'year' | 'all'
      year = "",
      month = "",
      date = "",
      startDate = "",
      endDate = ""
    } = filters;

    // 1. Determinar condiciones SQL según el periodo solicitado
    let whereSql = "1=1";
    const params = [];
    let periodLabel = "Hoy";
    let activeYear = year || currentYear;

    if (startDate && endDate) {
      whereSql = "SUBSTRING(fecha, 1, 10) >= ? AND SUBSTRING(fecha, 1, 10) <= ?";
      params.push(startDate, endDate);
      periodLabel = `${startDate} al ${endDate}`;
    } else if (period === "day") {
      const targetDate = date || today;
      whereSql = "(DATE(fecha) = ? OR SUBSTRING(fecha, 1, 10) = ?)";
      params.push(targetDate, targetDate);
      periodLabel = targetDate === today ? `Hoy (${targetDate})` : `Día ${targetDate}`;
    } else if (period === "week") {
      const targetDate = date || today;
      const week = getWeekRange(targetDate);
      whereSql = "SUBSTRING(fecha, 1, 10) >= ? AND SUBSTRING(fecha, 1, 10) <= ?";
      params.push(week.monday, week.sunday);
      periodLabel = `Semana (${week.monday} al ${week.sunday})`;
    } else if (period === "month") {
      const targetYear = year || currentYear;
      const targetMonth = month ? String(month).padStart(2, "0") : currentMonth;
      const ym = `${targetYear}-${targetMonth}`;
      whereSql = "SUBSTRING(fecha, 1, 7) = ?";
      params.push(ym);
      const mIdx = Math.max(0, Math.min(11, Number(targetMonth) - 1));
      periodLabel = `${MONTH_NAMES[mIdx]} ${targetYear}`;
      activeYear = targetYear;
    } else if (period === "year") {
      const targetYear = year || currentYear;
      whereSql = "SUBSTRING(fecha, 1, 4) = ?";
      params.push(targetYear);
      periodLabel = `Año ${targetYear}`;
      activeYear = targetYear;
    } else if (period === "all") {
      whereSql = "1=1";
      periodLabel = "Todo el Histórico";
    }

    if (isDatabaseConnected()) {
      // 1. Ventas en el periodo seleccionado
      const [salesPeriod] = await executeQuery(
        `SELECT COALESCE(SUM(total), 0) as total_ventas, COUNT(*) as conteo_ventas 
         FROM venta 
         WHERE (${whereSql}) AND estado = 'Activa'`,
        params
      );

      // 1.1 Ventas estrictamente de hoy (para comparativas o kpi fijo)
      const [salesToday] = await executeQuery(
        `SELECT COALESCE(SUM(total), 0) as total_ventas, COUNT(*) as conteo_ventas 
         FROM venta 
         WHERE (DATE(fecha) = ? OR SUBSTRING(fecha, 1, 10) = ?) AND estado = 'Activa'`,
        [today, today]
      );

      // 2. Citas en el periodo seleccionado
      const [citasPeriod] = await executeQuery(
        `SELECT COUNT(*) as total_citas,
                SUM(CASE WHEN estado = 'Completada' THEN 1 ELSE 0 END) as completadas,
                SUM(CASE WHEN estado = 'Programada' THEN 1 ELSE 0 END) as programadas,
                SUM(CASE WHEN estado IN ('Cancelada', 'Cancelada por Cliente') THEN 1 ELSE 0 END) as canceladas
         FROM cita WHERE (${whereSql})`,
        params
      );

      // 2.1 Citas de hoy
      const [citasToday] = await executeQuery(
        `SELECT COUNT(*) as total_citas,
                SUM(CASE WHEN estado = 'Completada' THEN 1 ELSE 0 END) as completadas,
                SUM(CASE WHEN estado = 'Programada' THEN 1 ELSE 0 END) as programadas,
                SUM(CASE WHEN estado IN ('Cancelada', 'Cancelada por Cliente') THEN 1 ELSE 0 END) as canceladas
         FROM cita WHERE (fecha = ? OR SUBSTRING(fecha, 1, 10) = ?)`,
        [today, today]
      );

      // 3. Clientes activos
      const [clientsCount] = await executeQuery(`SELECT COUNT(*) as total_clientes FROM cliente WHERE estado = 1`);

      // 4. Productos con stock bajo (<= 5)
      const [lowStockCount] = await executeQuery(`SELECT COUNT(*) as total_bajo_stock FROM producto WHERE stock <= 5 AND estado = 1`);

      // 5. Barberos activos
      const [barbersCount] = await executeQuery(`SELECT COUNT(*) as total_barberos FROM barbero WHERE estado = 1`);

      // 6. Podio de Barberos destacados (citas completadas y recaudado dentro del periodo filtrado o histórico)
      const citaDateJoin = whereSql !== "1=1"
        ? `AND (${whereSql.replace(/fecha/g, "c.fecha")})`
        : "";
      const rawTopBarbers = await executeQuery(
        `SELECT b.id_barbero, CONCAT(u.nombre, ' ', COALESCE(u.apellido, '')) as nombre, 
                b.especialidad, 
                COUNT(DISTINCT CASE WHEN c.estado = 'Completada' THEN c.id_cita END) as citas, 
                COALESCE(SUM(CASE WHEN c.estado = 'Completada' THEN cd.precio ELSE 0 END), 0) as ingresos 
         FROM barbero b 
         JOIN usuario u ON b.id_usuario = u.id_usuario 
         LEFT JOIN cita c ON b.id_barbero = c.id_barbero ${citaDateJoin}
         LEFT JOIN cita_detalle cd ON c.id_cita = cd.id_cita 
         WHERE b.estado = 1 
         GROUP BY b.id_barbero, u.nombre, u.apellido, b.especialidad 
         ORDER BY citas DESC, ingresos DESC 
         LIMIT 3`,
        params
      );

      const topBarbers = (rawTopBarbers || []).map((b, idx) => {
        const medal = PODIUM_MEDALS[idx] || PODIUM_MEDALS[2];
        const numCitas = Number(b.citas || 0);
        const numIngresos = Number(b.ingresos || 0);
        return {
          rank: medal.rank,
          name: b.nombre.trim(),
          specialty: b.especialidad || "Estilista Profesional",
          citas: numCitas,
          ingresos: `$${numIngresos.toLocaleString("es-CO")}`,
          satisfaction: numCitas > 0 ? "100%" : "—",
          medalColor: medal.color,
          badge: medal.badge
        };
      });

      // 7. Balance Financiero (Adaptativo según el periodo o año seleccionado)
      let balanceFinanciero = [];

      if (period === "year" || (year && year !== "all")) {
        // Graficar los 12 meses completos del año seleccionado
        const selYear = String(activeYear);
        const salesYearMonths = await executeQuery(
          `SELECT SUBSTRING(fecha, 6, 2) as m, COALESCE(SUM(total), 0) as total 
           FROM venta 
           WHERE SUBSTRING(fecha, 1, 4) = ? AND estado = 'Activa' 
           GROUP BY m 
           ORDER BY m ASC`,
          [selYear]
        );

        const purchasesYearMonths = await executeQuery(
          `SELECT SUBSTRING(fecha, 6, 2) as m, COALESCE(SUM(total), 0) as total 
           FROM compra 
           WHERE SUBSTRING(fecha, 1, 4) = ? AND estado = 'Registrada' 
           GROUP BY m 
           ORDER BY m ASC`,
          [selYear]
        );

        const salesMap = {};
        (salesYearMonths || []).forEach((r) => { salesMap[r.m] = Number(r.total || 0); });
        const purchasesMap = {};
        (purchasesYearMonths || []).forEach((r) => { purchasesMap[r.m] = Number(r.total || 0); });

        balanceFinanciero = MONTH_NAMES.map((name, idx) => {
          const mKey = String(idx + 1).padStart(2, "0");
          return {
            month: name,
            ventas: salesMap[mKey] || 0,
            compras: purchasesMap[mKey] || 0
          };
        });
      } else {
        // Histórico de los últimos 6 meses cronológicos
        const salesByMonth = await executeQuery(
          `SELECT SUBSTRING(fecha, 1, 7) as ym, COALESCE(SUM(total), 0) as total 
           FROM venta 
           WHERE estado = 'Activa' 
           GROUP BY ym 
           ORDER BY ym ASC`
        );

        const purchasesByMonth = await executeQuery(
          `SELECT SUBSTRING(fecha, 1, 7) as ym, COALESCE(SUM(total), 0) as total 
           FROM compra 
           WHERE estado = 'Registrada' 
           GROUP BY ym 
           ORDER BY ym ASC`
        );

        const mapMonths = {};
        const now = new Date();
        for (let i = 5; i >= 0; i--) {
          const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
          const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
          const label = MONTH_NAMES[d.getMonth()];
          mapMonths[ym] = { month: label, ventas: 0, compras: 0 };
        }

        for (const s of salesByMonth || []) {
          if (mapMonths[s.ym]) {
            mapMonths[s.ym].ventas = Number(s.total);
          }
        }
        for (const p of purchasesByMonth || []) {
          if (mapMonths[p.ym]) {
            mapMonths[p.ym].compras = Number(p.total);
          }
        }
        balanceFinanciero = Object.values(mapMonths);
      }

      // 8. Servicios Más Demandados (filtrados por periodo o global)
      let rawTopServices = await executeQuery(
        `SELECT s.nombre as name, COUNT(cd.id_cita_detalle) as value 
         FROM servicio s 
         JOIN cita_detalle cd ON s.id_servicio = cd.id_servicio 
         JOIN cita c ON cd.id_cita = c.id_cita 
         ${whereSql !== "1=1" ? `WHERE (${whereSql.replace(/fecha/g, "c.fecha")})` : ""}
         GROUP BY s.id_servicio, s.nombre 
         ORDER BY value DESC 
         LIMIT 6`,
        params
      );

      // Si en el periodo puntual no hubo citas, fallback a demanda histórica para no dejar gráfico en blanco
      if (!rawTopServices || rawTopServices.length === 0) {
        rawTopServices = await executeQuery(
          `SELECT s.nombre as name, COUNT(cd.id_cita_detalle) as value 
           FROM servicio s 
           JOIN cita_detalle cd ON s.id_servicio = cd.id_servicio 
           GROUP BY s.id_servicio, s.nombre 
           ORDER BY value DESC 
           LIMIT 6`
        );
      }

      const serviciosDemandados = (rawTopServices || []).map((s) => ({
        name: s.name,
        value: Number(s.value || 0)
      }));

      // 9. Años disponibles en la base de datos
      const rawYears = await executeQuery(
        `SELECT DISTINCT SUBSTRING(fecha, 1, 4) as y FROM venta WHERE fecha IS NOT NULL 
         UNION 
         SELECT DISTINCT SUBSTRING(fecha, 1, 4) as y FROM compra WHERE fecha IS NOT NULL 
         UNION 
         SELECT DISTINCT SUBSTRING(fecha, 1, 4) as y FROM cita WHERE fecha IS NOT NULL`
      );
      const dbYears = (rawYears || []).map((r) => r.y).filter(Boolean);
      const defaultYears = [
        String(Number(currentYear) + 1),
        currentYear,
        String(Number(currentYear) - 1),
        String(Number(currentYear) - 2)
      ];
      const availableYears = Array.from(new Set([...dbYears, ...defaultYears]))
        .sort((a, b) => Number(b) - Number(a));

      return {
        // Datos filtrados del periodo
        ventas_periodo: Number(salesPeriod.total_ventas),
        conteo_ventas_periodo: Number(salesPeriod.conteo_ventas),
        citas_periodo: Number(citasPeriod.total_citas),
        citas_completadas_periodo: Number(citasPeriod.completadas || 0),
        citas_programadas_periodo: Number(citasPeriod.programadas || 0),
        citas_canceladas_periodo: Number(citasPeriod.canceladas || 0),

        // Compatibilidad retroactiva directa
        ventas_hoy: Number(salesPeriod.total_ventas), // Refleja el periodo activo
        conteo_ventas_hoy: Number(salesPeriod.conteo_ventas),
        citas_hoy: Number(citasPeriod.total_citas),
        citas_programadas_hoy: Number(citasPeriod.programadas || 0),
        citas_completadas_hoy: Number(citasPeriod.completadas || 0),
        citas_canceladas_hoy: Number(citasPeriod.canceladas || 0),

        // Datos del día estrictos
        ventas_dia_estricto: Number(salesToday.total_ventas),
        citas_dia_estricto: Number(citasToday.total_citas),

        // Métricas maestras
        clientes_activos: Number(clientsCount.total_clientes),
        productos_bajo_stock: Number(lowStockCount.total_bajo_stock),
        barberos_activos: Number(barbersCount.total_barberos),

        // Visualizaciones dinámicas
        top_barberos: topBarbers,
        balance_financiero: balanceFinanciero,
        servicios_demandados: serviciosDemandados,

        // Metadatos de filtro
        period_label: periodLabel,
        available_years: availableYears,
        active_filter: {
          period,
          year: activeYear,
          month,
          date,
          startDate,
          endDate
        }
      };
    }

    // Fallback MockStore
    const todaySales = mockStore.ventas.filter((v) => v.fecha.startsWith(today) && v.estado === "Activa");
    const totalVentasHoy = todaySales.reduce((acc, curr) => acc + Number(curr.total), 0);

    const todayCitas = mockStore.citas.filter((c) => c.fecha === today);
    const completadas = todayCitas.filter((c) => c.estado === "Completada").length;
    const programadas = todayCitas.filter((c) => c.estado === "Programada").length;
    const canceladas = todayCitas.filter((c) => c.estado === "Cancelada" || c.estado === "Cancelada por Cliente").length;

    const clientesActivos = mockStore.clientes.filter((c) => c.estado === 1).length;
    const productosBajoStock = mockStore.productos.filter((p) => p.stock <= 5 && p.estado === 1).length;
    const barberosActivos = mockStore.barberos.filter((b) => b.estado === 1).length;

    return {
      ventas_periodo: totalVentasHoy,
      conteo_ventas_periodo: todaySales.length,
      citas_periodo: todayCitas.length,
      citas_completadas_periodo: completadas,
      citas_programadas_periodo: programadas,
      citas_canceladas_periodo: canceladas,
      ventas_hoy: totalVentasHoy,
      conteo_ventas_hoy: todaySales.length,
      citas_hoy: todayCitas.length,
      citas_programadas_hoy: programadas,
      citas_completadas_hoy: completadas,
      citas_canceladas_hoy: canceladas,
      clientes_activos: clientesActivos,
      productos_bajo_stock: productosBajoStock,
      barberos_activos: barberosActivos,
      top_barberos: [],
      balance_financiero: [],
      servicios_demandados: [],
      period_label: periodLabel,
      available_years: [currentYear, String(Number(currentYear) - 1)],
      active_filter: { period, year: activeYear, month, date, startDate, endDate }
    };
  }

  static async getBarberMetrics(barberId) {
    const today = new Date().toLocaleString("en-CA", { timeZone: "America/Bogota", hour12: false }).split(",")[0].trim();
    const bId = Number(barberId);

    if (isDatabaseConnected()) {
      const [citas] = await executeQuery(
        `SELECT COUNT(*) as total_citas_hoy,
                SUM(CASE WHEN estado = 'Completada' THEN 1 ELSE 0 END) as completadas,
                SUM(CASE WHEN estado = 'Programada' THEN 1 ELSE 0 END) as pendientes
         FROM cita WHERE id_barbero = ? AND (fecha = ? OR SUBSTRING(fecha, 1, 10) = ?)`,
        [bId, today, today]
      );

      const [ganancias] = await executeQuery(
        `SELECT COALESCE(SUM(cd.precio), 0) as ganancias_hoy
         FROM cita c
         JOIN cita_detalle cd ON c.id_cita = cd.id_cita
         WHERE c.id_barbero = ? AND (c.fecha = ? OR SUBSTRING(c.fecha, 1, 10) = ?) AND c.estado = 'Completada'`,
        [bId, today, today]
      );

      return {
        citas_hoy: Number(citas.total_citas_hoy),
        citas_completadas: Number(citas.completadas || 0),
        citas_pendientes: Number(citas.pendientes || 0),
        ganancias_hoy: Number(ganancias.ganancias_hoy)
      };
    }

    const barberCitasHoy = mockStore.citas.filter((c) => c.id_barbero === bId && c.fecha === today);
    const completadas = barberCitasHoy.filter((c) => c.estado === "Completada");
    const pendientes = barberCitasHoy.filter((c) => c.estado === "Programada").length;

    const gananciasHoy = completadas.reduce((acc, curr) => {
      const details = mockStore.cita_detalles.filter((d) => d.id_cita === curr.id_cita);
      return acc + details.reduce((sum, d) => sum + Number(d.precio), 0);
    }, 0);

    return {
      citas_hoy: barberCitasHoy.length,
      citas_completadas: completadas.length,
      citas_pendientes: pendientes,
      ganancias_hoy: gananciasHoy
    };
  }
}

export { DashboardRepository as DashboardModel };
export default DashboardRepository;
