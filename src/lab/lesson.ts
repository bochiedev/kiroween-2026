import { lessonFacts } from '../simulation';
import type { SimState } from '../simulation';

export type LessonActionId = 'submit' | 'tick' | 'break-database' | 'restore-database';

export interface LessonAction {
  id: LessonActionId;
  label: string;
}

export interface LessonStep {
  id: 'healthy' | 'db-down' | 'queued-retry' | 'restore' | 'exactly-once';
  title: string;
  instruction: string;
  /** Plain-language what to do. */
  explain: string;
  /** Plain-language why it matters. */
  why: string;
  /** The one primary action for this step, chosen from the current simulator state. */
  action: LessonAction;
  done: boolean;
}

export interface LessonRecap {
  ordersCompleted: number;
  retriesScheduled: number;
  duplicatesIgnored: number;
}

/** Recap numbers are counted from simulator events and facts only. */
export function lessonRecap(state: SimState): LessonRecap {
  const facts = lessonFacts(state);
  return {
    ordersCompleted: facts.completedCount,
    retriesScheduled: state.events.filter((e) => e.type === 'ORDER_RETRY_SCHEDULED').length,
    duplicatesIgnored: facts.duplicateSuppressedCount,
  };
}

/**
 * A step is done only when simulator facts say so. Each later step also needs the earlier one,
 * so the lesson cannot be finished out of order. Reset clears the log, which clears the progress.
 */
export function lessonSteps(state: SimState): LessonStep[] {
  const facts = lessonFacts(state);
  const count = (type: string) => state.events.filter((e) => e.type === type).length;
  const dbWentDown = state.events.some((e) => e.type === 'COMPONENT_DOWN' && e.component === 'database');
  const persistedEvents = count('ORDER_PERSISTED');

  const healthy = facts.completedCount > 0;
  const dbDown = healthy && dbWentDown;
  const queuedRetry = dbDown && facts.persistFailureCount > 0;
  const restore = queuedRetry && !facts.databaseDown;
  const exactlyOnce =
    restore &&
    facts.recovered &&
    facts.completedCount >= 2 &&
    persistedEvents === facts.completedCount &&
    Object.keys(state.persisted).length === facts.completedCount;

  const waiting = facts.queueDepth > 0;
  const submit = (label: string): LessonAction => ({ id: waiting ? 'tick' : 'submit', label: waiting ? 'Move time forward' : label });

  return [
    {
      id: 'healthy',
      title: 'Run a healthy order',
      instruction: 'Submit an order, then advance time until it completes.',
      explain: 'Send one order through the system and move time forward until it is saved.',
      why: 'This is the normal path: API, Queue, Worker, Database. Everything is up, so the order completes.',
      action: submit('Send an order'),
      done: healthy,
    },
    {
      id: 'db-down',
      title: 'Take the Database down',
      instruction: 'Use "Take Database down".',
      explain: 'Break the Database on purpose.',
      why: 'Real systems fail. Seeing the failure first shows what the rest of the system does about it.',
      action: { id: 'break-database', label: 'Break the Database' },
      done: dbDown,
    },
    {
      id: 'queued-retry',
      title: 'Submit and watch it queue and retry',
      instruction: 'Submit another order and advance time. The save fails and the order waits in the queue.',
      explain: 'Send another order and move time forward. The save fails and the order waits in the Queue.',
      why: 'The Queue keeps the order safe and the Worker retries later, so the customer does not lose it.',
      action: submit('Send another order'),
      done: queuedRetry,
    },
    {
      id: 'restore',
      title: 'Restore the Database',
      instruction: 'Use "Restore Database".',
      explain: 'Bring the Database back.',
      why: 'The waiting order can now be saved. Nothing had to be sent again.',
      action: { id: 'restore-database', label: 'Restore the Database' },
      done: restore,
    },
    {
      id: 'exactly-once',
      title: 'Confirm exactly-once completion',
      instruction: 'Advance time until the queue is empty. Each order is saved once. Try "Resubmit last order" to see a duplicate ignored.',
      explain: 'Move time forward until the Queue is empty. Each order is saved exactly once.',
      why: 'Retries must not create duplicates. You can try Resubmit last order under Manual controls to see a duplicate ignored.',
      action: { id: 'tick', label: 'Move time forward' },
      done: exactlyOnce,
    },
  ];
}

export function currentStepIndex(steps: LessonStep[]): number {
  const i = steps.findIndex((s) => !s.done);
  return i === -1 ? steps.length : i;
}
