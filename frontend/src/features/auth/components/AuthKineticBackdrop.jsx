import { motion, useTransform } from "motion/react";

const SIDE_MOTES = [
  { id: "m1", left: "5.5%", bottom: "6%", size: 3, dur: "13s", delay: "0s" },
  { id: "m2", left: "11.5%", bottom: "14%", size: 2.5, dur: "16s", delay: "2.8s" },
  { id: "m3", left: "15.5%", bottom: "4%", size: 2, dur: "14.5s", delay: "5.2s" },
  { id: "m4", left: "8.2%", bottom: "22%", size: 3, dur: "18s", delay: "7.5s" },
  { id: "m5", left: "85.5%", bottom: "10%", size: 2.5, dur: "15s", delay: "1.4s" },
  { id: "m6", left: "90.8%", bottom: "5%", size: 3, dur: "13.5s", delay: "4.1s" },
  { id: "m7", left: "94.2%", bottom: "18%", size: 2, dur: "17s", delay: "6.3s" },
  { id: "m8", left: "87.8%", bottom: "24%", size: 3, dur: "19s", delay: "8.8s" }
];

function HorologyAstrolabe({ idPrefix }) {
  return (
    <svg
      viewBox="0 0 460 460"
      fill="none"
      className="w-full h-full overflow-visible"
    >
      <defs>
        <linearGradient id={`${idPrefix}-arc`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#DFBC6A" stopOpacity="0.62" />
          <stop offset="48%" stopColor="#C9A24A" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#C9A24A" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${idPrefix}-node`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFE8A3" stopOpacity="1" />
          <stop offset="55%" stopColor="#C9A24A" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#C9A24A" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Static outer architectural whisper ring */}
      <circle
        cx="230"
        cy="230"
        r="218"
        stroke="rgba(245, 242, 235, 0.06)"
        strokeWidth="1"
      />

      {/* Clockwise outer precision degree dial + luminous orbital bead */}
      <g className="auth-spin-slow">
        <circle
          cx="230"
          cy="230"
          r="198"
          stroke="rgba(201, 162, 74, 0.28)"
          strokeWidth="1.15"
          strokeDasharray="2.5 11"
        />
        <circle
          cx="230"
          cy="230"
          r="182"
          stroke={`url(#${idPrefix}-arc)`}
          strokeWidth="1.35"
          strokeDasharray="260 900"
          strokeLinecap="round"
        />
        {/* Glowing orbital brass node */}
        <circle cx="230" cy="48" r="7" fill={`url(#${idPrefix}-node)`} />
        <circle cx="230" cy="48" r="2.2" fill="#FFF3CC" />
      </g>

      {/* Counter-rotating inscribed tailor's proportion square & compass ring */}
      <g className="auth-spin-reverse">
        <circle
          cx="230"
          cy="230"
          r="146"
          stroke="rgba(245, 242, 235, 0.09)"
          strokeWidth="1"
        />
        <rect
          x="127"
          y="127"
          width="206"
          height="206"
          stroke="rgba(201, 162, 74, 0.22)"
          strokeWidth="1"
        />
        <rect
          x="127"
          y="127"
          width="206"
          height="206"
          transform="rotate(45 230 230)"
          stroke="rgba(201, 162, 74, 0.14)"
          strokeWidth="1"
        />
        {/* Cardinal brass diamond markers */}
        <polygon points="230,79 234,84 230,89 226,84" fill="rgba(223, 188, 106, 0.65)" />
        <polygon points="230,371 234,376 230,381 226,376" fill="rgba(223, 188, 106, 0.65)" />
        <polygon points="79,230 84,226 89,230 84,234" fill="rgba(223, 188, 106, 0.65)" />
        <polygon points="371,230 376,226 381,230 376,234" fill="rgba(223, 188, 106, 0.65)" />
      </g>

      {/* Inner tilted meridian ellipse */}
      <g transform="rotate(-28 230 230)">
        <ellipse
          cx="230"
          cy="230"
          rx="168"
          ry="74"
          stroke="rgba(201, 162, 74, 0.18)"
          strokeWidth="1"
          strokeDasharray="6 6"
        />
      </g>
    </svg>
  );
}

export default function AuthKineticBackdrop({
  smoothWinX,
  smoothWinY,
  finePointer,
  shouldReduceMotion
}) {
  // Subtle multi-plane cursor parallax (GPU transform only, zero React re-renders)
  const slowX = useTransform(smoothWinX, [0, 1920], finePointer && !shouldReduceMotion ? [14, -14] : [0, 0]);
  const slowY = useTransform(smoothWinY, [0, 1080], finePointer && !shouldReduceMotion ? [10, -10] : [0, 0]);
  const fastX = useTransform(smoothWinX, [0, 1920], finePointer && !shouldReduceMotion ? [-22, 22] : [0, 0]);
  const fastY = useTransform(smoothWinY, [0, 1080], finePointer && !shouldReduceMotion ? [-16, 16] : [0, 0]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
    >
      {/* 1. Architectural Blueprint Grid + Tactile Studio Grain */}
      <div className="absolute inset-0 auth-architectural-grid" />
      <div className="absolute inset-0 landing-grain-overlay opacity-40" />

      {/* 2. Breathing Volumetric Brass & Amber Auroras */}
      <div className="auth-orb-a absolute -top-36 -left-32 w-[620px] h-[620px] rounded-full bg-[radial-gradient(circle,rgba(201,162,74,0.16)_0%,rgba(201,162,74,0.04)_45%,transparent_72%)] blur-3xl" />
      <div className="auth-orb-b absolute -bottom-44 -right-32 w-[660px] h-[660px] rounded-full bg-[radial-gradient(circle,rgba(223,188,106,0.14)_0%,rgba(201,162,74,0.035)_45%,transparent_72%)] blur-3xl" />

      {/* 3. Sweeping Diagonal Brass Light Filaments */}
      <div
        className="auth-diagonal-beam absolute top-[18%] -left-[20%] w-[520px] h-[1px] bg-gradient-to-r from-transparent via-[#DFBC6A]/45 to-transparent"
        style={{ animationDelay: "0s" }}
      />
      <div
        className="auth-diagonal-beam absolute top-[68%] left-[35%] w-[560px] h-[1px] bg-gradient-to-r from-transparent via-[#C9A24A]/40 to-transparent"
        style={{ animationDelay: "5.5s" }}
      />

      {/* 4. Left & Right Symmetrical Horology Astrolabes (Visagismo & Cronometría) */}
      <motion.div
        style={{ x: slowX, y: slowY }}
        className="hidden md:block absolute top-1/2 -translate-y-1/2 -left-44 lg:-left-32 xl:-left-16 2xl:left-6 w-[380px] h-[380px] xl:w-[450px] xl:h-[450px] opacity-85"
      >
        <HorologyAstrolabe idPrefix="astrolabe-left" />
      </motion.div>

      <motion.div
        style={{ x: slowX, y: slowY }}
        className="hidden md:block absolute top-1/2 -translate-y-1/2 -right-44 lg:-right-32 xl:-right-16 2xl:right-6 w-[380px] h-[380px] xl:w-[450px] xl:h-[450px] opacity-85"
      >
        <HorologyAstrolabe idPrefix="astrolabe-right" />
      </motion.div>

      {/* 5. Floating Geometric Brass Prisms in Outer Studio Wings */}
      <motion.div style={{ x: fastX, y: fastY }} className="absolute inset-0">
        {/* Top-Left Nested Rotated Brass Rhombus */}
        <div className="hidden sm:block absolute top-[11%] left-[6%] xl:left-[9%] auth-prism-float-a">
          <div className="relative w-16 h-16 xl:w-20 xl:h-20 rotate-45 border border-[#C9A24A]/35 bg-[#C9A24A]/[0.02] flex items-center justify-center shadow-[0_0_30px_rgba(201,162,74,0.08)]">
            <div className="w-10 h-10 xl:w-12 xl:h-12 border border-[#F5F2EB]/14 flex items-center justify-center">
              <span className="w-1.5 h-1.5 bg-[#DFBC6A]/80" />
            </div>
          </div>
        </div>

        {/* Bottom-Left Concentric Orbital Caliper */}
        <div className="hidden sm:block absolute bottom-[12%] left-[7%] xl:left-[10.5%] auth-prism-float-b">
          <div className="relative w-20 h-20 xl:w-24 xl:h-24 rounded-full border border-[#C9A24A]/28 flex items-center justify-center">
            <div className="w-12 h-12 xl:w-14 xl:h-14 rounded-full border border-dashed border-[#DFBC6A]/35 auth-spin-medium" />
            <span className="absolute w-full h-[1px] bg-gradient-to-r from-transparent via-[#C9A24A]/35 to-transparent -rotate-45" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#DFBC6A] shadow-[0_0_10px_#DFBC6A]" />
          </div>
        </div>

        {/* Top-Right Architectural Octagon / Prism */}
        <div className="hidden sm:block absolute top-[12%] right-[6%] xl:right-[9%] auth-prism-float-b">
          <svg
            viewBox="0 0 96 96"
            fill="none"
            className="w-20 h-20 xl:w-24 xl:h-24"
          >
            <polygon
              points="30,6 66,6 90,30 90,66 66,90 30,90 6,66 6,30"
              stroke="rgba(201, 162, 74, 0.34)"
              strokeWidth="1"
            />
            <polygon
              points="48,14 82,48 48,82 14,48"
              stroke="rgba(245, 242, 235, 0.14)"
              strokeWidth="1"
            />
            <circle cx="48" cy="48" r="14" stroke="rgba(223, 188, 106, 0.32)" strokeWidth="1" />
            <circle cx="48" cy="48" r="2.2" fill="#DFBC6A" />
          </svg>
        </div>

        {/* Bottom-Right Interlocking Brass Squares */}
        <div className="hidden sm:block absolute bottom-[13%] right-[7%] xl:right-[10%] auth-prism-float-a">
          <div className="relative w-16 h-16 xl:w-20 xl:h-20 flex items-center justify-center">
            <div className="absolute inset-1 border border-[#C9A24A]/32" />
            <div className="absolute inset-1 border border-[#DFBC6A]/24 rotate-45" />
            <span className="w-2 h-2 rotate-45 bg-[#C9A24A]/80 shadow-[0_0_10px_rgba(201,162,74,0.6)]" />
          </div>
        </div>
      </motion.div>

      {/* 6. Vertical Architectural Plumb Rails with Travelling Brass Pulse */}
      <div className="hidden xl:block absolute top-10 bottom-10 left-[3.5%] w-[1px] bg-[#F5F2EB]/[0.06] overflow-hidden">
        <div className="auth-plumb-drop-down w-full h-24 bg-gradient-to-b from-transparent via-[#DFBC6A]/85 to-transparent" />
      </div>
      <div className="hidden xl:block absolute top-10 bottom-10 right-[3.5%] w-[1px] bg-[#F5F2EB]/[0.06] overflow-hidden">
        <div className="auth-plumb-drop-up w-full h-24 bg-gradient-to-b from-transparent via-[#DFBC6A]/85 to-transparent" />
      </div>

      {/* 7. Subtle Luminous Brass Motes Rising in Side Margins */}
      {SIDE_MOTES.map((mote) => (
        <span
          key={mote.id}
          style={{
            left: mote.left,
            bottom: mote.bottom,
            width: `${mote.size}px`,
            height: `${mote.size}px`,
            "--mote-dur": mote.dur,
            "--mote-delay": mote.delay
          }}
          className="auth-mote absolute rounded-full bg-[#DFBC6A] shadow-[0_0_8px_rgba(223,188,106,0.85)]"
        />
      ))}
    </div>
  );
}
