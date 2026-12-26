let audio: AudioContext | undefined;
let enabled = false;

export function sound(on: boolean) {
  if (on) {
    if (!window.AudioContext) return false;
    audio ??= new AudioContext();
    void audio.resume();
  }
  enabled = on;
  if (on) chime(2);
  else void audio?.suspend();
  return enabled;
}

export function chime(note = 0) {
  if (!enabled || !audio) return;
  const pitch = [392, 440, 523.25, 587.33, 659.25, 784][note % 6];
  const now = audio.currentTime;
  for (const harmonic of [1, 2]) {
    const oscillator = audio.createOscillator();
    const volume = audio.createGain();
    oscillator.frequency.value = pitch * harmonic;
    volume.gain.setValueAtTime(0, now);
    volume.gain.linearRampToValueAtTime(.055 / harmonic, now + .015);
    volume.gain.exponentialRampToValueAtTime(.0001, now + .7 / harmonic);
    oscillator.connect(volume).connect(audio.destination);
    oscillator.start(now);
    oscillator.stop(now + .75);
  }
}
