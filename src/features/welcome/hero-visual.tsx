interface FloatingBadge {
  label: string
  className: string
}

const BADGES: FloatingBadge[] = [
  {
    label: 'Fresh ingredients',
    className: 'left-[2%] top-[7%]',
  },
  {
    label: 'Plan smarter',
    className: 'right-[1%] top-[62%]',
  },
  {
    label: 'Budget friendly',
    className: 'bottom-[3%] right-[2%]',
  },
]

/** Art-directed hero composition: photograph, organic shapes, ingredient cutouts and badges. */
export function HeroVisual() {
  return (
    <div className="relative mx-auto aspect-[4/5] w-full max-w-[620px] lg:aspect-[5/5.2]">
      {/* Layered organic background shapes */}
      <div
        aria-hidden="true"
        className="absolute left-[2%] top-[8%] size-64 rounded-organic bg-sage-light/80 sm:size-80"
      />
      <div
        aria-hidden="true"
        className="absolute bottom-[6%] right-[0%] size-72 rounded-organic-alt bg-terracotta/10 sm:size-96"
      />
      <div
        aria-hidden="true"
        className="absolute left-[12%] top-[4%] size-40 rounded-full bg-peach/30 blur-2xl"
      />
      <div
        aria-hidden="true"
        className="absolute bottom-[12%] right-[8%] size-32 rounded-full bg-sage-light/50 blur-xl"
      />

      {/* Dark charcoal backdrop for depth */}
      <div
        aria-hidden="true"
        className="absolute inset-[6%_2%_9%_3%] rotate-[-2deg] rounded-organic bg-charcoal shadow-editorial"
      />

      {/* Forest green frame */}
      <div
        aria-hidden="true"
        className="absolute inset-[7%_4%_8%_11%] rotate-[-3deg] rounded-organic bg-forest shadow-editorial"
      />

      {/* Main hero photograph */}
      <img
        src="/images/hero-bowl.jpg"
        alt="A colourful healthy grain bowl with fresh vegetables and greens"
        width={1200}
        height={1500}
        fetchPriority="high"
        decoding="async"
        className="absolute inset-[8%_7%_9%_12%] h-[83%] w-[81%] rounded-organic object-cover shadow-editorial"
      />

      {/* Floating ingredient cutouts — arranged naturally */}
      <img
        src="/images/ingredients/tomato.svg"
        alt=""
        aria-hidden="true"
        width={120}
        height={120}
        className="absolute left-[-2%] top-[13%] w-20 rotate-[-18deg] drop-shadow-xl sm:w-28"
      />
      <img
        src="/images/ingredients/lemon.svg"
        alt=""
        aria-hidden="true"
        width={120}
        height={120}
        className="absolute right-[-1%] top-[5%] w-20 rotate-[14deg] drop-shadow-xl sm:w-24"
      />
      <img
        src="/images/ingredients/avocado.svg"
        alt=""
        aria-hidden="true"
        width={120}
        height={120}
        className="absolute bottom-[15%] left-[-1%] w-24 rotate-[9deg] drop-shadow-xl sm:w-28"
      />
      <img
        src="/images/ingredients/herb.svg"
        alt=""
        aria-hidden="true"
        width={120}
        height={120}
        className="absolute right-[1%] top-[42%] w-16 rotate-[-24deg] drop-shadow-lg sm:w-20"
      />
      <img
        src="/images/ingredients/carrot.svg"
        alt=""
        aria-hidden="true"
        width={120}
        height={120}
        className="absolute bottom-[3%] right-[14%] w-20 rotate-[18deg] drop-shadow-xl sm:w-24"
      />
      <img
        src="/images/ingredients/broccoli.svg"
        alt=""
        aria-hidden="true"
        width={120}
        height={120}
        className="absolute top-[22%] right-[3%] w-24 rotate-[-8deg] drop-shadow-xl sm:w-32"
      />
      <img
        src="/images/ingredients/strawberry.svg"
        alt=""
        aria-hidden="true"
        width={120}
        height={120}
        className="absolute top-[36%] left-[-3%] w-20 rotate-[12deg] drop-shadow-xl sm:w-24"
      />
      <img
        src="/images/ingredients/spinach.svg"
        alt=""
        aria-hidden="true"
        width={120}
        height={120}
        className="absolute bottom-[28%] left-[4%] w-16 rotate-[-15deg] drop-shadow-lg sm:w-20"
      />
      <img
        src="/images/ingredients/basil.svg"
        alt=""
        aria-hidden="true"
        width={120}
        height={120}
        className="absolute bottom-[6%] left-[16%] w-18 rotate-[6deg] drop-shadow-xl sm:w-22"
      />

      {/* Floating information badges */}
      {BADGES.map((badge) => (
        <div
          key={badge.label}
          className={`absolute ${badge.className} z-20 rounded-full border border-white/70 bg-white/90 px-3.5 py-1.5 text-caption font-semibold text-forest shadow-raised backdrop-blur-sm`}
        >
          {badge.label}
        </div>
      ))}

      {/* Bottom context card */}
      <div className="absolute bottom-[1%] left-[12%] z-20 max-w-[240px] rounded-2xl border border-white/60 bg-white/95 px-4 py-3 shadow-raised backdrop-blur sm:left-[8%] sm:px-5 sm:py-4">
        <p className="text-caption font-semibold uppercase tracking-[0.16em] text-terracotta-deep">
          Built around real life
        </p>
        <p className="mt-1 font-display text-lg font-semibold text-forest">
          Pantry to plate to plan
        </p>
      </div>
    </div>
  )
}
