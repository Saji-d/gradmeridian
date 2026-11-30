// Interface sounds are synthesised, so there are no audio files to download or license.
const key = "gradmeridian-sound";
let context: AudioContext | undefined;

export function soundEnabled() {
  try { return localStorage.getItem(key) !== "off"; } catch { return true; }
}

export function setSoundEnabled(on: boolean) {
  try { localStorage.setItem(key, on ? "on" : "off"); } catch {}
  window.dispatchEvent(new Event(key));
}

export function watchSound(change: () => void) {
  window.addEventListener(key, change);
  window.addEventListener("storage", change);
  return () => { window.removeEventListener(key, change); window.removeEventListener("storage", change); };
}

/** "tab" is a soft two-note switch; "tap" is a single short click. Must be called from a user gesture. */
export function playSound(kind: "tab" | "tap") {
  if (!soundEnabled() || !window.AudioContext) return;
  // Stay quiet over listening practice.
  if (window.speechSynthesis?.speaking || [...document.querySelectorAll("audio")].some((audio) => !audio.paused)) return;
  context ??= new AudioContext();
  void context.resume();
  const now = context.currentTime;
  const notes = kind === "tab" ? [[520, 0], [780, .045]] : [[420, 0]];
  for (const [pitch, delay] of notes) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(pitch, now + delay);
    gain.gain.setValueAtTime(.0001, now + delay);
    gain.gain.exponentialRampToValueAtTime(.07, now + delay + .008);
    gain.gain.exponentialRampToValueAtTime(.0001, now + delay + .09);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(now + delay);
    oscillator.stop(now + delay + .1);
  }
}
