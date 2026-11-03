import { DollarSign, Calendar, ShoppingCart, TrendingUp, AlertCircle, FileText } from "lucide-react";
import { motion } from "motion/react";

export default function SalesStats({
  totalPeriod = 0,
  totalToday = 0,
  totalMonth = 0,
  totalYear = 0,
  activeCount = 0,
  averageTicket = 0,
  anuladasCount = 0,
  periodFilter = "all",
  periodLabel = ""
}) {
  const isAll = periodFilter === "all";

  const items = [
    {
      title: periodLabel ? `Ingresos (${periodLabel})` : (isAll ? "Ingresos Totales" : "Ingresos del Periodo"),
      value: `$${Number(totalPeriod).toLocaleString("es-CO")}`,
      subtitle: `${activeCount} venta(s) activa(s)`,
      icon: <DollarSign className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-500" />,
      color: "text-emerald-500",
      accentBg: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
    },
    {
      title: "Ventas del Mes Actual",
      value: `$${Number(totalMonth).toLocaleString("es-CO")}`,
      subtitle: "Facturación acumulada del mes",
      icon: <Calendar className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />,
      color: "text-foreground",
      accentBg: "bg-primary/10 text-primary border-primary/20"
    },
    {
      title: "Ticket Promedio",
      value: `$${Number(averageTicket).toLocaleString("es-CO", { maximumFractionDigits: 0 })}`,
      subtitle: activeCount > 0 ? "Promedio por transacción" : "Sin ventas aún",
      icon: <ShoppingCart className="h-4 w-4 sm:h-5 sm:w-5 text-amber-500" />,
      color: "text-amber-500",
      accentBg: "bg-amber-500/10 text-amber-500 border-amber-500/20"
    },
    {
      title: "Facturación Anual",
      value: `$${Number(totalYear).toLocaleString("es-CO")}`,
      subtitle: anuladasCount > 0 ? `${anuladasCount} venta(s) anulada(s)` : "Cero ventas anuladas",
      icon: <FileText className="h-4 w-4 sm:h-5 sm:w-5 text-blue-500" />,
      color: "text-foreground",
      accentBg: "bg-blue-500/10 text-blue-500 border-blue-500/20"
    }
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
      {items.map((item, index) => (
        <motion.div
          key={index}
          whileHover={{ y: -3 }}
          transition={{ duration: 0.2 }}
          className="gold-card p-3.5 sm:p-5 flex items-center justify-between shadow-2xs border border-border/80"
        >
          <div>
            <span className="text-[10px] sm:text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-0.5 sm:mb-1 truncate max-w-[160px] sm:max-w-none">
              {item.title}
            </span>
            <h3 className={`text-base sm:text-2xl font-extrabold ${item.color}`}>{item.value}</h3>
            <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 font-medium">{item.subtitle}</p>
          </div>
          <div className={`p-2.5 sm:p-3 rounded-xl sm:rounded-2xl border shrink-0 ${item.accentBg}`}>
            {item.icon}
          </div>
        </motion.div>
      ))}
    </div>
  );
}
