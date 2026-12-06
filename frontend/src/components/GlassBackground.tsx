export function GlassBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#161618]"
    >
      {/* Deep charcoal-black gradient canvas with subtle smoked-glass luminance */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(110% 85% at 18% 12%, rgba(44, 44, 50, 0.72) 0%, rgba(22, 22, 24, 0) 56%), radial-gradient(90% 75% at 85% 22%, rgba(54, 50, 62, 0.34) 0%, rgba(22, 22, 24, 0) 52%), radial-gradient(100% 85% at 65% 92%, rgba(36, 34, 42, 0.55) 0%, rgba(15, 15, 17, 0.92) 78%)',
        }}
      />

      {/* Subtle smoked charcoal glow pockets to give the glass panes depth */}
      <div
        className="absolute -left-24 top-10 h-[380px] w-[380px] rounded-full opacity-22 blur-[120px]"
        style={{ background: '#463E52' }}
      />
      <div
        className="absolute right-[-110px] top-[26%] h-[300px] w-[300px] rounded-full opacity-[0.07] blur-[120px]"
        style={{ background: '#F2C14E' }}
      />
      <div
        className="absolute bottom-[-130px] left-[32%] h-[420px] w-[420px] rounded-full opacity-25 blur-[130px]"
        style={{ background: '#2A2A2F' }}
      />

      {/* Layered dark frosted-glass architectural sheets across the charcoal black field */}
      <div
        className="absolute -left-[10%] top-[-15%] h-[130%] w-[42%] -rotate-12 border-r border-white/[0.055]"
        style={{
          background:
            'linear-gradient(155deg, rgba(255, 255, 255, 0.04) 0%, rgba(38, 38, 43, 0.16) 45%, rgba(16, 16, 18, 0.22) 100%)',
          backdropFilter: 'blur(40px)',
          WebkitBackdropFilter: 'blur(40px)',
        }}
      />
      <div
        className="absolute right-[-8%] top-[-10%] h-[125%] w-[36%] -rotate-12 border-l border-white/[0.05]"
        style={{
          background:
            'linear-gradient(205deg, rgba(255, 255, 255, 0.035) 0%, rgba(30, 30, 34, 0.2) 55%, rgba(14, 14, 16, 0.3) 100%)',
          backdropFilter: 'blur(36px)',
          WebkitBackdropFilter: 'blur(36px)',
        }}
      />

      {/* Fine dark glass sheen */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(22, 22, 24, 0.15) 0%, rgba(14, 14, 16, 0.42) 100%)',
        }}
      />
    </div>
  );
}
