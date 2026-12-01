export const cases = ['orientation', 'empty', 'interfaces'] as const;
export type CaseId = typeof cases[number];
export type Mode = 'guided' | 'explore' | 'check';
export type Route = 'story' | 'course' | 'challenge' | 'class' | 'demo';
export type Origin = { route: Route; batch?: 'backup' | 'current'; run?: string; assignment?: string; assignmentMode?: Mode; parentBatch?: string };
export type Language = 'zh' | 'en';
export type Insert = 'twin' | 'split' | 'none';
export type Direction = 'forward' | 'reverse';
export type Outcome = Direction | 'empty' | 'open';
export type Evidence = 'ends' | 'index' | 'arrow' | 'glow';
export type Config = { insert: Insert; direction: Direction };
export type Change = 'insert' | 'direction' | 'both';
export type Attempt = { config: Config; prediction: Outcome; result: Outcome; reviews: { claim: Outcome; evidence: Evidence; note: string; change?: Change }[] };
export type State = { config: Config; prediction: Outcome | null; attempts: Attempt[]; hints: number; usedExplanation: boolean; editing: boolean; saved: boolean; completionHints: number | null; completionExplained: boolean };
export type Action = { type: 'edit'; insert: Insert; direction: Direction } | { type: 'predict'; value: Outcome } | { type: 'run' | 'revise' | 'hint' | 'explain' } | { type: 'review'; claim: Outcome; evidence: Evidence; note: string; change?: Change };

export const fixtures = {
  orientation: { id: 'RW-17', socket: 'twin', start: { insert: 'twin', direction: 'reverse' }, target: 'forward' },
  empty: { id: 'RW-28', socket: 'twin', start: { insert: 'none', direction: 'forward' }, target: 'forward' },
  interfaces: { id: 'RW-36', socket: 'split', start: { insert: 'twin', direction: 'forward' }, target: 'forward' },
} as const;

export function task(id: CaseId, mode: Mode) {
  const base = fixtures[id];
  const flipped = mode === 'check';
  // An independent order uses a different drawing and batch label.
  const target: Direction = flipped ? 'reverse' : base.target;
  const start: Config = { ...base.start };
  if (flipped) start.direction = start.direction === 'forward' ? 'reverse' : 'forward';
  return { ...base, id: base.id + (flipped ? '-B' : '-A'), target, start };
}
export function interfacesOf(kind: 'twin' | 'split', direction: Direction): [string, string] {
  if (kind === 'twin') return ['○', '○'];
  return direction === 'forward' ? ['○', '△'] : ['△', '○'];
}
export function simulate(id: CaseId, mode: Mode, config: Config): Outcome {
  const spec = task(id, mode);
  const socket = interfacesOf(spec.socket, spec.target);
  if (config.insert === 'none') return socket[0] === socket[1] ? 'empty' : 'open';
  const ends = interfacesOf(config.insert, config.direction);
  return ends[0] === socket[0] && ends[1] === socket[1] ? config.direction : 'open';
}
export function evidenceFor(outcome: Outcome): Evidence {
  if (outcome === 'open') return 'ends';
  if (outcome === 'empty') return 'index';
  return 'arrow';
}
export function verified(a: Attempt) {
  return a.reviews.some(r => r.claim === a.result && r.evidence === evidenceFor(a.result));
}
export function changedCondition(before: Config, after: Config): Change {
  const rotated = before.insert !== 'none' && after.insert !== 'none' && before.direction !== after.direction;
  if (before.insert !== after.insert) return rotated ? 'both' : 'insert';
  return 'direction';
}
export function initial(id: CaseId, mode: Mode): State {
  return { config: task(id, mode).start, prediction: null, attempts: [], hints: 0, usedExplanation: false, editing: true, saved: false, completionHints: null, completionExplained: false };
}
export function advance(s: State, a: Action, id: CaseId, mode: Mode): State {
  const last = s.attempts[s.attempts.length - 1];
  switch (a.type) {
    case 'hint': return s.hints < 3 ? { ...s, hints: s.hints + 1 } : s;
    case 'explain': return !s.usedExplanation && !s.editing && last && verified(last) ? {...s,usedExplanation:true} : s;
    case 'edit':
      if (!s.editing || (!last && mode !== 'explore')) return s;
      if (a.insert === s.config.insert && a.direction === s.config.direction) return s;
      return { ...s, config: { insert: a.insert, direction: a.direction }, prediction: null };
    case 'predict': return s.editing && s.prediction !== a.value ? { ...s, prediction: a.value } : s;
    case 'run': {
      if (!s.editing || !s.prediction) return s;
      if (last && last.config.insert === s.config.insert && last.config.direction === s.config.direction) return s;
      const observation: Attempt = { config: { ...s.config }, prediction: s.prediction, result: simulate(id, mode, s.config), reviews: [] };
      return { ...s, editing: false, attempts: [...s.attempts, observation] };
    }
    case 'review': {
      if (!last || s.editing || verified(last)) return s;
      const note = a.note.trim().slice(0, 500);
      const previous = s.attempts[s.attempts.length - 2];
      const change = previous ? changedCondition(previous.config, last.config) : undefined;
      if (change && a.change !== change) return s;
      const review = { claim: a.claim, evidence: a.evidence, note, change };
      const before = last.reviews[last.reviews.length - 1];
      if (before && before.claim === a.claim && before.evidence === a.evidence && before.note === note) return s;
      const updated = { ...last, reviews: [...last.reviews, review] };
      const attempts = [...s.attempts.slice(0, -1), updated];
      const saved = s.saved || (verified(updated) && updated.result === task(id, mode).target &&
        attempts.slice(0, -1).some(x => verified(x) && x.result !== updated.result));
      return { ...s, attempts, saved, completionHints: s.completionHints ?? (saved ? s.hints : null), completionExplained: s.saved ? s.completionExplained : saved && s.usedExplanation };
    }
    case 'revise':
      return !s.editing && last && verified(last) ? { ...s, editing: true, prediction: null } : s;
  }
}

const outcomes = ['open', 'empty', 'forward', 'reverse'];
function isAction(value: unknown): value is Action {
  if (!value || typeof value !== 'object') return false;
  const a = value as Record<string, unknown>;
  const oneOf = (v: unknown, options: string[]) => typeof v === 'string' && options.includes(v);
  switch (a.type) {
    case 'run': case 'revise': case 'hint': case 'explain': return true;
    case 'predict': return oneOf(a.value, outcomes);
    case 'edit': return oneOf(a.insert, ['none', 'twin', 'split']) && oneOf(a.direction, ['forward', 'reverse']);
    case 'review': return oneOf(a.claim, outcomes) && oneOf(a.evidence, ['ends', 'index', 'arrow', 'glow']) && typeof a.note === 'string';
    default: return false;
  }
}
export function storageKey(origin: Origin, id: CaseId, mode: Mode) {
  return ['circure.workshop.1', origin.route, origin.run || 'local', origin.batch || 'example', id, mode].join('/');
}
export function restore(raw: string | null, id: CaseId, mode: Mode) {
  let state = initial(id, mode);
  const actions: Action[] = [];
  try {
    const input: unknown = JSON.parse(raw || '[]');
    if (Array.isArray(input)) for (const a of input) {
      if (!isAction(a)) continue;
      const next = advance(state, a, id, mode);
      if (next !== state) { state = next; actions.push(a); }
    }
  } catch { /* A damaged or unavailable record opens a fresh exercise. */ }
  return { state, actions };
}

