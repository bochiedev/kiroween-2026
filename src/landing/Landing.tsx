import { useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import './landing.css';
import { Portal, Sky } from './Portal';
import { isPlainClick, shouldAnimate, TRANSITION_MS } from './motion';

const LAB_PATH = '/lab?mode=digital';
const warmLab = () => {
  void import('../lab/Lab');
};

export function Landing({ navigate }: { navigate: (to: string) => void }) {
  const [entering, setEntering] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const root = useRef<HTMLElement>(null);
  const raf = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Small pointer parallax: sets two CSS variables, layers move by transform only.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;
    const onMove = (e: PointerEvent) => {
      if (raf.current) return;
      raf.current = window.requestAnimationFrame(() => {
        raf.current = 0;
        el.style.setProperty('--px', (e.clientX / window.innerWidth - 0.5).toFixed(3));
        el.style.setProperty('--py', (e.clientY / window.innerHeight - 0.5).toFixed(3));
      });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.cancelAnimationFrame(raf.current);
    };
  }, []);

  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (!isPlainClick(e)) return; // let the browser open a new tab or window
    e.preventDefault();
    if (entering) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!shouldAnimate(reduced, true)) {
      navigate(LAB_PATH);
      return;
    }
    setEntering(true);
    warmLab();
    timer.current = window.setTimeout(() => navigate(LAB_PATH), TRANSITION_MS);
  };

  return (
    <main ref={root} className={entering ? 'landing portal-entering warp-active' : 'landing'} data-entering={entering}>
      <Sky />
      <Portal />
      <div className="landing-copy">
        <h1>PaperFault: Learn by Breaking</h1>
        <p>Break a small order system on purpose, watch it fail, then watch it recover.</p>
        <a className="cta" href={LAB_PATH} onClick={onClick} onMouseEnter={warmLab} onFocus={warmLab}>
          ENTER THE LAB
        </a>
      </div>
    </main>
  );
}
