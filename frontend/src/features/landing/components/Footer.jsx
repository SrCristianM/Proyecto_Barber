import { useRef } from "react";
import { Link } from "react-router";
import { MapPin, Phone, Clock, ArrowUp, ArrowUpRight, Instagram, MessageCircle, Mail } from "lucide-react";
import { motion, useScroll, useTransform, useReducedMotion } from "motion/react";
import { useSmartBookingNavigate } from "../services/landingPublicService.js";

const FOOTER_LINKS = [
  { label: "Carta de Servicios", href: "#servicios" },
  { label: "El Estándar", href: "#nosotros" },
  { label: "Portafolio", href: "#galeria" },
  { label: "Maestros Barberos", href: "#barberos" },
  { label: "Boutique", href: "#productos" }
];

export default function Footer() {
  const footerRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();
  const { goToBooking } = useSmartBookingNavigate();

  const { scrollYProgress } = useScroll({
    target: footerRef,
    offset: ["start end", "end end"]
  });

  const wordmarkY = useTransform(
    scrollYProgress,
    [0, 1],
    shouldReduceMotion ? [0, 0] : [36, 0]
  );

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer
      id="contacto"
      ref={footerRef}
      className="relative bg-[#070709] border-t border-[#F5F2EB]/12 pt-20 pb-10 overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 relative z-10">
        {/* Closing Editorial Callout */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-16 border-b border-[#F5F2EB]/10 mb-14">
          <div>
            <div className="font-editorial-mono text-xs uppercase tracking-[0.22em] text-[#C9A24A] mb-3">
              Tu Silla Está Lista
            </div>
            <h2 className="font-editorial-serif text-4xl sm:text-5xl lg:text-6xl font-semibold text-[#F5F2EB] leading-[1.02]">
              Reserva tu próximo{" "}
              <span className="italic font-medium text-[#DFBC6A]">turno hoy.</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => goToBooking()}
              className="group inline-flex items-center gap-2.5 px-7 py-4 rounded-full bg-[#C9A24A] hover:bg-[#DFBC6A] text-[#09090B] text-xs font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer"
            >
              <span>Agendar en línea</span>
              <ArrowUpRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>
            <Link
              to="/register"
              className="px-6 py-4 rounded-full border border-[#F5F2EB]/18 hover:border-[#C9A24A] text-xs font-semibold uppercase tracking-[0.14em] text-[#F5F2EB] hover:text-[#C9A24A] transition-colors"
            >
              Crear cuenta
            </Link>
          </div>
        </div>

        {/* 4-Column Architectural Directory */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 pb-16">
          {/* Brand */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg border border-[#C9A24A]/35 bg-[#0D0D10] p-1 shrink-0">
                <img
                  src="/logo.png"
                  alt="Tu Turno Barbería"
                  className="h-9 w-auto object-contain"
                />
              </div>
              <div>
                <div className="font-editorial-serif text-lg font-semibold tracking-[0.08em] text-[#F5F2EB]">
                  TU TURNO
                </div>
                <div className="font-editorial-mono text-[0.58rem] uppercase tracking-[0.26em] text-[#A19B90]">
                  Barbería de Autor
                </div>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-[#A19B90] leading-relaxed max-w-xs">
              Tradición de navaja clásica, arquitectura capilar contemporánea y gestión de citas
              en tiempo real.
            </p>
            <div className="flex items-center gap-2.5 pt-1">
              {[
                { label: "Instagram", Icon: Instagram, href: "#galeria" },
                { label: "WhatsApp", Icon: MessageCircle, href: "#contacto" },
                { label: "Correo", Icon: Mail, href: "mailto:contacto@tuturnobarber.com" }
              ].map(({ label, Icon, href }) => (
                <a
                  key={label}
                  href={href}
                  aria-label={label}
                  className="w-9 h-9 rounded-full border border-[#F5F2EB]/12 flex items-center justify-center text-[#A19B90] hover:text-[#C9A24A] hover:border-[#C9A24A] transition-colors"
                >
                  <Icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Navigation */}
          <div className="lg:col-span-3">
            <h3 className="font-editorial-mono text-[0.66rem] uppercase tracking-[0.22em] text-[#C9A24A] mb-4">
              Navegación
            </h3>
            <ul className="space-y-2.5">
              {FOOTER_LINKS.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    className="text-xs sm:text-sm text-[#A19B90] hover:text-[#F5F2EB] transition-colors"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Hours */}
          <div className="lg:col-span-3">
            <h3 className="font-editorial-mono text-[0.66rem] uppercase tracking-[0.22em] text-[#C9A24A] mb-4">
              Horarios de Sala
            </h3>
            <div className="space-y-2.5 text-xs sm:text-sm text-[#A19B90]">
              <div className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#C9A24A] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[#F5F2EB] font-medium">Lunes a Sábado</p>
                  <p className="font-editorial-mono text-xs text-[#A19B90] mt-0.5">
                    09:00 AM — 08:00 PM
                  </p>
                </div>
              </div>
              <p className="pl-6.5 text-xs text-[#6E6960]">
                Domingos y festivos bajo cita especial.
              </p>
            </div>
          </div>

          {/* Location */}
          <div className="lg:col-span-2">
            <h3 className="font-editorial-mono text-[0.66rem] uppercase tracking-[0.22em] text-[#C9A24A] mb-4">
              Ubicación
            </h3>
            <div className="space-y-3 text-xs sm:text-sm text-[#A19B90]">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#C9A24A] shrink-0 mt-0.5" />
                <span>Av. Principal #123, Zona Centro</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-[#C9A24A] shrink-0" />
                <span className="font-editorial-mono text-xs">+57 300 123 4567</span>
              </div>
            </div>
          </div>
        </div>

        {/* Monumental Scroll-Linked Wordmark */}
        <motion.div
          aria-hidden="true"
          style={{ y: wordmarkY }}
          className="border-t border-[#F5F2EB]/10 pt-8 pb-4 overflow-hidden select-none"
        >
          <div className="font-editorial-serif text-[15vw] lg:text-[11.5rem] leading-[0.82] font-semibold tracking-[-0.03em] text-[#F5F2EB]/[0.05] text-center whitespace-nowrap">
            TU TURNO
          </div>
        </motion.div>

        {/* Legal & Back-to-top */}
        <div className="pt-6 border-t border-[#F5F2EB]/8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="font-editorial-mono text-[0.66rem] uppercase tracking-[0.16em] text-[#6E6960]">
            © {new Date().getFullYear()} Tu Turno Barbería · Todos los derechos reservados
          </p>

          <button
            type="button"
            onClick={scrollToTop}
            className="group inline-flex items-center gap-2 font-editorial-mono text-[0.68rem] uppercase tracking-[0.18em] text-[#A19B90] hover:text-[#C9A24A] transition-colors cursor-pointer"
          >
            <span>Volver al inicio</span>
            <span className="w-7 h-7 rounded-full border border-[#F5F2EB]/15 group-hover:border-[#C9A24A] flex items-center justify-center transition-colors">
              <ArrowUp className="w-3.5 h-3.5" />
            </span>
          </button>
        </div>
      </div>
    </footer>
  );
}
