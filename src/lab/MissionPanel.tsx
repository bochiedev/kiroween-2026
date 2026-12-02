import { describeEvent, visibleEvents } from './format';
import { currentStepIndex, lessonRecap, lessonSteps } from './lesson';
import type { LessonActionId } from './lesson';
import type { Simulation } from './useSimulation';

/**
 * Mission stepper plus one current-step card. Everything shown comes from lessonSteps (simulator facts)
 * and the latest simulator event. Nothing is timed or invented.
 */
export function MissionPanel({ sim, disabled }: { sim: Simulation; disabled: boolean }) {
  const { state } = sim;
  const steps = lessonSteps(state);
  const current = currentStepIndex(steps);
  const complete = current === steps.length;
  const step = complete ? undefined : steps[current];
  const last = visibleEvents(state.events).at(-1);
  const run: Record<LessonActionId, () => void> = {
    submit: sim.submitOrder,
    tick: sim.tick,
    'break-database': () => sim.setComponent('database', false),
    'restore-database': () => sim.setComponent('database', true),
    resubmit: sim.resubmitLast,
  };
  const recap = lessonRecap(state);

  return (
    <section aria-labelledby="mission-h" className="mission">
      <h2 id="mission-h" className="sr-only">Mission</h2>
      <p data-testid="lesson-progress" className="progress">
        {complete ? 'Lesson complete.' : `Step ${current + 1} of ${steps.length}: ${step!.title}`}
      </p>
      <ol className="stepper">
        {steps.map((s, i) => (
          <li
            key={s.id}
            data-testid={`lesson-${s.id}`}
            className={s.done ? 'done' : i === current ? 'current' : 'todo'}
            aria-current={i === current ? 'step' : undefined}
          >
            <span className="dot" aria-hidden="true">{s.done ? '✔' : i + 1}</span>
            <span className="step-title">{s.title}</span>
            <span className="step-state"> ({s.done ? 'done' : i === current ? 'current' : 'to do'})</span>
          </li>
        ))}
      </ol>
      <div className="card" data-complete={complete ? 'true' : undefined}>
        {step ? (
          <>
            <h3>{step.title}</h3>
            <p><strong>What to do:</strong> {step.explain}</p>
            <p><strong>Why it matters:</strong> {step.why}</p>
            {step.hint && <p className="note" data-testid="step-hint">{step.hint}</p>}
            <div className="row">
              <button type="button" className="primary" disabled={disabled} onClick={run[step.action.id]}>
                {step.action.label}
              </button>
              <button type="button" disabled={disabled} aria-pressed={sim.autoRun} onClick={() => sim.setAutoRun(!sim.autoRun)}>
                {sim.autoRun ? 'Pause' : 'Play'}
              </button>
            </div>
            <p className="hint">Play moves time forward by itself, one tick per second.</p>
          </>
        ) : (
          <>
            <h3>Mission complete</h3>
            <p>
              {recap.ordersCompleted} orders were each saved once, and {recap.duplicatesIgnored} repeated {recap.duplicatesIgnored === 1 ? 'submission was' : 'submissions were'} ignored.
            </p>
            <ul data-testid="recap" aria-label="Recap">
              <li>Orders completed: {recap.ordersCompleted}</li>
              <li>Retries scheduled: {recap.retriesScheduled}</li>
              <li>Duplicates ignored: {recap.duplicatesIgnored}</li>
            </ul>
            <div className="row">
              <button type="button" className="primary" disabled={disabled} onClick={sim.reset}>
                Start over
              </button>
            </div>
          </>
        )}
        {disabled && <p className="note">Paused while you replay the log.</p>}
        <p className="happened" data-testid="what-happened">
          <strong>What just happened:</strong> {last ? describeEvent(last) : 'Nothing yet. The lab is empty.'}
        </p>
      </div>
    </section>
  );
}
