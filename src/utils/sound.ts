import type { AudioPatch, PlayOptions } from "@web-kits/audio";

const ENABLED_KEY = "sound-enabled";
const LATE = 100;

let enabled = read();
let patch: AudioPatch | null = null;
let ctx: AudioContext | null = null;
let loading: Promise<typeof import("@web-kits/audio")> | null = null;

function read(): boolean {
  if (typeof localStorage === "undefined") return false;
  return localStorage.getItem(ENABLED_KEY) !== "false";
}

function supported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches
  );
}

function load() {
  loading ??= Promise.all([
    import("@web-kits/audio"),
    import("../sounds/minimal"),
  ]).then(([audio, { _patch }]) => {
    patch = audio.definePatch(_patch);
    return audio;
  });
  return loading;
}

function unlock(): Promise<AudioContext | null> {
  return load()
    .then((audio) => audio.ensureReady())
    .then((audio) => (ctx = audio))
    .catch(() => null);
}

function fire(sound: string, opts: PlayOptions = {}) {
  if (!patch?.sounds.includes(sound)) return;
  patch.play(sound, { jitter: { detune: 10 }, ...opts });
}

export function preload() {
  if (enabled && supported()) load();
}

export function prime() {
  if (enabled && supported()) unlock();
}

export function isEnabled() {
  return enabled;
}

function setEnabled(next: boolean) {
  enabled = next;
  try {
    localStorage.setItem(ENABLED_KEY, String(next));
  } catch {}
}

export function toggle() {
  if (enabled) {
    play("toggle-off");
    setEnabled(false);
  } else {
    setEnabled(true);
    unlock().then(() => fire("toggle-on"));
  }
  return enabled;
}

export function play(sound: string, opts: PlayOptions = {}) {
  if (!enabled || !supported()) return;
  if (typeof document !== "undefined" && document.hidden) return;
  if (ctx?.state === "running") return fire(sound, opts);
  const asked = performance.now();
  unlock().then(() => {
    if (performance.now() - asked < LATE) fire(sound, opts);
  });
}
