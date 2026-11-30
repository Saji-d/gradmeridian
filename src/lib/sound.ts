// Interface sounds are synthesised, so there are no audio files to download or license.
const key = "gradmeridian-sound";
let context: AudioContext | undefined;
let noise: AudioBuffer | undefined;
let last = 0;
// Overall loudness of every interface sound.
const volume = 1.9;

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

// A pentatonic scale, so tabs clicked in any order stay in tune with each other.
const scale = [1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093, 2349.32];

export type Sound = { tab: number } | { module: number } | { country: string; soft?: boolean }
  | "hover" | "tap" | "link" | "chip" | "action" | "save" | "unsave" | "open" | "close" | "whoosh";

/** A few milliseconds of band-passed noise: the bright edge that makes a click sound crisp. */
function snap(audio: AudioContext, pitch: number, level: number) {
  if (!noise) {
    noise = audio.createBuffer(1, Math.ceil(audio.sampleRate * .006), audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / 40);
  }
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const gain = audio.createGain();
  source.buffer = noise;
  filter.type = "bandpass";
  filter.frequency.value = pitch;
  filter.Q.value = 6;
  gain.gain.value = level * volume;
  source.connect(filter).connect(gain).connect(audio.destination);
  source.start();
}

function tone(audio: AudioContext, pitch: number, glide: number, level: number, length: number, delay = 0) {
  const now = audio.currentTime + delay;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(pitch, now);
  oscillator.frequency.exponentialRampToValueAtTime(pitch * glide, now + length);
  gain.gain.setValueAtTime(.0001, now);
  gain.gain.exponentialRampToValueAtTime(level * volume, now + .002);
  gain.gain.exponentialRampToValueAtTime(.0001, now + length);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(now);
  oscillator.stop(now + length + .01);
}

export function playSound(sound: Sound) {
  // Browsers block audio until the visitor has clicked or pressed a key, so early hovers are silent.
  if (!soundEnabled() || !window.AudioContext || navigator.userActivation?.hasBeenActive === false) return;
  // A hover must never swallow the click that follows it.
  const hovering = sound === "hover" || (typeof sound === "object" && "country" in sound && sound.soft);
  if (hovering && performance.now() - last < 60) return;
  // Stay quiet over listening practice.
  if (window.speechSynthesis?.speaking || [...document.querySelectorAll("audio")].some((audio) => !audio.paused)) return;
  last = performance.now();
  context ??= new AudioContext();
  void context.resume();
  const audio = context;
  /** Soft bell: each note with a quiet octave above it. */
  const chime = (notes: number[], level: number, length: number, gap: number) => notes.forEach((pitch, i) => {
    tone(audio, pitch, .995, level, length, i * gap);
    tone(audio, pitch * 2, .995, level * .25, length * .6, i * gap);
  });
  if (typeof sound === "object") {
    if ("country" in sound) {
      // Two notes picked from the country code, so each destination has its own short motif.
      const [a, b] = [...sound.country].map((letter) => letter.charCodeAt(0));
      const first = scale[(a * 3 + b) % scale.length] / 2;
      const second = scale[(a + b * 5) % scale.length] / 2;
      if (sound.soft) chime([first], .01, .12, 0);
      else chime([first, second === first ? first * 1.5 : second], .03, .28, .07);
    } else if ("module" in sound) {
      // Switching between Study Abroad and IELTS: a three-note chord, higher for IELTS.
      const root = sound.module ? 659.25 : 523.25;
      chime([root, root * 1.25, root * 1.5], .022, .22, .045);
    } else {
      snap(audio, 4000, .35);
      tone(audio, scale[Math.max(0, sound.tab) % scale.length], .94, .035, .06);
    }
  } else if (sound === "hover") {
    snap(audio, 5200, .16);
    tone(audio, 2200, .9, .008, .025);
  } else if (sound === "tap") {
    snap(audio, 3600, .45);
    tone(audio, 1200, .75, .03, .045);
  } else if (sound === "link") {
    snap(audio, 4600, .3);
  } else if (sound === "chip") {
    // A rounded pop for filters.
    tone(audio, 420, 2.1, .045, .06);
  } else if (sound === "action") {
    snap(audio, 3000, .4);
    chime([783.99, 1174.66], .03, .1, .06);
  } else if (sound === "save" || sound === "unsave") {
    chime(sound === "save" ? [1318.51, 1760, 2637.02] : [1174.66, 783.99], .022, .14, .055);
  } else if (sound === "open" || sound === "close") {
    snap(audio, 3200, .25);
    tone(audio, sound === "open" ? 900 : 1300, sound === "open" ? 1.5 : .65, .032, .07);
  } else {
    snap(audio, 2600, .3);
    tone(audio, 500, 3.2, .028, .22);
  }
}
