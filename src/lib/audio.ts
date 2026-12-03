// Synthesized UI sounds via Web Audio API. Call only from handlers/effects.
let ctx: AudioContext | null = null;
let muted = false;
let alarmTimer: ReturnType<typeof setInterval> | null = null;
export function setMuted(m: boolean) { muted = m; if (m) stopAlarm(); }
function ac() { if (!ctx) ctx = new AudioContext(); if (ctx.state === "suspended") void ctx.resume(); return ctx; }
function tone(freq: number, dur: number, type: OscillatorType = "sine", vol = 0.05, slideTo?: number) {
  if (muted || typeof window === "undefined") return;
  const c = ac(); const o = c.createOscillator(); const g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, c.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
  g.gain.setValueAtTime(vol, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + dur);
}
export const sfx = {
  click: () => tone(1400, 0.06, "square", 0.03),
  beep: () => tone(880, 0.12, "sine", 0.025),
  warn: () => { tone(520, 0.2, "triangle", 0.05); setTimeout(() => tone(520, 0.2, "triangle", 0.05), 260); },
  restore: () => { tone(440, 0.15); setTimeout(() => tone(660, 0.15), 140); setTimeout(() => tone(880, 0.25), 280); },
};
export function startAlarm() {
  stopAlarm();
  const wail = () => tone(420, 0.9, "sawtooth", 0.04, 980);
  wail(); alarmTimer = setInterval(wail, 1100);
}
export function stopAlarm() { if (alarmTimer) clearInterval(alarmTimer); alarmTimer = null; }
