import { useId } from 'react';

/** Official Mottadams Lock mark. `simple` drops the swoosh and document lines for small sizes. */
export function LogoMark({ size = 40, simple, className = '' }) {
  const id = useId().replace(/:/g, '');
  const small = simple ?? size <= 44;
  const tf = small ? 'translate(256 262) scale(1.12) translate(-256 -256)' : undefined;
  return (
    <svg viewBox="0 0 512 512" width={size} height={size} className={className} role="img" aria-label="Mottadams Lock">
      <defs>
        <linearGradient id={`${id}bg`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1A4A91" /><stop offset="1" stopColor="#0C2C5C" /></linearGradient>
        <linearGradient id={`${id}sw`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#22D3EE" /><stop offset="1" stopColor="#2F80ED" /></linearGradient>
        <linearGradient id={`${id}lk`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3D8FF7" /><stop offset="1" stopColor="#2370D6" /></linearGradient>
      </defs>
      <rect width="512" height="512" rx="116" fill={`url(#${id}bg)`} />
      <g transform={tf}>
        <path d="M256 62 L410 118 V252 C410 342 346 404 256 450 C166 404 102 342 102 252 V118 Z" fill="#fff" />
        <path d="M256 90 L386 137 V250 C386 326 333 380 256 421 C179 380 126 326 126 250 V137 Z" fill="#14407F" />
        <path d="M208 150 H282 L318 186 V300 a14 14 0 0 1 -14 14 H208 a14 14 0 0 1 -14 -14 V164 a14 14 0 0 1 14 -14 Z" fill="#fff" />
        <path d="M282 150 L318 186 H296 a14 14 0 0 1 -14 -14 Z" fill="#BCD2F3" />
        {!small && (<>
          <rect x="212" y="208" width="88" height="10" rx="5" fill="#A9C4EE" />
          <rect x="212" y="232" width="88" height="10" rx="5" fill="#A9C4EE" />
          <rect x="212" y="256" width="56" height="10" rx="5" fill="#A9C4EE" />
        </>)}
        <path d="M284 330 V312 a26 26 0 0 1 52 0 V330" fill="none" stroke="#fff" strokeWidth="22" strokeLinecap="round" />
        <path d="M284 330 V312 a26 26 0 0 1 52 0 V330" fill="none" stroke="#2F80ED" strokeWidth="10" strokeLinecap="round" />
        <rect x="264" y="326" width="92" height="74" rx="16" fill={`url(#${id}lk)`} stroke="#fff" strokeWidth="9" />
        <circle cx="310" cy="356" r="9" fill="#fff" />
        <rect x="306.5" y="360" width="7" height="20" rx="3.5" fill="#fff" />
        {!small && <path d="M70 372 C170 452 330 462 448 316 C388 418 214 470 70 372 Z" fill={`url(#${id}sw)`} />}
      </g>
    </svg>
  );
}

export function Logo({ light = false, size = 40, tagline = false, className = '' }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <LogoMark size={size} />
      <div className="leading-tight">
        <div className={`font-extrabold tracking-[.12em] text-[15px] ${light ? 'text-white' : 'text-navy'}`}>MOTTADAMS LOCK</div>
        {tagline && <div className={`text-[11px] font-medium mt-0.5 ${light ? 'text-sky-200' : 'text-ink-soft'}`}>Your Documents. Your Security. Your Control.</div>}
      </div>
    </div>
  );
}
