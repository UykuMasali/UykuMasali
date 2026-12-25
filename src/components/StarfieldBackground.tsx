import React, { useMemo } from 'react';

interface Star {
  id: number;
  left: string;
  top: string;
  size: number;
  delay: string;
  duration: string;
  warm: boolean;
}

export const StarfieldBackground: React.FC = () => {
  const stars = useMemo<Star[]>(() => {
    const items: Star[] = [];
    for (let i = 0; i < 42; i++) {
      // Deterministik dağılım (render flicker olmadan)
      const seed = (i * 9301 + 49297) % 233280;
      const r1 = seed / 233280;
      const r2 = ((i * 4231 + 12347) % 233280) / 233280;
      const r3 = ((i * 7919 + 8191) % 233280) / 233280;
      items.push({
        id: i,
        left: `${(r1 * 100).toFixed(2)}%`,
        top: `${(r2 * 88).toFixed(2)}%`,
        size: r3 > 0.78 ? 3 : r3 > 0.4 ? 2 : 1.5,
        delay: `${(r1 * 5).toFixed(2)}s`,
        duration: `${(3.2 + r2 * 4.5).toFixed(2)}s`,
        warm: i % 3 === 0,
      });
    }
    return items;
  }, []);

  return (
    <div
      className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden night-sky-bg"
      aria-hidden="true"
    >
      {/* Yumuşak ay halesi */}
      <div className="absolute -top-24 -right-24 h-80 w-80 rounded-full bg-[#F6C453]/10 blur-3xl" />
      <div className="absolute top-1/3 -left-32 h-96 w-96 rounded-full bg-[#4F6CE6]/10 blur-3xl" />

      {stars.map((star) => (
        <span
          key={star.id}
          className="star-dot absolute rounded-full"
          style={
            {
              left: star.left,
              top: star.top,
              width: `${star.size}px`,
              height: `${star.size}px`,
              backgroundColor: star.warm ? '#FFE6A3' : '#DCE4FF',
              boxShadow: star.warm ? '0 0 8px rgba(246,196,83,0.45)' : '0 0 6px rgba(220,228,255,0.35)',
              '--twinkle-duration': star.duration,
              '--twinkle-delay': star.delay,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
};
