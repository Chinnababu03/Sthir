interface LandscapeSceneProps {
  palette?: 'sunrise' | 'midday' | 'dusk'
}

const palettes = {
  sunrise: {
    sky0: '#fdece0',
    sky1: '#fad7bd',
    sky2: '#f4c2a1',
    sun0: '#fff6e8',
    sun1: '#f9d9a0',
    sunCore: '#fff3da',
    sunY: 230,
    far0: '#dcd0ee',
    far1: '#b8a9d9',
    near0: '#b3c89d',
    near1: '#7f9a6a',
    lake0: '#f4c2a1',
    lake1: '#9caf88',
    label: 'Sunrise over mountains and a calm lake',
  },
  midday: {
    sky0: '#eaf2ee',
    sky1: '#dcebe2',
    sky2: '#f5ede1',
    sun0: '#ffffff',
    sun1: '#fef3d6',
    sunCore: '#fffdf4',
    sunY: 165,
    far0: '#cbd8e2',
    far1: '#a8bbc8',
    near0: '#b7cca0',
    near1: '#7d9968',
    lake0: '#dcebe2',
    lake1: '#9caf88',
    label: 'Soft midday sky over sage hills and a calm lake',
  },
  dusk: {
    sky0: '#352e52',
    sky1: '#655482',
    sky2: '#c99c94',
    sun0: '#fde2cc',
    sun1: '#e6a694',
    sunCore: '#fff0e0',
    sunY: 255,
    far0: '#4a4168',
    far1: '#2e2745',
    near0: '#3e4c4a',
    near1: '#24302f',
    lake0: '#a9818d',
    lake1: '#2c2640',
    label: 'Quiet dusk sky with lavender hills and fading light',
  },
} as const

export function LandscapeScene({ palette = 'sunrise' }: LandscapeSceneProps) {
  const c = palettes[palette]

  return (
    <svg
      viewBox="0 0 1200 420"
      className="absolute inset-0 h-full w-full"
      preserveAspectRatio="xMidYMax slice"
      role="img"
      aria-label={c.label}
    >
      <defs>
        <linearGradient id={`sky-${palette}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={c.sky0} />
          <stop offset="48%" stopColor={c.sky1} />
          <stop offset="100%" stopColor={c.sky2} />
        </linearGradient>
        <radialGradient id={`sun-${palette}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={c.sun0} />
          <stop offset="58%" stopColor={c.sun1} />
          <stop offset="100%" stopColor={c.sky2} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`mountainFar-${palette}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={c.far0} />
          <stop offset="100%" stopColor={c.far1} />
        </linearGradient>
        <linearGradient id={`mountainNear-${palette}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={c.near0} />
          <stop offset="100%" stopColor={c.near1} />
        </linearGradient>
        <linearGradient id={`lake-${palette}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={c.lake0} stopOpacity="0.65" />
          <stop offset="100%" stopColor={c.lake1} stopOpacity="0.6" />
        </linearGradient>
      </defs>

      <rect width="1200" height="420" fill={`url(#sky-${palette})`} />

      {palette === 'dusk' ? (
        <g fill="#f5ede1" opacity="0.75">
          <circle cx="180" cy="60" r="1.8" />
          <circle cx="340" cy="95" r="1.4" />
          <circle cx="510" cy="48" r="1.6" />
          <circle cx="760" cy="70" r="1.9" />
          <circle cx="940" cy="52" r="1.3" />
          <circle cx="1090" cy="110" r="1.6" />
        </g>
      ) : null}

      <circle cx="600" cy={c.sunY} r="145" fill={`url(#sun-${palette})`} />
      <circle cx="600" cy={c.sunY} r="54" fill={c.sunCore} opacity="0.92" />

      <path
        d="M0 260 L140 150 L260 260 L380 170 L520 260 L640 180 L780 260 L920 160 L1060 260 L1200 190 L1200 300 L0 300 Z"
        fill={`url(#mountainFar-${palette})`}
        opacity="0.7"
      />

      <path
        d="M0 300 L120 210 L220 290 L340 200 L470 300 L600 220 L740 300 L880 215 L1020 300 L1200 230 L1200 340 L0 340 Z"
        fill={`url(#mountainNear-${palette})`}
        opacity="0.86"
      />

      <rect y="330" width="1200" height="90" fill={`url(#lake-${palette})`} />
      <ellipse cx="600" cy="342" rx="130" ry="10" fill={c.sunCore} opacity="0.32" />

      <g opacity="0.9">
        <circle cx="120" cy="380" r="22" fill={palette === 'dusk' ? '#3d524c' : '#9caf88'} />
        <rect x="112" y="380" width="16" height="30" fill={palette === 'dusk' ? '#4a3d36' : '#8a6a4e'} />
        <circle cx="1080" cy="390" r="18" fill={palette === 'dusk' ? '#4a6058' : '#b3c89d'} />
        <rect x="1073" y="390" width="14" height="24" fill={palette === 'dusk' ? '#4a3d36' : '#8a6a4e'} />
      </g>

      <g opacity="0.75">
        <circle cx="260" cy="400" r="4" fill="#edadb8" />
        <circle cx="280" cy="406" r="3" fill="#f4c2a1" />
        <circle cx="950" cy="404" r="4" fill="#edadb8" />
        <circle cx="970" cy="398" r="3" fill="#f4c2a1" />
      </g>
    </svg>
  )
}
