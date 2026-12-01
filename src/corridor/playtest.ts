export const STORY_SAVE = 'circure-night-shift-playtest-1';
export type Pose = { x: number; z: number; yaw: number; pitch: number };
export type Phase = 'arrival' | 'investigate' | 'door' | 'culture' | 'practice' | 'complete';
export type StoryState = {
  schema: 1; phase: Phase; metKeeper: boolean; findings: string[];
  interpretation: string | null; exp1: 'unopened' | 'visited' | 'completed';
  inExperiment: boolean; pose: Pose | null;
};
const phases: Phase[] = ['arrival', 'investigate', 'door', 'culture', 'practice', 'complete'];
export function newRun(): StoryState {
  return { schema: 1, phase: 'arrival', metKeeper: false, findings: [], interpretation: null, exp1: 'unopened', inExperiment: false, pose: null };
}
export function advanceStory(state: StoryState, patch: Partial<StoryState>): StoryState {
  const next = { ...state, ...patch };
  if (next.phase === 'investigate' && next.metKeeper && ['nameplate', 'invite', 'lost'].filter(id => next.findings.includes(id)).length >= 2) next.phase = 'door';
  if (next.phase === 'complete' && next.exp1 !== 'completed') next.phase = 'practice';
  return next;
}
export function writeStory(state: StoryState) {
  // Store only the progress required to resume the story, including when reading an older save.
  const progress: StoryState = { schema: 1, phase: state.phase, metKeeper: state.metKeeper, findings: state.findings, interpretation: state.interpretation, exp1: state.exp1, inExperiment: state.inExperiment, pose: state.pose };
  try { localStorage.setItem(STORY_SAVE, JSON.stringify(progress)); } catch { /* Play remains available when browser storage is disabled. */ }
}
export function readStory(): StoryState {
  try {
    const s = JSON.parse(localStorage.getItem(STORY_SAVE) || 'null');
    if (s?.schema !== 1 || !phases.includes(s.phase) || !Array.isArray(s.findings)) return newRun();
    const state: StoryState = { schema: 1, phase: s.phase, metKeeper: s.metKeeper === true, findings: s.findings.filter((v: unknown) => ['photo', 'nameplate', 'invite', 'lost'].includes(String(v))), exp1: ['visited', 'completed'].includes(s.exp1) ? s.exp1 : 'unopened', inExperiment: s.inExperiment === true, interpretation: typeof s.interpretation === 'string' ? s.interpretation : null, pose: null };
    if (s.pose && [s.pose.x, s.pose.z, s.pose.yaw, s.pose.pitch].every(Number.isFinite)) state.pose = s.pose;
    if (state.phase === 'complete' && state.exp1 !== 'completed') state.phase = 'practice';
    if ('events' in s || 'run' in s || 'startedAt' in s) writeStory(state);
    return state;
  } catch { return newRun(); }
}
export function markStoryExperimentComplete() {
  const s = readStory();
  if (!s.inExperiment || s.exp1 === 'completed') return;
  writeStory(advanceStory(s, { exp1: 'completed' }));
}
