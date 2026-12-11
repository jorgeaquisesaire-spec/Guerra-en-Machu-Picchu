// Sonido ambiente procedural (Web Audio): viento + eventos (golpes, tonos, sirena)
export function crearAudio(op) {
  let ctx = null, maestro = null, on = false;
  const A = {
    iniciar() { if (ctx) return; try { ctx = new AudioContext(); } catch { return; } maestro = ctx.createGain(); maestro.gain.value = 0.0; maestro.connect(ctx.destination);
      const n = ctx.createBufferSource(), buf = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate), d = buf.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = 0.985 * b + 0.015 * (Math.random() * 2 - 1); d[i] = b * 6; }
      n.buffer = buf; n.loop = true; const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = op.audio?.viento ?? 520; const g = ctx.createGain(); g.gain.value = op.audio?.volViento ?? 0.35;
      const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.08; lg.gain.value = 180; lfo.connect(lg).connect(f.frequency); lfo.start();
      n.connect(f).connect(g).connect(maestro); n.start(); A.ctx = ctx; A.salida = maestro; A.alternar(true); op.audio?.alIniciar?.(A); },
    alternar(v) { if (!ctx) A.iniciar(); if (!ctx) return false; on = v ?? !on; maestro.gain.setTargetAtTime(on ? 0.6 : 0, ctx.currentTime, 0.3); return on; },
    golpe(fuerza = 1) { if (!ctx || !on) return; const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = 70 + Math.random() * 60; g.gain.setValueAtTime(Math.min(0.5, 0.15 * fuerza), ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25); o.connect(g).connect(maestro); o.start(); o.stop(ctx.currentTime + 0.3); },
    tono(f = 440, dur = 0.15, vol = 0.12, tipo = 'sine') { if (!ctx || !on) return; const o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(vol, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur); o.connect(g).connect(maestro); o.start(); o.stop(ctx.currentTime + dur + 0.05); },
    retumbo(seg = 4, intensidad = 1) { if (!ctx || !on) return; const n = ctx.createBufferSource(), buf = ctx.createBuffer(1, ctx.sampleRate * seg, ctx.sampleRate), d = buf.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = 0.995 * b + 0.005 * (Math.random() * 2 - 1); d[i] = b * 14 * Math.sin(Math.PI * i / d.length); }
      n.buffer = buf; const g = ctx.createGain(); g.gain.value = 0.5 * intensidad; n.connect(g).connect(maestro); n.start(); },
  };
  return A;
}
