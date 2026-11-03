import { Boxes, PackageCheck, DollarSign, Award } from "lucide-react";
import { motion } from "motion/react";
import RollingNumber from "../../../../shared/components/RollingNumber";

export default function SuppliesStats({ stats }) {
  const {
    periodUnits = 0,
    periodCost = 0,
    periodDispatches = 0,
    topBarber = "—",
    periodLabel = "",
    // Fallback props
    monthUnits = 0,
    monthCost = 0,
    monthDispatches = 0
  } = stats || {};

  const totalUnits = periodUnits !== undefined ? periodUnits : monthUnits;
  const totalCost = periodCost !== undefined ? periodCost : monthCost;
  const totalDispatches = periodDispatches !== undefined ? periodDispatches : monthDispatches;

  const items = [
    {
      title: "Insumos Despachados",
      isNumeric: true,
      numValue: totalUnits,
      suffix: "un.",
      subtitle: periodLabel ? `Consumidos en ${periodLabel}` : "Consumo en el período",
      icon: <Boxes className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />,
      iconBg: "bg-primary/10 border-primary/20",
      color: "text-foreground"
    },
    {
      title: "Costo Estimado",
      isNumeric: true,
      numValue: totalCost,
      prefix: "$",
      subtitle: "Gasto operativo del período",
      icon: <DollarSign className="h-4 w-4 sm:h-5 sm:w-5 text-amber-500" />,
      iconBg: "bg-amber-500/10 border-amber-500/20",
      color: "text-amber-500 font-mono"
    },
    {
      title: "Despachos Registrados",
      isNumeric: true,
      numValue: totalDispatches,
      suffix: "vales",
      subtitle: "Vales de suministro",
      icon: <PackageCheck className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-500" />,
      iconBg: "bg-emerald-500/10 border-emerald-500/20",
      color: "text-emerald-500 font-mono"
    },
    {
      title: "Barbero Mayor Demanda",
      isNumeric: false,
      textValue: topBarber,
      subtitle: "Mayor consumo de insumos",
      icon: <Award className="h-4 w-4 sm:h-5 sm:w-5 text-[#DFB755]" />,
      iconBg: "bg-[#DFB755]/10 border-[#DFB755]/20",
      color: "text-foreground truncate max-w-[170px]"
    }
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 12 },
    show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: "easeOut" } }
  };

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4"
    >
      {items.map((item, index) => (
        <motion.div
          key={index}
          variants={itemVariants}
          whileHover={{ y: -3, scale: 1.01 }}
          transition={{ duration: 0.2 }}
          className="bg-card/85 border border-border/70 hover:border-primary/50 p-3.5 sm:p-5 flex items-center justify-between rounded-2xl shadow-xs hover:shadow-md transition-all cursor-default group backdrop-blur-md"
        >
          <div className="min-w-0 pr-2">
            <span className="text-[10px] sm:text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-0.5 sm:mb-1 truncate">
              {item.title}
            </span>
            <h3 className={`text-base sm:text-2xl font-black ${item.color}`}>
              {item.isNumeric ? (
                <RollingNumber
                  value={item.numValue}
                  prefix={item.prefix}
                  suffix={item.suffix}
                />
              ) : (
                item.textValue
              )}
            </h3>
            <p className="text-[10px] sm:text-xs text-muted-foreground mt-0.5 sm:mt-1 font-medium truncate">
              {item.subtitle}
            </p>
          </div>
          <div className={`p-2.5 sm:p-3 rounded-xl sm:rounded-2xl border shrink-0 group-hover:scale-110 transition-transform ${item.iconBg}`}>
            {item.icon}
          </div>
        </motion.div>
      ))}
    </motion.div>
  );
}
