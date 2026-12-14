/**
 * Bespoke civic-tech SVG illustrations matching FixIt's slate/blue/emerald palette.
 */

export function HeroCivicIllustration({ className = 'w-full h-auto' }) {
  return (
    <svg
      viewBox="0 0 520 380"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Ambient glow */}
      <circle cx="260" cy="190" r="165" fill="url(#heroGlow)" opacity="0.35" />

      {/* Ground / City Base */}
      <ellipse cx="260" cy="322" rx="215" ry="22" fill="#0f172a" opacity="0.55" />
      <rect x="65" y="294" width="390" height="16" rx="8" fill="#1e293b" />

      {/* Buildings */}
      <rect x="95" y="158" width="68" height="136" rx="8" fill="#1e293b" stroke="#334155" strokeWidth="1.5" />
      <rect x="109" y="176" width="14" height="18" rx="3" fill="#38bdf8" opacity="0.65" />
      <rect x="135" y="176" width="14" height="18" rx="3" fill="#38bdf8" opacity="0.35" />
      <rect x="109" y="206" width="14" height="18" rx="3" fill="#38bdf8" opacity="0.4" />
      <rect x="135" y="206" width="14" height="18" rx="3" fill="#38bdf8" opacity="0.75" />
      <rect x="109" y="236" width="14" height="18" rx="3" fill="#38bdf8" opacity="0.55" />
      <rect x="135" y="236" width="14" height="18" rx="3" fill="#38bdf8" opacity="0.3" />

      <rect x="178" y="102" width="84" height="192" rx="10" fill="#0f172a" stroke="#3b82f6" strokeWidth="1.5" strokeOpacity="0.45" />
      <rect x="195" y="122" width="18" height="22" rx="3" fill="#60a5fa" opacity="0.7" />
      <rect x="227" y="122" width="18" height="22" rx="3" fill="#60a5fa" opacity="0.35" />
      <rect x="195" y="156" width="18" height="22" rx="3" fill="#60a5fa" opacity="0.4" />
      <rect x="227" y="156" width="18" height="22" rx="3" fill="#60a5fa" opacity="0.8" />
      <rect x="195" y="190" width="18" height="22" rx="3" fill="#60a5fa" opacity="0.65" />
      <rect x="227" y="190" width="18" height="22" rx="3" fill="#60a5fa" opacity="0.35" />
      <rect x="207" y="250" width="26" height="44" rx="4" fill="#1e3a8a" />

      <rect x="280" y="138" width="76" height="156" rx="8" fill="#1e293b" stroke="#334155" strokeWidth="1.5" />
      <rect x="296" y="158" width="16" height="16" rx="3" fill="#34d399" opacity="0.6" />
      <rect x="324" y="158" width="16" height="16" rx="3" fill="#34d399" opacity="0.3" />
      <rect x="296" y="188" width="16" height="16" rx="3" fill="#34d399" opacity="0.4" />
      <rect x="324" y="188" width="16" height="16" rx="3" fill="#34d399" opacity="0.7" />
      <rect x="296" y="218" width="16" height="16" rx="3" fill="#34d399" opacity="0.55" />

      {/* Streetlight */}
      <path d="M388 294V176C388 164 396 156 408 156H420" stroke="#94a3b8" strokeWidth="4" strokeLinecap="round" />
      <ellipse cx="420" cy="160" rx="10" ry="5" fill="#fde047" />
      <path d="M406 164L394 232H446L434 164H406Z" fill="url(#lampBeam)" opacity="0.22" />

      {/* Floating Map Pin Card */}
      <g filter="url(#cardShadow)">
        <rect x="312" y="56" width="152" height="72" rx="14" fill="#ffffff" />
        <circle cx="342" cy="92" r="16" fill="#dbeafe" />
        <path
          d="M342 82C337.58 82 334 85.58 334 90C334 96 342 103 342 103C342 103 350 96 350 90C350 85.58 346.42 82 342 82ZM342 93C340.34 93 339 91.66 339 90C339 88.34 340.34 87 342 87C343.66 87 345 88.34 345 90C345 91.66 343.66 93 342 93Z"
          fill="#2563eb"
        />
        <rect x="368" y="76" width="76" height="9" rx="4.5" fill="#0f172a" />
        <rect x="368" y="92" width="52" height="7" rx="3.5" fill="#94a3b8" />
        <rect x="368" y="106" width="42" height="10" rx="5" fill="#dcfce7" />
        <rect x="374" y="109" width="30" height="4" rx="2" fill="#16a34a" />
      </g>

      {/* Floating Resolved Card */}
      <g filter="url(#cardShadow)">
        <rect x="52" y="76" width="148" height="64" rx="14" fill="#ffffff" />
        <circle cx="80" cy="108" r="15" fill="#d1fae5" />
        <path d="M74 108L78 112L87 103" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="104" y="94" width="76" height="8" rx="4" fill="#0f172a" />
        <rect x="104" y="108" width="58" height="7" rx="3.5" fill="#64748b" />
      </g>

      <defs>
        <radialGradient id="heroGlow" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(260 190) rotate(90) scale(165)">
          <stop stopColor="#3b82f6" />
          <stop offset="1" stopColor="#0f172a" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="lampBeam" x1="420" y1="164" x2="420" y2="232" gradientUnits="userSpaceOnUse">
          <stop stopColor="#fde047" />
          <stop offset="1" stopColor="#fde047" stopOpacity="0" />
        </linearGradient>
        <filter id="cardShadow" x="40" y="48" width="440" height="120" filterUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
          <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#020617" floodOpacity="0.28" />
        </filter>
      </defs>
    </svg>
  );
}

export function ReportBannerIllustration({ className = 'w-44 h-32' }) {
  return (
    <svg viewBox="0 0 220 150" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <rect x="20" y="22" width="136" height="106" rx="14" fill="#eff6ff" stroke="#bfdbfe" strokeWidth="1.5" />
      <rect x="36" y="42" width="72" height="10" rx="5" fill="#2563eb" />
      <rect x="36" y="62" width="100" height="8" rx="4" fill="#93c5fd" />
      <rect x="36" y="78" width="84" height="8" rx="4" fill="#bfdbfe" />
      <rect x="36" y="98" width="54" height="16" rx="8" fill="#2563eb" />
      {/* Camera / Map Pin Badge */}
      <circle cx="164" cy="64" r="32" fill="#dbeafe" stroke="#ffffff" strokeWidth="4" />
      <path
        d="M164 49C157.37 49 152 54.37 152 61C152 70 164 81 164 81C164 81 176 70 176 61C176 54.37 170.63 49 164 49ZM164 65.5C161.51 65.5 159.5 63.49 159.5 61C159.5 58.51 161.51 56.5 164 56.5C166.49 56.5 168.5 58.51 168.5 61C168.5 63.49 166.49 65.5 164 65.5Z"
        fill="#2563eb"
      />
      <circle cx="178" cy="112" r="18" fill="#d1fae5" stroke="#ffffff" strokeWidth="3" />
      <path d="M171 112L176 117L185 108" stroke="#059669" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function TrackIllustration({ className = 'w-48 h-36' }) {
  return (
    <svg viewBox="0 0 220 150" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <circle cx="110" cy="75" r="58" fill="#eff6ff" />
      <path d="M56 96C80 96 86 54 114 54C142 54 146 96 168 96" stroke="#93c5fd" strokeWidth="4" strokeDasharray="6 6" strokeLinecap="round" />
      <circle cx="56" cy="96" r="10" fill="#f59e0b" stroke="#ffffff" strokeWidth="3" />
      <circle cx="114" cy="54" r="12" fill="#2563eb" stroke="#ffffff" strokeWidth="3" />
      <circle cx="168" cy="96" r="12" fill="#10b981" stroke="#ffffff" strokeWidth="3" />
      <path d="M163 96L166.5 99.5L173.5 92.5" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function AdminDashboardIllustration({ className = 'w-44 h-32' }) {
  return (
    <svg viewBox="0 0 220 150" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <rect x="24" y="24" width="172" height="104" rx="14" fill="#ffffff" fillOpacity="0.12" stroke="#ffffff" strokeOpacity="0.2" />
      {/* Mini Bar Chart */}
      <rect x="44" y="84" width="18" height="28" rx="4" fill="#60a5fa" />
      <rect x="70" y="64" width="18" height="48" rx="4" fill="#34d399" />
      <rect x="96" y="72" width="18" height="40" rx="4" fill="#fbbf24" />
      <rect x="122" y="48" width="18" height="64" rx="4" fill="#38bdf8" />
      {/* Shield Check */}
      <circle cx="166" cy="64" r="22" fill="#10b981" fillOpacity="0.2" />
      <path d="M158 64L164 70L175 58" stroke="#34d399" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function EmptyStateIllustration({ className = 'w-36 h-28' }) {
  return (
    <svg viewBox="0 0 180 130" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <circle cx="90" cy="65" r="48" fill="#f1f5f9" />
      <rect x="52" y="42" width="76" height="52" rx="10" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
      <rect x="64" y="54" width="38" height="7" rx="3.5" fill="#94a3b8" />
      <rect x="64" y="67" width="52" height="6" rx="3" fill="#cbd5e1" />
      <rect x="64" y="79" width="28" height="6" rx="3" fill="#e2e8f0" />
    </svg>
  );
}
