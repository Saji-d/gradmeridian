import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Sound } from "../src/lib/sound";

function param() {
  return {
    value: 1,
    setValueAtTime: vi.fn<(value: number, time: number) => void>(),
    exponentialRampToValueAtTime: vi.fn<(value: number, time: number) => void>(),
  };
}

function node() {
  return {
    connect: vi.fn((target) => target),
    disconnect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
  };
}

function gainNode() {
  return { ...node(), gain: param() };
}

class AudioMock {
  static instances: AudioMock[] = [];
  static initialState = "running";
  currentTime = 1;
  state = AudioMock.initialState;
  sampleRate = 48000;
  destination = node();
  gains: ReturnType<typeof gainNode>[] = [];
  resume = vi.fn(async () => { this.state = "running"; });

  constructor() {
    AudioMock.instances.push(this);
  }

  createGain() {
    const gain = gainNode();
    this.gains.push(gain);
    return gain;
  }

  createOscillator() {
    return { ...node(), frequency: param() };
  }

  createBuffer(_channels: number, length: number) {
    return { getChannelData: () => new Float32Array(length) };
  }

  createBufferSource = node;
  createBiquadFilter() {
    return { ...node(), frequency: param(), Q: param() };
  }
}

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  AudioMock.instances = [];
  AudioMock.initialState = "running";
  const entries = new Map<string, string>();
  vi.stubGlobal("window", Object.assign(new EventTarget(), {
    AudioContext: AudioMock,
    setTimeout,
  }));
  vi.stubGlobal("navigator", { userActivation: { hasBeenActive: true } });
  vi.stubGlobal("document", { querySelectorAll: () => [] });
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => entries.set(key, value),
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const hover = { country: "ca", soft: true };
const presets: Sound[] = [
  "tap", "link", "chip", "action", "save", "unsave", "open", "close", "whoosh", "complete",
  { tab: 2 }, { module: 0 }, { module: 1 }, { country: "ca" }, hover,
];

describe("interface sound", () => {
  it("persists mute across module reloads and disconnects the current voice", async () => {
    const sound = await import("../src/lib/sound");
    const changed = vi.fn();
    const unwatch = sound.watchSound(changed);
    sound.playSound("tap");
    sound.setSoundEnabled(false);
    expect(changed).toHaveBeenCalledOnce();
    expect(AudioMock.instances[0].gains[0].disconnect).toHaveBeenCalledOnce();
    unwatch();

    vi.resetModules();
    const reloaded = await import("../src/lib/sound");
    expect(reloaded.soundEnabled()).toBe(false);
    expect(reloaded.playSound("tap")).toBe(false);
    expect(AudioMock.instances).toHaveLength(1);
    reloaded.setSoundEnabled(true);
    expect(reloaded.playSound("tap")).toBe(true);
  });

  it("keeps mute usable when storage is unavailable", async () => {
    const unavailable = () => { throw new Error("storage unavailable"); };
    vi.stubGlobal("localStorage", { getItem: unavailable, setItem: unavailable });
    const sound = await import("../src/lib/sound");
    sound.setSoundEnabled(false);
    expect(sound.playSound("tap")).toBe(false);
    sound.setSoundEnabled(true);
    expect(sound.playSound("tap")).toBe(true);
  });

  it("throttles hovers and only plays them once audio is unlocked", async () => {
    const { playSound } = await import("../src/lib/sound");
    expect(playSound(hover)).toBe(false);
    expect(AudioMock.instances).toHaveLength(0);
    expect(playSound("tap")).toBe(true);
    const audio = AudioMock.instances[0];
    expect(playSound(hover)).toBe(false);
    audio.currentTime += .05;
    expect(playSound(hover)).toBe(true);
    audio.currentTime += .1;
    vi.advanceTimersByTime(849);
    expect(playSound({ country: "gb", soft: true })).toBe(false);
    vi.advanceTimersByTime(1);
    expect(playSound({ country: "gb", soft: true })).toBe(true);
  });

  it("plays completion only when listening audio has paused and sound is enabled", async () => {
    const media = { paused: false };
    vi.stubGlobal("document", { querySelectorAll: () => [media] });
    const { playSound, setSoundEnabled } = await import("../src/lib/sound");
    expect(playSound("complete")).toBe(false);
    expect(AudioMock.instances).toHaveLength(0);
    media.paused = true;
    setSoundEnabled(false);
    expect(playSound("complete")).toBe(false);
    setSoundEnabled(true);
    expect(playSound("complete")).toBe(true);
    expect(playSound("complete")).toBe(false);
  });

  it("admits one voice at a time and cleans it up", async () => {
    const { playSound } = await import("../src/lib/sound");
    expect(playSound("save")).toBe(true);
    const audio = AudioMock.instances[0];
    const [first] = audio.gains;
    const count = audio.gains.length;
    expect(playSound("unsave")).toBe(false);
    expect(audio.gains).toHaveLength(count);
    audio.currentTime += .17;
    expect(playSound("unsave")).toBe(true);
    expect(first.disconnect).toHaveBeenCalledOnce();
    const next = audio.gains[count];
    vi.advanceTimersByTime(250);
    expect(next.disconnect).toHaveBeenCalledOnce();
  });

  it("resumes a prefixed context after activation and schedules only one cue", async () => {
    AudioMock.initialState = "suspended";
    Object.assign(window, { AudioContext: undefined, webkitAudioContext: AudioMock });
    const { playSound } = await import("../src/lib/sound");
    vi.stubGlobal("navigator", { userActivation: { hasBeenActive: false } });
    expect(playSound("chip")).toBe(false);
    expect(AudioMock.instances).toHaveLength(0);
    vi.stubGlobal("navigator", { userActivation: { hasBeenActive: true } });
    playSound("chip");
    playSound("chip");
    const audio = AudioMock.instances[0];
    await vi.waitFor(() => expect(audio.gains).toHaveLength(2));
    expect(audio.resume).toHaveBeenCalledOnce();
  });

  it.each(presets.map((preset) => [JSON.stringify(preset), preset] as const))(
    "uses bounded, ordered gain automation for %s",
    async (_name, preset) => {
      const { playSound } = await import("../src/lib/sound");
      if (preset === hover) {
        playSound("chip");
        AudioMock.instances[0].currentTime += .1;
      }
      const previousGains = AudioMock.instances[0]?.gains.length ?? 0;
      expect(playSound(preset)).toBe(true);
      const audio = AudioMock.instances[0];
      const envelopes = audio.gains.slice(previousGains).filter(({ gain }) => gain.setValueAtTime.mock.calls.length);
      expect(envelopes.length).toBeGreaterThan(0);
      for (const { gain } of envelopes) {
        const [[floor, start]] = gain.setValueAtTime.mock.calls;
        expect(gain.exponentialRampToValueAtTime).toHaveBeenCalledTimes(2);
        const [[peak, attack], [tail, end]] = gain.exponentialRampToValueAtTime.mock.calls;
        expect(floor).toBeGreaterThan(0);
        expect(peak).toBeGreaterThan(floor);
        expect(peak).toBeLessThan(.08);
        expect(tail).toBe(floor);
        expect(attack).toBeGreaterThan(start);
        expect(end).toBeGreaterThan(attack);
        expect(end - start).toBeLessThan(.2);
      }
    },
  );
});
