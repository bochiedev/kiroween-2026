import { starShadows } from './stars';

const NEAR = starShadows(40, 7, ['#f4f1ff', '#49f5e8', '#ffffff']);
const MID = starShadows(70, 21, ['#f4f1ff', '#8b5cf6']);
const FAR = starShadows(110, 99, ['#9a94c4', '#f4f1ff']);

/** Decorative space scene: starfield layers, nebula and portal. CSS/SVG only. Hidden from assistive tech. */
export function Sky() {
  return (
    <div className="sky" aria-hidden="true" data-testid="sky">
      <div className="nebula nebula-a" />
      <div className="nebula nebula-b" />
      <div className="layer layer-far"><div className="stars stars-far"><i style={{ boxShadow: FAR }} /></div></div>
      <div className="layer layer-mid"><div className="stars stars-mid"><i style={{ boxShadow: MID }} /></div></div>
      <div className="layer layer-near"><div className="stars stars-near"><i style={{ boxShadow: NEAR }} /></div></div>
      <div className="warp" />
      <div className="flash" />
    </div>
  );
}

export function Portal() {
  return (
    <div className="portal-wrap" aria-hidden="true">
      <div className="portal-glow" />
      <svg className="portal" viewBox="0 0 400 400" focusable="false" aria-hidden="true">
        <defs>
          <radialGradient id="pf-core" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#49f5e8" stopOpacity="0.9" />
            <stop offset="55%" stopColor="#8b5cf6" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#170d2b" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="pf-hole" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#000" />
            <stop offset="70%" stopColor="#080911" />
            <stop offset="100%" stopColor="#170d2b" />
          </radialGradient>
        </defs>
        <circle cx="200" cy="200" r="195" fill="url(#pf-core)" />
        <g className="ring ring-a">
          <circle cx="200" cy="200" r="175" fill="none" stroke="#8b5cf6" strokeWidth="6" strokeDasharray="40 18" />
        </g>
        <g className="ring ring-b">
          <circle cx="200" cy="200" r="148" fill="none" stroke="#49f5e8" strokeWidth="4" strokeDasharray="12 14" />
        </g>
        <g className="ring ring-c">
          <circle cx="200" cy="200" r="122" fill="none" stroke="#ff7518" strokeWidth="3" strokeDasharray="70 30 6 30" />
        </g>
        <circle className="core" cx="200" cy="200" r="92" fill="url(#pf-hole)" stroke="#ff7518" strokeWidth="3" />
        <path d="M200 124 L186 172 L212 192 L192 276" fill="none" stroke="#ff7518" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div className="orbit orbit-a"><span className="glyph glyph-card" /></div>
      <div className="orbit orbit-b"><span className="glyph glyph-card alt" /></div>
      <div className="orbit orbit-c">
        <svg className="ghost" viewBox="0 0 24 24" focusable="false" aria-hidden="true">
          <path d="M12 2c-4 0-7 3-7 7v11l2.5-2 2.3 2 2.2-2 2.2 2 2.3-2 2.5 2V9c0-4-3-7-7-7z" fill="#f4f1ff" fillOpacity=".85" />
          <circle cx="9" cy="10" r="1.4" fill="#080911" />
          <circle cx="15" cy="10" r="1.4" fill="#080911" />
        </svg>
      </div>
    </div>
  );
}
