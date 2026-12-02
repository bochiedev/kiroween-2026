import './lab.css';
import { lazy, Suspense, useState } from 'react';
import { ArchitectureView } from './ArchitectureView';
import { ControlPanel } from './ControlPanel';
import { announcement } from './announce';
import { LiveRegion } from './LiveRegion';
import { MissionPanel } from './MissionPanel';
import { OrderInspector } from './OrderInspector';
import { ReplayControls } from './ReplayControls';
import { replayPositions, stateAtPosition, statesMatch } from './replayView';
import { Timeline } from './Timeline';
import { useSimulation } from './useSimulation';

// Camera code is a separate chunk, requested only in physical mode.
const CameraPanel = lazy(() => import('../camera/CameraPanel'));

export default function Lab({ mode }: { mode: 'digital' | 'physical' }) {
  const sim = useSimulation();
  const [cursor, setCursor] = useState<number | null>(null);

  const positions = replayPositions(sim.state.events);
  const replaying = cursor !== null;
  const at = replaying ? Math.min(cursor, positions.length - 1) : positions.length - 1;
  const view = replaying ? stateAtPosition(sim.state.events, positions, at) : sim.state;

  return (
    <div className="lab">
      <main>
        <h1>PaperFault Lab</h1>
        <LiveRegion message={announcement(view, replaying)} />
        {mode === 'physical' && (
          <Suspense fallback={<p role="status">Loading camera panel…</p>}>
            <CameraPanel onCommand={sim.dispatch} />
          </Suspense>
        )}
        <p className="tick-line">Tick {view.tick}.</p>
        <div className="stage">
          <MissionPanel sim={sim} disabled={replaying} />
          <ArchitectureView state={view} />
        </div>
        <ControlPanel sim={sim} disabled={replaying} />
        <details className="panel details">
          <summary>Details and replay</summary>
          <h2 id="timeline-h">Timeline</h2>
          <ReplayControls
            active={replaying}
            cursor={at}
            last={positions.length - 1}
            matchesLive={replaying && at === positions.length - 1 ? statesMatch(view, sim.state) : null}
            onStart={() => {
              sim.setAutoRun(false);
              setCursor(0);
            }}
            onPrev={() => setCursor(Math.max(0, at - 1))}
            onNext={() => setCursor(Math.min(positions.length - 1, at + 1))}
            onExit={() => setCursor(null)}
          />
          <Timeline state={view} />
          <OrderInspector state={view} />
        </details>
      </main>
    </div>
  );
}
