import { useState, useEffect } from "react";
import { Menu, X, ArrowUpRight } from "lucide-react";
import { Link } from "react-router";
import { motion, AnimatePresence, useScroll, useSpring, useReducedMotion } from "motion/react";
import { getCurrentUser } from "../../auth/services/authService.js";
import { useSmartBookingNavigate } from "../services/landingPublicService.js";

const NAV_ITEMS = [
  { id: "servicios", label: "Carta" },
  { id: "nosotros", label: "Estándar" },
  { id: "galeria", label: "Portafolio" },
  { id: "barberos", label: "Maestros" },
  { id: "productos", label: "Boutique" },
  { id: "contacto", label: "Contacto" }
];

function isShopOpenNow() {
  try {
    const now = new Date();
    const day = now.getDay(); // 0 domingo, 1-6 lun-sab
    const hour = now.getHours();
    return day >= 1 && day <= 6 && hour >= 9 && hour < 20;
  } catch {
    return true;
  }
}

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("");
  const [currentUser] = useState(() => getCurrentUser());
  const shouldReduceMotion = useReducedMotion();
  const { goToBooking } = useSmartBookingNavigate();

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001
  });

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 44);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Track active section accurately across both normal and tall sticky scroll stages
  useEffect(() => {
    const updateActiveOnScroll = () => {
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 120) {
        setActiveSection("contacto");
        return;
      }

      const probeY = window.innerHeight * 0.38;
      let matched = "";
      for (const item of NAV_ITEMS) {
        const el = document.getElementById(item.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= probeY) {
          matched = item.id;
        }
      }
      setActiveSection((prev) => (prev === matched ? prev : matched));
    };

    updateActiveOnScroll();
    window.addEventListener("scroll", updateActiveOnScroll, { passive: true });
    window.addEventListener("resize", updateActiveOnScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateActiveOnScroll);
      window.removeEventListener("resize", updateActiveOnScroll);
    };
  }, []);

  const openNow = isShopOpenNow();

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-[background-color,backdrop-filter,border-color,padding] duration-500 ${
        scrolled
          ? "bg-[#09090B]/88 backdrop-blur-xl border-b border-[#F5F2EB]/10 py-3"
          : "bg-gradient-to-b from-[#09090B]/85 via-[#09090B]/40 to-transparent border-b border-transparent py-5"
      }`}
    >
      {/* Top Scroll Progress Hairline */}
      <motion.div
        aria-hidden="true"
        style={{ scaleX: shouldReduceMotion ? scrollYProgress : smoothProgress }}
        className="fixed top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#8E6F2B] via-[#C9A24A] to-[#EAD18B] origin-left z-50 pointer-events-none"
      />

      <div className="max-w-7xl mx-auto px-5 sm:px-8 flex items-center justify-between gap-4">
        {/* Brand Mark */}
        <a
          href="#"
          className="flex items-center gap-3.5 group focus:outline-none"
          aria-label="Tu Turno Barbería — Inicio"
        >
          <div className="relative overflow-hidden rounded-lg border border-[#C9A24A]/35 bg-[#0D0D10] p-1 transition-colors duration-300 group-hover:border-[#C9A24A]">
            <img
              src="/logo.png"
              alt="Tu Turno Barbería"
              className="h-9 sm:h-10 w-auto object-contain"
            />
          </div>
          <div className="flex flex-col">
            <span className="font-editorial-serif text-lg sm:text-xl font-semibold tracking-[0.06em] text-[#F5F2EB] leading-none">
              TU TURNO
            </span>
            <div className="flex items-center gap-2 mt-1">
              <span className="font-editorial-mono text-[0.58rem] uppercase tracking-[0.26em] text-[#A19B90]">
                Atelier Barbería
              </span>
              <span
                className={`hidden sm:inline-flex items-center gap-1 text-[0.58rem] font-editorial-mono uppercase tracking-[0.14em] ${
                  openNow ? "text-emerald-400/90" : "text-[#A19B90]"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    openNow ? "bg-emerald-400" : "bg-[#C9A24A]/70"
                  }`}
                />
                {openNow ? "Abierto" : "Reserva 24/7"}
              </span>
            </div>
          </div>
        </a>

        {/* Desktop Chapter Navigation */}
        <nav aria-label="Secciones principales" className="hidden lg:flex items-center gap-7">
          {NAV_ITEMS.map((item, idx) => {
            const isActive = activeSection === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                className={`relative py-1.5 text-xs font-medium tracking-[0.12em] uppercase transition-colors duration-200 ${
                  isActive ? "text-[#F5F2EB]" : "text-[#A19B90] hover:text-[#F5F2EB]"
                }`}
              >
                <span className="font-editorial-mono text-[0.6rem] text-[#C9A24A]/70 mr-1.5">
                  0{idx + 1}
                </span>
                {item.label}
                {isActive && (
                  <motion.span
                    layoutId="landing-nav-underline"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute left-0 right-0 -bottom-0.5 h-[1.5px] bg-[#C9A24A]"
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="hidden md:flex items-center gap-3">
          {!currentUser && (
            <Link
              to="/login"
              className="px-4 py-2 text-xs font-medium tracking-[0.12em] uppercase text-[#A19B90] hover:text-[#F5F2EB] transition-colors"
            >
              Ingresar
            </Link>
          )}

          <button
            type="button"
            onClick={() => goToBooking()}
            className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#C9A24A] text-[#09090B] text-xs font-semibold tracking-[0.12em] uppercase hover:bg-[#DFBC6A] active:scale-[0.98] transition-all cursor-pointer"
          >
            <span>Reservar turno</span>
            <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </button>
        </div>

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-label={mobileMenuOpen ? "Cerrar menú" : "Abrir menú"}
          className="lg:hidden w-10 h-10 rounded-full border border-[#F5F2EB]/15 flex items-center justify-center text-[#F5F2EB] hover:border-[#C9A24A] transition-colors cursor-pointer"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Editorial Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="lg:hidden bg-[#09090B]/98 backdrop-blur-2xl border-b border-[#F5F2EB]/12 px-6 pt-5 pb-7"
          >
            <nav className="flex flex-col divide-y divide-[#F5F2EB]/8 mb-6">
              {NAV_ITEMS.map((item, idx) => (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-3.5 flex items-center justify-between text-sm tracking-[0.1em] uppercase text-[#F5F2EB]/90 hover:text-[#C9A24A] transition-colors"
                >
                  <span className="flex items-center gap-3">
                    <span className="font-editorial-mono text-xs text-[#C9A24A]">0{idx + 1}</span>
                    <span>{item.label}</span>
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-[#A19B90]" />
                </a>
              ))}
            </nav>

            <div className={!currentUser ? "grid grid-cols-2 gap-3" : "flex"}>
              {!currentUser && (
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="py-3 rounded-full border border-[#F5F2EB]/18 text-center text-xs font-semibold uppercase tracking-[0.12em] text-[#F5F2EB]"
                >
                  Ingresar
                </Link>
              )}
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  goToBooking();
                }}
                className="w-full py-3 rounded-full bg-[#C9A24A] text-[#09090B] text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer"
              >
                Reservar
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
