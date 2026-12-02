import { describe, expect, it } from 'vitest';
import { createState, DEFAULT_CONFIG, step } from '../simulation';
import type { Command } from '../simulation';
import { currentStepIndex, lessonRecap, lessonSteps } from './lesson';

const run = (...cmds: Command[]) => cmds.reduce((s, c) => step(s, c, DEFAULT_CONFIG), createState());
const TICK: Command = { type: 'TICK' };
const submit = (orderId: string): Command => ({ type: 'SUBMIT_ORDER', orderId });
const db = (up: boolean): Command => ({ type: 'SET_COMPONENT', id: 'database', up });
const done = (s: ReturnType<typeof run>) => lessonSteps(s).map((x) => x.done);

describe('lessonSteps', () => {
  it('starts with nothing done', () => {
    expect(done(createState())).toEqual([false, false, false, false, false]);
    expect(currentStepIndex(lessonSteps(createState()))).toBe(0);
  });

  it('does not mark the healthy step done on submit alone', () => {
    expect(done(run(submit('order-1')))[0]).toBe(false);
  });

  it('marks healthy done when the order completes', () => {
    expect(done(run(submit('order-1'), TICK, TICK))).toEqual([true, false, false, false, false]);
  });

  it('does not mark database down before a healthy order', () => {
    expect(done(run(db(false)))).toEqual([false, false, false, false, false]);
  });

  it('marks db-down, then queued-retry only after a persist failure', () => {
    const base = [submit('order-1'), TICK, TICK, db(false), submit('order-2')];
    expect(done(run(...base))).toEqual([true, true, false, false, false]);
    expect(done(run(...base, TICK, TICK))).toEqual([true, true, true, false, false]);
  });

  it('marks restore done when the database is back', () => {
    const s = run(submit('order-1'), TICK, TICK, db(false), submit('order-2'), TICK, TICK, db(true));
    expect(done(s)).toEqual([true, true, true, true, false]);
  });

  it('does not complete the lesson until a duplicate is ignored', () => {
    const s = run(submit('order-1'), TICK, TICK, db(false), submit('order-2'), TICK, TICK, db(true), TICK, TICK, TICK, TICK);
    expect(done(s)).toEqual([true, true, true, true, false]);
    expect(lessonSteps(s)[4].action.id).toBe('resubmit');
  });

  it('completes the lesson after the queued order is saved and a duplicate is ignored', () => {
    const s = run(submit('order-1'), TICK, TICK, db(false), submit('order-2'), TICK, TICK, db(true), TICK, TICK, TICK, TICK, submit('order-2'));
    expect(done(s)).toEqual([true, true, true, true, true]);
    expect(currentStepIndex(lessonSteps(s))).toBe(5);
  });

  it('offers a restore with a hint when the Database is down out of order', () => {
    const s = run(db(false));
    const step0 = lessonSteps(s)[0];
    expect(step0.action.id).toBe('restore-database');
    expect(step0.hint).toBeTruthy();
    expect(lessonSteps(createState())[0].hint).toBeUndefined();
  });

  it('stays complete after a duplicate resubmit is suppressed', () => {
    const s = run(submit('order-1'), TICK, TICK, db(false), submit('order-2'), TICK, TICK, db(true), TICK, TICK, TICK, TICK, submit('order-2'));
    expect(done(s)[4]).toBe(true);
    expect(s.events.some((e) => e.type === 'DUPLICATE_SUPPRESSED')).toBe(true);
  });

  it('picks one primary action per step from simulator state', () => {
    const action = (s: ReturnType<typeof run>) => lessonSteps(s)[currentStepIndex(lessonSteps(s))].action.id;
    expect(action(createState())).toBe('submit');
    expect(action(run(submit('order-1')))).toBe('tick');
    expect(action(run(submit('order-1'), TICK, TICK))).toBe('break-database');
    expect(action(run(submit('order-1'), TICK, TICK, db(false)))).toBe('submit');
    expect(action(run(submit('order-1'), TICK, TICK, db(false), submit('order-2'), TICK, TICK))).toBe('restore-database');
    expect(action(run(submit('order-1'), TICK, TICK, db(false), submit('order-2'), TICK, TICK, db(true)))).toBe('tick');
    expect(action(run(submit('order-1'), TICK, TICK, db(false), submit('order-2'), TICK, TICK, db(true), TICK, TICK, TICK, TICK))).toBe('resubmit');
  });
});

describe('lessonRecap', () => {
  it('is all zero for an empty lab', () => {
    expect(lessonRecap(createState())).toEqual({ ordersCompleted: 0, retriesScheduled: 0, duplicatesIgnored: 0 });
  });

  it('counts completed orders, retries and ignored duplicates from events', () => {
    const s = run(submit('order-1'), TICK, TICK, db(false), submit('order-2'), TICK, TICK, db(true), TICK, TICK, TICK, TICK, submit('order-2'));
    const r = lessonRecap(s);
    expect(r.ordersCompleted).toBe(2);
    expect(r.duplicatesIgnored).toBe(1);
    expect(r.retriesScheduled).toBe(s.events.filter((e) => e.type === 'ORDER_RETRY_SCHEDULED').length);
    expect(r.retriesScheduled).toBeGreaterThan(0);
  });
});

describe('final step needs a duplicate after recovery', () => {
  const outage = [submit('order-1'), TICK, TICK, db(false), submit('order-2'), TICK, TICK, db(true)];
  const drain = [TICK, TICK, TICK, TICK, TICK, TICK];

  it('is not done by a resubmit made while the Database was down', () => {
    const s = run(submit('order-1'), TICK, TICK, db(false), submit('order-2'), submit('order-2'), TICK, TICK, db(true), ...drain);
    expect(lessonSteps(s)[4].done).toBe(false);
    expect(lessonSteps(s)[4].action.id).toBe('resubmit');
  });

  it('is not done by a resubmit made after restore but before the queue drains', () => {
    const s = run(...outage, submit('order-2'), ...drain);
    expect(lessonSteps(s)[4].done).toBe(false);
  });

  it('is done by resubmitting the recovered order after the queue drains', () => {
    const s = run(...outage, ...drain, submit('order-2'));
    expect(lessonSteps(s)[4].done).toBe(true);
  });

  it('is not done by a duplicate of an order that was never retried', () => {
    const s = run(...outage, ...drain, submit('order-1'));
    expect(lessonSteps(s)[4].done).toBe(false);
  });

  it('is still done in the normal path with an earlier unrelated duplicate', () => {
    const s = run(submit('order-1'), TICK, TICK, submit('order-1'), db(false), submit('order-2'), TICK, TICK, db(true), ...drain, submit('order-2'));
    expect(lessonSteps(s)[4].done).toBe(true);
  });
});
