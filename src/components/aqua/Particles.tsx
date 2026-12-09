const dots = Array.from({ length: 16 }, (_, i) => ({
  left: (i * 61) % 100, size: 4 + ((i * 7) % 9), dur: 14 + ((i * 5) % 12), delay: (i * 3) % 14,
}));
export function Particles() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      {dots.map((d, i) => (
        <span key={i} className="animate-float-up absolute -bottom-6 rounded-full bg-cyan/30 blur-[1px]"
          style={{ left: `${d.left}%`, width: d.size, height: d.size, animationDuration: `${d.dur}s`, animationDelay: `${d.delay}s` }} />
      ))}
    </div>
  );
}
