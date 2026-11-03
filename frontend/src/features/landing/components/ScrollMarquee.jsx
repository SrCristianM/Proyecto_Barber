const HALLMARKS = [
  "VISAGISMO CRANEAL",
  "NAVAJA LIBRE & TOALLA AL VAPOR",
  "AGENDA EN TIEMPO REAL",
  "ACERO JAPONÉS ESTERILIZADO",
  "CORTES DE AUTOR & BARBA",
  "PUNTUALIDAD CRONOMETRADA",
  "DIAGNÓSTICO PERSONALIZADO"
];

export default function ScrollMarquee() {
  return (
    <div
      aria-hidden="true"
      className="relative bg-[#0D0D10] hairline-y py-4 overflow-hidden select-none landing-marquee-mask"
    >
      <div className="landing-marquee-track">
        {[0, 1].map((dupIdx) => (
          <div key={dupIdx} className="flex items-center shrink-0">
            {HALLMARKS.map((item, idx) => (
              <div key={`${dupIdx}-${idx}`} className="flex items-center shrink-0">
                <span className="font-editorial-mono text-[0.7rem] tracking-[0.26em] uppercase text-[#A19B90] px-7 sm:px-10">
                  {item}
                </span>
                <span className="w-1.5 h-1.5 rotate-45 bg-[#C9A24A]/70 shrink-0" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
