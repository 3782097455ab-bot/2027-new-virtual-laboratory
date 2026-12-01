import type { NodeId } from './story';

export type MusicCue = 'investigation' | 'operation' | 'tension' | 'closing';
export const soundCaptions: Record<MusicCue, string> = {
  investigation: '远处的钟音之间留着安静的间隔。',
  operation: '两声短音交替，重复着工位的节拍。',
  tension: '两个相邻音来回碰撞，低音持续不散。',
  closing: '长和弦落稳，钟声最后回到主音。',
};

export function musicCue(node:NodeId, modal:string, atWorkbench:boolean): MusicCue {
  if (atWorkbench || ['artifact','case','experiment','board'].includes(modal)) return 'operation';
  if (node.startsWith('E') || node === 'N60') return 'closing';
  if (['M41','N21','M61','N41','M71','N51'].includes(node)) return 'tension';
  return 'investigation';
}

// Frequencies are generated from original, small pitch sets. No audio files are requested.
const scores = {
  investigation: {root:146.83, harmony:[0,7,12,14], notes:[14,7,12,7], beat:1.4, voice:'sine'},
  operation: {root:164.81, harmony:[0,7,12], notes:[7,12,7,14], beat:.68, voice:'triangle'},
  tension: {root:123.47, harmony:[0,7,13], notes:[12,13,12,7], beat:.91, voice:'sine'},
  closing: {root:130.81, harmony:[0,4,7,12], notes:[16,14,7,12], beat:1.6, voice:'sine'},
} as const;

export function createMusic() {
  const ctx=new AudioContext();
  const master=ctx.createGain();
  master.gain.value=0;
  master.connect(ctx.destination);
  let cue:MusicCue='investigation', volume=50, enabled=false, beatIndex=0, next=0;
  let phrase=ctx.createGain();
  phrase.connect(master);
  function note(semitones:number, when:number, duration:number, level:number, type:OscillatorType) {
    const osc=ctx.createOscillator(), envelope=ctx.createGain();
    osc.type=type; osc.frequency.value=scores[cue].root*2**(semitones/12);
    osc.connect(envelope); envelope.connect(phrase);
    envelope.gain.setValueAtTime(.0001,when);
    envelope.gain.exponentialRampToValueAtTime(level,when+Math.min(.16,duration*.2));
    envelope.gain.exponentialRampToValueAtTime(.0001,when+duration);
    osc.start(when); osc.stop(when+duration+.02);
    osc.onended=()=>{osc.disconnect();envelope.disconnect();};
  }
  function tick() {
    if (!enabled || ctx.state!=='running') return;
    const now=ctx.currentTime, score=scores[cue];
    next=Math.max(next,now+.01);
    while(next<now+.25) {
      const step=beatIndex%4;
      if(step===0) for(const degree of score.harmony) note(degree,next,score.beat*3.9,.13,'sine');
      if(cue!=='investigation'||step%2===0) note(score.notes[step]+12,next,score.beat*.88,.18,score.voice);
      next+=score.beat; beatIndex++;
    }
  }
  const timer=window.setInterval(tick,110);
  const fadeTimers = new Set<number>();
  function setLevel() {master.gain.setTargetAtTime(enabled?volume*.0009:0,ctx.currentTime,.08);}
  return {
    setEnabled(value:boolean) {
      if(value){if(!enabled){next=ctx.currentTime+.05;enabled=true;setLevel();}if(ctx.state==='suspended')void ctx.resume().catch(()=>{});}
      else if(enabled){enabled=false;setLevel();void ctx.suspend().catch(()=>{});}
    },
    configure(nextCue:MusicCue, nextVolume:number) {
      if(volume!==nextVolume){volume=nextVolume;setLevel();}
      if(cue===nextCue)return;
      const old=phrase;
      old.gain.setTargetAtTime(0,ctx.currentTime,.09);
      const id=window.setTimeout(()=>{old.disconnect();fadeTimers.delete(id);},500);
      fadeTimers.add(id);
      phrase=ctx.createGain();phrase.connect(master);
      cue=nextCue; beatIndex=0; next=ctx.currentTime+.05;
    },
    dispose() {
      window.clearInterval(timer);
      for(const id of fadeTimers)window.clearTimeout(id);
      phrase.disconnect();master.disconnect();void ctx.close().catch(()=>{});
    },
  };
}
