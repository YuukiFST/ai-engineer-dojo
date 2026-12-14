// Short synthesized cues (no audio files): rising notes for a right answer,
// a low tone for a wrong one, an arpeggio for a finished lesson.
const CUES = {
  good: [
    [660, 0, 0.09],
    [880, 0.09, 0.14],
  ],
  bad: [
    [196, 0, 0.12],
    [165, 0.12, 0.2],
  ],
  complete: [
    [523, 0, 0.1],
    [659, 0.1, 0.1],
    [784, 0.2, 0.1],
    [1047, 0.3, 0.24],
  ],
};

let audioContext = null;

export function playCue(name) {
  const notes = CUES[name];
  if (!notes || !window.AudioContext) return;
  audioContext ??= new AudioContext();
  const start = audioContext.currentTime;
  for (const [frequency, offset, duration] of notes) {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = name === 'bad' ? 'triangle' : 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, start + offset);
    gain.gain.exponentialRampToValueAtTime(0.18, start + offset + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + offset + duration);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start(start + offset);
    oscillator.stop(start + offset + duration + 0.02);
  }
}
