// Bloom Keeper — tiny synthesized sounds (WebAudio, no audio files).
// Every effect is a short oscillator blip, so the game loads nothing.

let audioCtx = null;

function ctx() {
  if (!audioCtx) {
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}

function blip(freq, dur, type = 'sine', gain = 0.08, slideTo = null) {
  const ac = ctx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  amp.gain.setValueAtTime(gain, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  osc.connect(amp);
  amp.connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

/** Named effects used by the input layer. */
export function playSfx(name) {
  try {
    switch (name) {
      case 'plant': blip(520, 0.12, 'triangle', 0.07, 700); break;
      case 'water': blip(900, 0.25, 'sine', 0.05, 400); break;
      case 'harvest': blip(660, 0.1, 'triangle', 0.08); setTimeout(() => blip(880, 0.14, 'triangle', 0.08), 90); break;
      case 'buy': blip(740, 0.08, 'square', 0.04); setTimeout(() => blip(990, 0.1, 'square', 0.04), 70); break;
      case 'day': blip(440, 0.3, 'sine', 0.06, 330); break;
      case 'click': blip(600, 0.05, 'sine', 0.04); break;
      default: break;
    }
  } catch {
    // Sound is decoration; a failure must never break the game.
  }
}
