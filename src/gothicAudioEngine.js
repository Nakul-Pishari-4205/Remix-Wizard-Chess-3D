// Procedural Gothic Cathedral Soundscape & Acoustics Engine (Web Audio API)

const CHIME_FREQUENCIES = [
  587.33, // D5
  659.25, // E5
  698.46, // F5
  880.00, // A5
  1046.50, // C6
  1174.66, // D6
  1318.51  // E6
];

const STORAGE_KEY = 'wizard_chess_sound_enabled';

function readInitialPreference() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'false') return false;
    if (saved === 'true') return true;
  } catch (e) {}
  return true;
}

function savePreference(enabled) {
  try {
    localStorage.setItem(STORAGE_KEY, enabled ? 'true' : 'false');
  } catch (e) {}
}

function createCathedralImpulseBuffer(ctx, durationSec = 4.2, decayExp = 2.4) {
  const sampleRate = ctx.sampleRate || 44100;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(2, length, sampleRate);
  const earlyTapsSec = [0.024, 0.043, 0.068, 0.097, 0.134, 0.178, 0.229];

  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const t = i / sampleRate;
      const env = Math.pow(Math.max(0, 1 - t / durationSec), decayExp);
      const white = Math.random() * 2 - 1;
      // Low-pass damp the noise tail so limestone vault reflections sound warm & vast
      lp = lp * 0.72 + white * 0.28;
      data[i] = lp * env * 0.42;
    }

    // Distinct early stone vault reflections asymmetrically placed in stereo
    for (let k = 0; k < earlyTapsSec.length; k++) {
      const tapOffset = earlyTapsSec[k] + (ch === 1 ? 0.009 : 0) + (k % 2 === ch ? 0.004 : 0);
      const idx = Math.floor(tapOffset * sampleRate);
      if (idx > 0 && idx < length - 4) {
        const amp = 0.28 / (1 + k * 0.45);
        data[idx] += amp;
        data[idx + 1] += amp * 0.55;
        data[idx + 2] -= amp * 0.3;
      }
    }
  }
  return buffer;
}

function createPinkNoiseBuffer(ctx, seconds = 6) {
  const sampleRate = ctx.sampleRate || 44100;
  const length = Math.max(1, Math.floor(sampleRate * seconds));
  const buffer = ctx.createBuffer(2, length, sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const out = buffer.getChannelData(ch);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045;
      b6 = white * 0.115926;
    }
    // Crossfade loop ends cleanly so wind bed never clicks at buffer boundary
    const fadeSamples = Math.min(2048, Math.floor(length * 0.05));
    for (let i = 0; i < fadeSamples; i++) {
      const u = i / fadeSamples;
      out[i] *= u;
      out[length - 1 - i] *= u;
    }
  }
  return buffer;
}

export function createGothicAudioEngine({ onStateChange } = {}) {
  let enabled = readInitialPreference();
  let ctx = null;
  let masterGain = null;
  let ambientBus = null;
  let dryBus = null;
  let reverbNode = null;
  let reverbReturn = null;
  let stoneEchoInput = null;
  let noiseBuffer = null;
  let chimeTimerId = null;
  let stoneEchoTimerId = null;
  let graphInitialized = false;
  let disposed = false;

  function emitState() {
    if (typeof onStateChange === 'function') {
      onStateChange(getState());
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('wizardchess:sound', {
          detail: getState()
        })
      );
    }
  }

  function getAudioContextClass() {
    if (typeof window === 'undefined') return null;
    return window.AudioContext || window.webkitAudioContext || null;
  }

  function ensureGraph() {
    if (disposed || graphInitialized) return Boolean(ctx);
    const AudioCtx = getAudioContextClass();
    if (!AudioCtx) return false;

    try {
      ctx = new AudioCtx();
    } catch (e) {
      return false;
    }

    // Master output + soft safety limiter compressor
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 18;
    compressor.ratio.value = 3.5;
    compressor.attack.value = 0.015;
    compressor.release.value = 0.25;

    masterGain = ctx.createGain();
    masterGain.gain.value = enabled ? 0.0001 : 0;
    masterGain.connect(compressor);
    compressor.connect(ctx.destination);

    dryBus = ctx.createGain();
    dryBus.gain.value = 0.68;
    dryBus.connect(masterGain);

    ambientBus = ctx.createGain();
    ambientBus.gain.value = 0.85;
    ambientBus.connect(masterGain);

    // 4.2s Procedural Cathedral Convolution Reverb
    reverbNode = ctx.createConvolver();
    reverbNode.buffer = createCathedralImpulseBuffer(ctx, 4.2, 2.45);
    reverbReturn = ctx.createGain();
    reverbReturn.gain.value = 0.62;
    reverbNode.connect(reverbReturn);
    reverbReturn.connect(masterGain);

    // Stereo Cross-Echo Stone Delay Feeding into Cathedral Reverb
    stoneEchoInput = ctx.createGain();
    stoneEchoInput.gain.value = 0.72;

    const delayL = ctx.createDelay(1.2);
    const delayR = ctx.createDelay(1.2);
    delayL.delayTime.value = 0.29;
    delayR.delayTime.value = 0.43;

    const echoFilter = ctx.createBiquadFilter();
    echoFilter.type = 'lowpass';
    echoFilter.frequency.value = 1100;

    const fbL = ctx.createGain();
    const fbR = ctx.createGain();
    fbL.gain.value = 0.28;
    fbR.gain.value = 0.24;

    const merger = ctx.createChannelMerger(2);
    const echoMix = ctx.createGain();
    echoMix.gain.value = 0.42;

    stoneEchoInput.connect(echoFilter);
    echoFilter.connect(delayL);
    echoFilter.connect(delayR);
    delayL.connect(fbL);
    delayR.connect(fbR);
    fbL.connect(delayR);
    fbR.connect(delayL);
    delayL.connect(merger, 0, 0);
    delayR.connect(merger, 0, 1);
    merger.connect(echoMix);
    echoMix.connect(reverbNode);
    echoMix.connect(masterGain);

    noiseBuffer = createPinkNoiseBuffer(ctx, 6);

    // Layer 1: Gothic Nave Wind Draft Bed (Two Slow-Swept Bandpass Filters)
    const windSource = ctx.createBufferSource();
    windSource.buffer = noiseBuffer;
    windSource.loop = true;

    const windLowFilter = ctx.createBiquadFilter();
    windLowFilter.type = 'bandpass';
    windLowFilter.frequency.value = 168;
    windLowFilter.Q.value = 1.5;

    const windHighFilter = ctx.createBiquadFilter();
    windHighFilter.type = 'bandpass';
    windHighFilter.frequency.value = 420;
    windHighFilter.Q.value = 2.4;

    const windGain = ctx.createGain();
    windGain.gain.value = 0.38;

    const windLfoA = ctx.createOscillator();
    windLfoA.frequency.value = 0.043;
    const windLfoAGain = ctx.createGain();
    windLfoAGain.gain.value = 62;
    windLfoA.connect(windLfoAGain);
    windLfoAGain.connect(windLowFilter.frequency);

    const windLfoB = ctx.createOscillator();
    windLfoB.frequency.value = 0.029;
    const windLfoBGain = ctx.createGain();
    windLfoBGain.gain.value = 135;
    windLfoB.connect(windLfoBGain);
    windLfoBGain.connect(windHighFilter.frequency);

    windSource.connect(windLowFilter);
    windSource.connect(windHighFilter);
    windLowFilter.connect(windGain);
    windHighFilter.connect(windGain);
    windGain.connect(ambientBus);
    windGain.connect(reverbNode);

    windSource.start();
    windLfoA.start();
    windLfoB.start();

    // Layer 2: Distant Cathedral Stone Resonance Drone (D Dorian Fifths)
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 230;
    droneFilter.Q.value = 0.7;

    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.055;
    droneFilter.connect(droneGain);
    droneGain.connect(ambientBus);
    droneGain.connect(reverbNode);

    const droneVoices = [
      { freq: 73.42, type: 'triangle', gain: 0.42 },  // D2
      { freq: 110.00, type: 'sine', gain: 0.30 },     // A2
      { freq: 146.83, type: 'sine', gain: 0.16 },     // D3
      { freq: 174.61, type: 'sine', gain: 0.09 }      // F3 (minor third shimmer)
    ];

    for (const v of droneVoices) {
      const osc = ctx.createOscillator();
      osc.type = v.type;
      osc.frequency.value = v.freq;
      const g = ctx.createGain();
      g.gain.value = v.gain;
      osc.connect(g);
      g.connect(droneFilter);
      osc.start();
    }

    const droneBreathLfo = ctx.createOscillator();
    droneBreathLfo.frequency.value = 0.065;
    const droneBreathDepth = ctx.createGain();
    droneBreathDepth.gain.value = 0.016;
    droneBreathLfo.connect(droneBreathDepth);
    droneBreathDepth.connect(droneGain.gain);
    droneBreathLfo.start();

    graphInitialized = true;
    scheduleNextWindChimeCluster();
    scheduleNextStoneEcho();
    return true;
  }

  function triggerChimeNote(freq, delayOffsetSec = 0, gainScale = 1, panVal = 0) {
    if (!ctx || !enabled || ctx.state !== 'running') return;
    const start = ctx.currentTime + delayOffsetSec;

    const panner = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.setValueAtTime(panVal, start);
      panner.connect(reverbNode);
      panner.connect(dryBus);
    }
    const targetDest = panner || reverbNode;

    // Fundamental + inharmonic bell overtone + airy top partial
    const partials = [
      { ratio: 1.0, amp: 0.045 * gainScale, dur: 2.6 },
      { ratio: 2.756, amp: 0.018 * gainScale, dur: 1.65 },
      { ratio: 4.07, amp: 0.007 * gainScale, dur: 0.95 }
    ];

    for (const p of partials) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * p.ratio, start);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(p.amp, start + 0.014);
      env.gain.exponentialRampToValueAtTime(0.0001, start + p.dur);

      osc.connect(env);
      env.connect(targetDest);
      osc.start(start);
      osc.stop(start + p.dur + 0.05);
    }
  }

  function scheduleNextWindChimeCluster() {
    if (disposed) return;
    if (chimeTimerId) window.clearTimeout(chimeTimerId);
    const waitMs = 2400 + Math.random() * 3800;
    chimeTimerId = window.setTimeout(() => {
      if (disposed) return;
      if (enabled && ctx && ctx.state === 'running') {
        const noteCount = 1 + Math.floor(Math.random() * 3);
        const basePan = (Math.random() * 2 - 1) * 0.72;
        for (let i = 0; i < noteCount; i++) {
          const freq = CHIME_FREQUENCIES[Math.floor(Math.random() * CHIME_FREQUENCIES.length)];
          const offset = i * (0.16 + Math.random() * 0.28);
          const scale = 0.65 + Math.random() * 0.45;
          const pan = Math.max(-0.85, Math.min(0.85, basePan + (Math.random() - 0.5) * 0.35));
          triggerChimeNote(freq, offset, scale, pan);
        }
      }
      scheduleNextWindChimeCluster();
    }, waitMs);
  }

  function triggerDistantStoneEcho() {
    if (!ctx || !enabled || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const panVal = (Math.random() * 2 - 1) * 0.8;
    const panner = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.setValueAtTime(panVal, now);
      panner.connect(stoneEchoInput);
      panner.connect(reverbNode);
    }
    const dest = panner || stoneEchoInput;

    // Subtle limestone knock resonance
    const bodyOsc = ctx.createOscillator();
    bodyOsc.type = 'triangle';
    const startHz = 95 + Math.random() * 45;
    bodyOsc.frequency.setValueAtTime(startHz, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(42, now + 0.14);

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.0001, now);
    bodyGain.gain.linearRampToValueAtTime(0.055, now + 0.006);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(dest);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.25);

    // Filtered stone grain tap
    if (noiseBuffer) {
      const tapSrc = ctx.createBufferSource();
      tapSrc.buffer = noiseBuffer;
      const tapFilter = ctx.createBiquadFilter();
      tapFilter.type = 'bandpass';
      tapFilter.frequency.setValueAtTime(360 + Math.random() * 340, now);
      tapFilter.Q.value = 3.2;

      const tapGain = ctx.createGain();
      tapGain.gain.setValueAtTime(0.0001, now);
      tapGain.gain.linearRampToValueAtTime(0.09, now + 0.005);
      tapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

      tapSrc.connect(tapFilter);
      tapFilter.connect(tapGain);
      tapGain.connect(dest);
      tapSrc.start(now, Math.random() * 3.5, 0.14);
    }
  }

  function scheduleNextStoneEcho() {
    if (disposed) return;
    if (stoneEchoTimerId) window.clearTimeout(stoneEchoTimerId);
    const waitMs = 3800 + Math.random() * 5400;
    stoneEchoTimerId = window.setTimeout(() => {
      if (disposed) return;
      if (enabled && ctx && ctx.state === 'running') {
        triggerDistantStoneEcho();
      }
      scheduleNextStoneEcho();
    }, waitMs);
  }

  function applyMasterEnvelope(targetEnabled) {
    if (!ctx || !masterGain) return;
    const now = ctx.currentTime;
    masterGain.gain.cancelScheduledValues(now);
    masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
    if (targetEnabled) {
      masterGain.gain.linearRampToValueAtTime(0.72, now + 1.15);
    } else {
      masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.28);
    }
  }

  async function unlock() {
    if (disposed || !enabled) return false;
    if (!ensureGraph()) return false;
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch (e) {
        return false;
      }
    }
    applyMasterEnvelope(true);
    return ctx.state === 'running';
  }

  async function setEnabled(nextEnabled) {
    enabled = Boolean(nextEnabled);
    savePreference(enabled);
    if (enabled) {
      const ok = ensureGraph();
      if (ok && ctx) {
        if (ctx.state === 'suspended') {
          try {
            await ctx.resume();
          } catch (e) {}
        }
        applyMasterEnvelope(true);
        // Play a gentle welcoming wind chime so the player hears the cathedral come alive
        triggerChimeNote(587.33, 0.04, 0.9, -0.25);
        triggerChimeNote(880.00, 0.22, 0.75, 0.3);
      }
    } else if (ctx && masterGain) {
      applyMasterEnvelope(false);
    }
    emitState();
    return enabled;
  }

  function toggle() {
    return setEnabled(!enabled);
  }

  const PIECE_MASS_PROFILE = {
    pawn: { mass: 0.78, pitch: 1.18 },
    knight: { mass: 0.94, pitch: 0.98 },
    bishop: { mass: 0.90, pitch: 1.04 },
    rook: { mass: 1.12, pitch: 0.85 },
    queen: { mass: 1.18, pitch: 0.82 },
    king: { mass: 1.28, pitch: 0.74 }
  };

  let lastDebrisClinkMs = 0;

  function clampPan(worldX = 0) {
    return Math.max(-0.82, Math.min(0.82, (Number(worldX) || 0) / 1.42));
  }

  function createBoardSfxSink(worldX = 0, reverbSend = 0.55, echoSend = 0.45) {
    const panVal = clampPan(worldX);
    const panner = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
    if (panner) {
      panner.pan.setValueAtTime(panVal, ctx.currentTime);
      panner.connect(dryBus);
      if (reverbSend > 0) {
        const revGain = ctx.createGain();
        revGain.gain.value = reverbSend;
        panner.connect(revGain);
        revGain.connect(reverbNode);
      }
      if (echoSend > 0) {
        const echoGain = ctx.createGain();
        echoGain.gain.value = echoSend;
        panner.connect(echoGain);
        echoGain.connect(stoneEchoInput);
      }
      return panner;
    }
    return dryBus;
  }

  function playStoneSlide(pieceType = 'pawn', distanceSquares = 1, worldX = 0, durationSec = null) {
    if (!enabled || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const profile = PIECE_MASS_PROFILE[pieceType] || PIECE_MASS_PROFILE.pawn;
    const dur = durationSec
      ? Math.max(0.22, Math.min(1.15, durationSec * 0.84))
      : Math.min(0.75, 0.24 + distanceSquares * 0.09);
    const sink = createBoardSfxSink(worldX, 0.48, 0.22);

    if (noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      if (pieceType === 'knight') {
        // Knight leaps cleanly above the stone tiles with a subtle stone air-whoosh
        filter.frequency.setValueAtTime(220, now);
        filter.frequency.linearRampToValueAtTime(360, now + dur * 0.45);
        filter.frequency.linearRampToValueAtTime(180, now + dur);
        filter.Q.value = 1.25;
      } else {
        // Granite pedestal sliding across polished obsidian flagstones
        filter.frequency.setValueAtTime(290 * profile.pitch, now);
        filter.frequency.linearRampToValueAtTime(175 * profile.pitch, now + dur);
        filter.Q.value = 2.1;
      }

      const gain = ctx.createGain();
      const peakGain = (pieceType === 'knight' ? 0.075 : 0.115) * profile.mass;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peakGain, now + Math.min(0.08, dur * 0.22));
      gain.gain.linearRampToValueAtTime(peakGain * 0.72, now + dur * 0.7);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(sink);
      src.start(now, Math.random() * 3.0, dur + 0.06);
    }
  }

  function playStoneThud(pieceType = 'pawn', worldX = 0, intensityScale = 1, delaySec = 0) {
    if (!enabled || !ctx || ctx.state !== 'running') return;
    const at = ctx.currentTime + Math.max(0, delaySec);
    const profile = PIECE_MASS_PROFILE[pieceType] || PIECE_MASS_PROFILE.pawn;
    const weight = profile.mass * Math.max(0.4, Math.min(1.6, intensityScale));
    const sink = createBoardSfxSink(worldX, 0.56, 0.48);

    // 1. Primary sculpted stone pedestal impact body
    const bodyOsc = ctx.createOscillator();
    bodyOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime(118 * profile.pitch, at);
    bodyOsc.frequency.exponentialRampToValueAtTime(34 * profile.pitch, at + 0.13);

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.0001, at);
    bodyGain.gain.linearRampToValueAtTime(0.21 * weight, at + 0.006);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.16);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(sink);
    bodyOsc.start(at);
    bodyOsc.stop(at + 0.18);

    // 2. Deep obsidian altar sub-resonance
    const subOsc = ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(76 * profile.pitch, at);
    subOsc.frequency.exponentialRampToValueAtTime(28 * profile.pitch, at + 0.17);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.0001, at);
    subGain.gain.linearRampToValueAtTime(0.16 * weight, at + 0.009);
    subGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.21);

    subOsc.connect(subGain);
    subGain.connect(sink);
    subOsc.start(at);
    subOsc.stop(at + 0.24);

    // 3. Sharp marble-on-obsidian contact transient click
    if (noiseBuffer) {
      const clickSrc = ctx.createBufferSource();
      clickSrc.buffer = noiseBuffer;

      const clickFilter = ctx.createBiquadFilter();
      clickFilter.type = 'bandpass';
      clickFilter.frequency.setValueAtTime(920 * profile.pitch, at);
      clickFilter.Q.value = 2.4;

      const clickGain = ctx.createGain();
      clickGain.gain.setValueAtTime(0.0001, at);
      clickGain.gain.linearRampToValueAtTime(0.15 * weight, at + 0.003);
      clickGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.042);

      clickSrc.connect(clickFilter);
      clickFilter.connect(clickGain);
      clickGain.connect(sink);
      clickSrc.start(at, Math.random() * 3.5, 0.06);
    }
  }

  function playCastleDoubleThud(kingWorldX = 0, rookWorldX = 0) {
    playStoneThud('king', kingWorldX, 1.05, 0);
    playStoneThud('rook', rookWorldX, 0.98, 0.095);
  }

  function playStoneContact(attackerType = 'queen', worldX = 0) {
    if (!enabled || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const profile = PIECE_MASS_PROFILE[attackerType] || PIECE_MASS_PROFILE.queen;
    const sink = createBoardSfxSink(worldX, 0.62, 0.54);

    // Sharp stone weapon strike crack before defender bursts
    const strikeOsc = ctx.createOscillator();
    strikeOsc.type = 'triangle';
    strikeOsc.frequency.setValueAtTime(175 * profile.pitch, now);
    strikeOsc.frequency.exponentialRampToValueAtTime(54, now + 0.11);

    const strikeGain = ctx.createGain();
    strikeGain.gain.setValueAtTime(0.0001, now);
    strikeGain.gain.linearRampToValueAtTime(0.17 * profile.mass, now + 0.004);
    strikeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    strikeOsc.connect(strikeGain);
    strikeGain.connect(sink);
    strikeOsc.start(now);
    strikeOsc.stop(now + 0.16);

    if (noiseBuffer) {
      const snapSrc = ctx.createBufferSource();
      snapSrc.buffer = noiseBuffer;
      const snapFilter = ctx.createBiquadFilter();
      snapFilter.type = 'bandpass';
      snapFilter.frequency.setValueAtTime(1480, now);
      snapFilter.Q.value = 3.2;

      const snapGain = ctx.createGain();
      snapGain.gain.setValueAtTime(0.0001, now);
      snapGain.gain.linearRampToValueAtTime(0.24, now + 0.003);
      snapGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

      snapSrc.connect(snapFilter);
      snapFilter.connect(snapGain);
      snapGain.connect(sink);
      snapSrc.start(now, Math.random() * 3.0, 0.08);
    }
  }

  function playStoneShatter(capturedType = 'pawn', worldX = 0) {
    if (!enabled || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const profile = PIECE_MASS_PROFILE[capturedType] || PIECE_MASS_PROFILE.pawn;
    const sink = createBoardSfxSink(worldX, 0.78, 0.68);

    // 1. Heavy granite fracture boom
    const impactOsc = ctx.createOscillator();
    impactOsc.type = 'triangle';
    impactOsc.frequency.setValueAtTime(148 * profile.pitch, now);
    impactOsc.frequency.exponentialRampToValueAtTime(28, now + 0.36);

    const impactGain = ctx.createGain();
    impactGain.gain.setValueAtTime(0.0001, now);
    impactGain.gain.linearRampToValueAtTime(0.30 * profile.mass, now + 0.006);
    impactGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.44);

    impactOsc.connect(impactGain);
    impactGain.connect(sink);
    impactOsc.start(now);
    impactOsc.stop(now + 0.48);

    // 2. Sub-bass altar shockwave
    const shockOsc = ctx.createOscillator();
    shockOsc.type = 'sine';
    shockOsc.frequency.setValueAtTime(86 * profile.pitch, now);
    shockOsc.frequency.exponentialRampToValueAtTime(24, now + 0.42);

    const shockGain = ctx.createGain();
    shockGain.gain.setValueAtTime(0.0001, now);
    shockGain.gain.linearRampToValueAtTime(0.22 * profile.mass, now + 0.008);
    shockGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);

    shockOsc.connect(shockGain);
    shockGain.connect(sink);
    shockOsc.start(now);
    shockOsc.stop(now + 0.50);

    // 3. Sharp mineral fracture crack + crashing limestone rubble + scattered fragment bounces
    if (noiseBuffer) {
      const crackSrc = ctx.createBufferSource();
      crackSrc.buffer = noiseBuffer;
      const crackFilter = ctx.createBiquadFilter();
      crackFilter.type = 'bandpass';
      crackFilter.frequency.setValueAtTime(1850, now);
      crackFilter.Q.value = 2.6;

      const crackGain = ctx.createGain();
      crackGain.gain.setValueAtTime(0.0001, now);
      crackGain.gain.linearRampToValueAtTime(0.36, now + 0.003);
      crackGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);

      crackSrc.connect(crackFilter);
      crackFilter.connect(crackGain);
      crackGain.connect(sink);
      crackSrc.start(now, Math.random() * 2.5, 0.12);

      const crashSrc = ctx.createBufferSource();
      crashSrc.buffer = noiseBuffer;
      const crashFilter = ctx.createBiquadFilter();
      crashFilter.type = 'bandpass';
      crashFilter.frequency.setValueAtTime(920 * profile.pitch, now);
      crashFilter.frequency.exponentialRampToValueAtTime(185, now + 0.48);
      crashFilter.Q.value = 1.05;

      const crashGain = ctx.createGain();
      crashGain.gain.setValueAtTime(0.0001, now);
      crashGain.gain.linearRampToValueAtTime(0.38 * profile.mass, now + 0.01);
      crashGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.52);

      crashSrc.connect(crashFilter);
      crashFilter.connect(crashGain);
      crashGain.connect(sink);
      crashSrc.start(now, Math.random() * 2.5, 0.56);

      // 5 cascading rock-shard clatter bursts across stereo field
      for (let i = 0; i < 5; i++) {
        const delay = 0.075 + i * 0.078 + Math.random() * 0.035;
        const shardSink = createBoardSfxSink(worldX + (Math.random() - 0.5) * 0.9, 0.65, 0.55);
        const shardSrc = ctx.createBufferSource();
        shardSrc.buffer = noiseBuffer;
        const shardFilter = ctx.createBiquadFilter();
        shardFilter.type = 'bandpass';
        shardFilter.frequency.setValueAtTime(880 + Math.random() * 1250, now + delay);
        shardFilter.Q.value = 3.8;

        const shardGain = ctx.createGain();
        shardGain.gain.setValueAtTime(0.0001, now + delay);
        shardGain.gain.linearRampToValueAtTime(0.14 / (1 + i * 0.32), now + delay + 0.004);
        shardGain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.095);

        shardSrc.connect(shardFilter);
        shardFilter.connect(shardGain);
        shardGain.connect(shardSink);
        shardSrc.start(now + delay, Math.random() * 3.2, 0.13);
      }
    }
  }

  function playDebrisClink(worldX = 0, bounceSpeed = 1) {
    if (!enabled || !ctx || ctx.state !== 'running') return;
    const nowMs = performance.now();
    if (nowMs - lastDebrisClinkMs < 65) return;
    lastDebrisClinkMs = nowMs;

    const now = ctx.currentTime;
    const normSpeed = Math.max(0.25, Math.min(1.2, bounceSpeed / 2.4));
    const sink = createBoardSfxSink(worldX, 0.52, 0.38);

    const clinkOsc = ctx.createOscillator();
    clinkOsc.type = 'triangle';
    const baseHz = 540 + Math.random() * 680;
    clinkOsc.frequency.setValueAtTime(baseHz, now);
    clinkOsc.frequency.exponentialRampToValueAtTime(baseHz * 0.58, now + 0.045);

    const clinkGain = ctx.createGain();
    clinkGain.gain.setValueAtTime(0.0001, now);
    clinkGain.gain.linearRampToValueAtTime(0.045 * normSpeed, now + 0.002);
    clinkGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    clinkOsc.connect(clinkGain);
    clinkGain.connect(sink);
    clinkOsc.start(now);
    clinkOsc.stop(now + 0.065);
  }

  function playHintChime() {
    if (!enabled) return;
    unlock().then((ready) => {
      if (!ready) return;
      triggerChimeNote(698.46, 0.02, 0.9, -0.2);
      triggerChimeNote(1046.50, 0.14, 1.0, 0.25);
    });
  }

  function playCheckmateBell() {
    if (!enabled || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const bellPartials = [
      { freq: 146.83, amp: 0.15, dur: 4.4 },  // D3
      { freq: 220.00, amp: 0.09, dur: 3.6 },  // A3
      { freq: 293.66, amp: 0.07, dur: 3.1 },  // D4
      { freq: 349.23, amp: 0.045, dur: 2.5 }, // F4
      { freq: 587.33, amp: 0.025, dur: 1.9 }  // D5
    ];

    for (const p of bellPartials) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.freq, now);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(p.amp, now + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, now + p.dur);

      osc.connect(g);
      g.connect(dryBus);
      g.connect(reverbNode);
      osc.start(now);
      osc.stop(now + p.dur + 0.08);
    }
  }

  let lastGlassTinkleMs = 0;

  function playStainedGlassShatter(worldX = 0) {
    if (!enabled || !ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const sink = createBoardSfxSink(worldX, 0.85, 0.72);

    // 1. Initial sharp stained-glass pane rupture burst
    if (noiseBuffer) {
      const burstSrc = ctx.createBufferSource();
      burstSrc.buffer = noiseBuffer;
      const burstFilter = ctx.createBiquadFilter();
      burstFilter.type = 'highpass';
      burstFilter.frequency.setValueAtTime(2200, now);
      burstFilter.Q.value = 1.6;

      const burstGain = ctx.createGain();
      burstGain.gain.setValueAtTime(0.0001, now);
      burstGain.gain.linearRampToValueAtTime(0.24, now + 0.004);
      burstGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

      burstSrc.connect(burstFilter);
      burstFilter.connect(burstGain);
      burstGain.connect(sink);
      burstSrc.start(now, Math.random() * 2.5, 0.26);
    }

    // 2. Shimmering cascade of 9 prismatic stained-glass shard tinkles across stereo cathedral nave
    const glassScale = [1760, 2093, 2349.3, 2637, 2793.8, 3136, 3520, 4186];
    for (let i = 0; i < 9; i++) {
      const delay = 0.04 + i * 0.072 + Math.random() * 0.045;
      const shardSink = createBoardSfxSink((Math.random() - 0.5) * 2.4, 0.82, 0.65);
      const freq = glassScale[Math.floor(Math.random() * glassScale.length)] * (0.97 + Math.random() * 0.06);

      const oscA = ctx.createOscillator();
      oscA.type = 'sine';
      oscA.frequency.setValueAtTime(freq, now + delay);

      const oscB = ctx.createOscillator();
      oscB.type = 'sine';
      oscB.frequency.setValueAtTime(freq * 1.414, now + delay);

      const env = ctx.createGain();
      const peak = (0.045 - i * 0.0032);
      env.gain.setValueAtTime(0.0001, now + delay);
      env.gain.linearRampToValueAtTime(Math.max(0.012, peak), now + delay + 0.003);
      env.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.24);

      oscA.connect(env);
      oscB.connect(env);
      env.connect(shardSink);
      oscA.start(now + delay);
      oscB.start(now + delay);
      oscA.stop(now + delay + 0.28);
      oscB.stop(now + delay + 0.28);
    }
  }

  function playGlassTinkle(worldX = 0, bounceSpeed = 1) {
    if (!enabled || !ctx || ctx.state !== 'running') return;
    const nowMs = performance.now();
    if (nowMs - lastGlassTinkleMs < 55) return;
    lastGlassTinkleMs = nowMs;

    const now = ctx.currentTime;
    const sink = createBoardSfxSink(worldX, 0.72, 0.45);
    const freq = 2100 + Math.random() * 2200;
    const normSpeed = Math.max(0.3, Math.min(1.2, bounceSpeed / 2.2));

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.026 * normSpeed, now + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    osc.connect(g);
    g.connect(sink);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  function getState() {
    return {
      enabled,
      unlocked: Boolean(ctx && ctx.state === 'running'),
      contextState: ctx ? ctx.state : 'uninitialized'
    };
  }

  function dispose() {
    disposed = true;
    if (chimeTimerId) window.clearTimeout(chimeTimerId);
    if (stoneEchoTimerId) window.clearTimeout(stoneEchoTimerId);
    if (ctx && typeof ctx.close === 'function') {
      ctx.close().catch(() => {});
    }
  }

  return {
    unlock,
    toggle,
    setEnabled,
    isEnabled: () => enabled,
    getState,
    playStoneSlide,
    playStoneThud,
    playCastleDoubleThud,
    playStoneContact,
    playStoneShatter,
    playDebrisClink,
    playStainedGlassShatter,
    playGlassTinkle,
    playHintChime,
    playCheckmateBell,
    dispose
  };
}
