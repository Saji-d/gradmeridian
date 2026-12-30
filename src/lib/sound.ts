// Interface sounds are synthesised, so there are no audio files to download or license.
const key = "gradmeridian-sound";
const hoverCooldown = 850;
const floor = .0001;
let context: AudioContext | undefined;
let unlocking = false;
let noise: AudioBuffer | undefined;
let voice: GainNode | undefined;
let playingUntil = 0;
let nextHover = 0;
let enabledInMemory = true;
let preferenceVersion = 0;

export function soundEnabled() {
  try { return localStorage.getItem(key) !== "off"; } catch { return enabledInMemory; }
}

export function setSoundEnabled(on: boolean) {
  enabledInMemory = on;
  preferenceVersion++;
  try { localStorage.setItem(key, on ? "on" : "off"); } catch {}
  if (!on) {
    voice?.disconnect();
    voice = undefined;
    playingUntil = 0;
  }
  window.dispatchEvent(new Event(key));
}

export function watchSound(change: () => void) {
  window.addEventListener(key, change);
  window.addEventListener("storage", change);
  return () => { window.removeEventListener(key, change); window.removeEventListener("storage", change); };
}

// Pentatonic pitches keep neighboring tabs and country cues in the same register.
const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66];

export type Sound = { tab: number } | { module: number } | { country: string; soft?: boolean }
  | "tap" | "link" | "chip" | "action" | "save" | "unsave" | "open" | "close" | "whoosh" | "complete";

function envelope(gain: AudioParam, start: number, length: number, attack: number, level: number) {
  gain.setValueAtTime(floor, start);
  gain.exponentialRampToValueAtTime(level, start + attack);
  gain.exponentialRampToValueAtTime(floor, start + length);
}

function snap(audio: AudioContext, output: GainNode, start: number, pitch: number, level: number) {
  if (!noise) {
    noise = audio.createBuffer(1, Math.ceil(audio.sampleRate * .014), audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const gain = audio.createGain();
  source.buffer = noise;
  filter.type = "bandpass";
  filter.frequency.value = pitch;
  filter.Q.value = 1.2;
  envelope(gain.gain, start, .012, .002, level);
  source.connect(filter).connect(gain).connect(output);
  source.start(start);
}

function render(audio: AudioContext, output: GainNode, start: number, sound: Sound) {
  let duration = 0;
  function tone(pitch: number, glide: number, level: number, length: number, delay = 0, attack = .006) {
    const at = start + delay;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(pitch, at);
    oscillator.frequency.exponentialRampToValueAtTime(pitch * glide, at + length);
    envelope(gain.gain, at, length, attack, level);
    oscillator.connect(gain).connect(output);
    oscillator.start(at);
    oscillator.stop(at + length);
    duration = Math.max(duration, delay + length);
  }
  function chime(notes: number[], level: number, length: number, gap: number) {
    notes.forEach((pitch, i) => {
      tone(pitch, .997, level, length, i * gap);
      tone(pitch * 2, .997, level * .12, length * .55, i * gap);
    });
  }
  const tick = (pitch: number, level: number) => snap(audio, output, start, pitch, level);

  if (typeof sound === "object") {
    if ("country" in sound) {
      const a = sound.country.charCodeAt(0) || 0;
      const b = sound.country.charCodeAt(1) || 0;
      const first = scale[(a * 3 + b) % scale.length] / 2;
      const second = scale[(a + b * 5) % scale.length] / 2;
      if (sound.soft) tone(first, .99, .011, .045);
      else chime([first, second === first ? first * 1.5 : second], .045, .115, .045);
    } else if ("module" in sound) {
      // Study Abroad opens upward. IELTS Academy answers with a descending pair.
      const notes = sound.module > 0 ? [783.99, 659.25] : [392, 587.33];
      chime(notes, .049, .12, .045);
    } else {
      tick(1750, .038);
      const tab = Number.isFinite(sound.tab) ? Math.max(0, Math.trunc(sound.tab)) : 0;
      tone(scale[tab % scale.length], .96, .047, .062);
    }
  } else if (sound === "tap") {
    tick(1850, .055);
    tone(510, .76, .056, .045);
  } else if (sound === "link") {
    tick(2050, .043);
    tone(610, .89, .043, .042);
  } else if (sound === "chip") {
    tone(420, 2.1, .045, .06);
  } else if (sound === "action") {
    tick(1650, .035);
    chime([523.25, 783.99], .05, .108, .035);
  } else if (sound === "save" || sound === "unsave") {
    chime(sound === "save" ? [587.33, 880] : [659.25, 440], .05, .118, .044);
  } else if (sound === "complete") {
    chime([440, 659.25], .044, .125, .052);
  } else if (sound === "open" || sound === "close") {
    tick(1700, .035);
    tone(sound === "open" ? 475 : 700, sound === "open" ? 1.35 : .69, .05, .068);
  } else {
    // A slow attack gives the theme switch a swell.
    tone(390, 1.52, .061, .145, 0, .026);
    tone(780, 1.52, .011, .09, 0, .022);
  }
  return duration;
}

function canPlay() {
  return soundEnabled() && !window.speechSynthesis?.speaking &&
    ![...document.querySelectorAll("audio")].some((audio) => !audio.paused);
}

/** Returns whether a cue was scheduled. Hover never creates or resumes an audio context. */
export function playSound(sound: Sound): boolean {
  const Audio = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Audio || navigator.userActivation?.hasBeenActive === false || !canPlay()) return false;

  const hovering = typeof sound === "object" && "country" in sound && sound.soft;
  if (hovering && (context?.state !== "running" || performance.now() < nextHover)) return false;

  try {
    context ??= new Audio();
  } catch {
    return false;
  }
  const audio = context;
  if (audio.state === "running") return schedule(audio, sound, !!hovering);

  if (!unlocking && audio.state !== "closed") {
    unlocking = true;
    const requestedAt = performance.now();
    const version = preferenceVersion;
    void audio.resume().then(() => {
      if (audio.state === "running" && performance.now() - requestedAt < 250 &&
        version === preferenceVersion && canPlay()) schedule(audio, sound, false);
    }).catch(() => {}).finally(() => { unlocking = false; });
  }
  return false;
}

function schedule(audio: AudioContext, sound: Sound, hovering: boolean) {
  const start = audio.currentTime;
  // Let the current cue reach the bottom of its envelope before admitting another.
  if (start < playingUntil) return false;
  voice?.disconnect();
  const output = audio.createGain();
  output.gain.value = .75;
  output.connect(audio.destination);
  voice = output;
  const duration = render(audio, output, start, sound);
  playingUntil = start + duration;
  if (hovering) nextHover = performance.now() + hoverCooldown;
  window.setTimeout(() => {
    if (voice === output) {
      output.disconnect();
      voice = undefined;
    }
  }, Math.ceil(duration * 1000) + 30);
  return true;
}
