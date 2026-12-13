interface LogoProps {
  className?: string;
}

/** Sanchay mark: a stack of documents that accumulates toward the upper right. */
export function Logo({ className }: LogoProps) {
  return (
    <svg viewBox="0 0 32 32" className={className} role="img" aria-label="Sanchay">
      <defs>
        <linearGradient id="logo-gradient" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FB7185" />
          <stop offset="1" stopColor="#E11D48" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill="url(#logo-gradient)" />
      <rect x=".5" y=".5" width="31" height="31" rx="7.5" fill="none" stroke="#fff" strokeOpacity=".2" />
      <rect x="12" y="6.5" width="13" height="15" rx="2.5" fill="#fff" fillOpacity=".3" />
      <rect x="10" y="8.5" width="13" height="15" rx="2.5" fill="#fff" fillOpacity=".55" />
      <path d="M10.5 11H16l5 5v7.5a2.5 2.5 0 0 1-2.5 2.5h-8A2.5 2.5 0 0 1 8 23.5v-10A2.5 2.5 0 0 1 10.5 11z" fill="#fff" />
      <path d="M16 11v3a2 2 0 0 0 2 2h3z" fill="#E11D48" fillOpacity=".28" />
      <rect x="11" y="19" width="7" height="1.6" rx=".8" fill="#E11D48" fillOpacity=".35" />
      <rect x="11" y="22.2" width="5" height="1.6" rx=".8" fill="#E11D48" fillOpacity=".35" />
    </svg>
  );
}