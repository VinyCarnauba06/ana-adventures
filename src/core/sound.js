// src/core/sound.js — música e efeitos 100% sintetizados (Web Audio)

const Sound = (() => {
  let ctx = null, master = null, comp = null, musicBus = null, sfxBus = null, reverbIn = null
  let noiseBuf = null
  let muted = !!Store.data.muted
  let pending = null
  let current = null

  const BASE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
  const midi = s => {
    const m = /^([A-G])([#b]?)(-?\d)$/.exec(s)
    return BASE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (parseInt(m[3], 10) + 1) * 12
  }
  const hz = m => 440 * Math.pow(2, (m - 69) / 12)
  const N = s => hz(typeof s === 'number' ? s : midi(s))

  function build() {
    const AC = window.AudioContext || window.webkitAudioContext
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = muted ? 0 : 0.88
    comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -16; comp.ratio.value = 3.5; comp.attack.value = 0.01; comp.release.value = 0.2
    master.connect(comp); comp.connect(ctx.destination)

    musicBus = ctx.createGain(); musicBus.gain.value = 0.5; musicBus.connect(master)
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.88; sfxBus.connect(master)

    const len = Math.floor(ctx.sampleRate * 2.0)
    const ir = ctx.createBuffer(2, len, ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c)
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.7)
    }
    const conv = ctx.createConvolver(); conv.buffer = ir
    reverbIn = ctx.createGain(); reverbIn.gain.value = 0.3
    const wet = ctx.createGain(); wet.gain.value = 0.45
    reverbIn.connect(conv); conv.connect(wet); wet.connect(master)

    const nl = ctx.sampleRate
    noiseBuf = ctx.createBuffer(1, nl, ctx.sampleRate)
    const nd = noiseBuf.getChannelData(0)
    for (let i = 0; i < nl; i++) nd[i] = Math.random() * 2 - 1
  }

  function startPending() {
    if (pending && ctx && ctx.state === 'running' && !(current && current.name === pending)) startTrack(pending)
  }

  function unlock() {
    if (!ctx) build()
    if (ctx.state === 'running') startPending()
    else ctx.resume().then(startPending).catch(() => {})
  }

  function env(g, t, a, peak, d, end = 0.0001) {
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(peak, t + a)
    g.gain.exponentialRampToValueAtTime(end, t + a + Math.max(0.02, d))
  }

  function osc(type, f, t, dur, out, peak, a = 0.006, glideTo = null) {
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(f, t)
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur)
    env(g, t, a, peak, dur - a)
    o.connect(g); g.connect(out)
    o.start(t); o.stop(t + dur + 0.05)
    return g
  }

  function send(node, amount) {
    const s = ctx.createGain(); s.gain.value = amount
    node.connect(s); s.connect(reverbIn)
  }

  const V = {
    celesta(f, t, dur, vel, out) {
      const g = ctx.createGain(); g.gain.value = 1; g.connect(out); send(g, 0.55)
      osc('sine', f, t, dur, g, 0.22 * vel)
      osc('sine', f * 2, t, dur * 0.55, g, 0.07 * vel)
      osc('triangle', f * 3, t, dur * 0.25, g, 0.03 * vel)
    },
    pluck(f, t, dur, vel, out) {
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'
      lp.frequency.setValueAtTime(3000, t); lp.frequency.exponentialRampToValueAtTime(520, t + dur)
      lp.connect(out); send(lp, 0.25)
      osc('triangle', f, t, dur, lp, 0.21 * vel)
      osc('square', f, t, dur * 0.5, lp, 0.03 * vel)
    },
    synth80(f, t, dur, vel, out) {
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'
      lp.frequency.setValueAtTime(2200, t); lp.frequency.exponentialRampToValueAtTime(360, t + dur)
      lp.Q.value = 4
      lp.connect(out); send(lp, 0.45)
      osc('sawtooth', f, t, dur, lp, 0.14 * vel, 0.008)
      osc('sawtooth', f * 1.006, t, dur, lp, 0.1 * vel, 0.008)
    },
    pad(freqs, t, dur, vel, out) {
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1050
      lp.connect(out); send(lp, 0.5)
      for (const f of freqs) {
        for (const det of [-5, 5]) {
          const o = ctx.createOscillator(), g = ctx.createGain()
          o.type = 'triangle'; o.frequency.value = f; o.detune.value = det
          g.gain.setValueAtTime(0.0001, t)
          g.gain.linearRampToValueAtTime(0.045 * vel, t + Math.min(0.45, dur * 0.35))
          g.gain.setValueAtTime(0.045 * vel, t + dur * 0.72)
          g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.2)
          o.connect(g); g.connect(lp)
          o.start(t); o.stop(t + dur + 0.25)
        }
      }
    },
    bass(f, t, dur, vel, out) {
      osc('sine', f, t, dur, out, 0.3 * vel, 0.01)
      osc('triangle', f, t, dur * 0.65, out, 0.07 * vel, 0.01)
    },
    noise(t, dur, vel, out, type = 'bandpass', freq = 1400, q = 1.5) {
      const s = ctx.createBufferSource(); s.buffer = noiseBuf
      const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q
      const g = ctx.createGain()
      env(g, t, 0.004, vel, dur)
      s.connect(f); f.connect(g); g.connect(out)
      s.start(t); s.stop(t + dur + 0.05)
    }
  }

  // ─── Trilhas por capítulo ─────────────────────────────────────────────────
  const TRACKS = {
    title: {
      step: 0.36,
      len: 16,
      play(s, t, out) {
        const mel = ['B4','E5','G5','F#5','E5','B5','A5','F#5','E5','G5','F#5','D#5','F5','B4',null,null]
        const chords = {
          0: ['E3','G3','B3'], 4: ['C3','E3','G3'], 8: ['A2','C3','E3'], 12: ['B2','D#3','F#3']
        }
        if (mel[s]) V.celesta(N(mel[s]), t, 0.72, 0.85, out)
        if (chords[s]) V.pad(chords[s].map(N), t, 1.35, 0.75, out)
      }
    },
    recife: {
      step: 0.22,
      len: 16,
      play(s, t, out) {
        const mel = ['E5','G5','A5','B5','A5','G5','E5','D5','E5','G5','B5','D6','B5','A5','G5',null]
        const bas = ['E2',null,'E3',null,'C2',null,'C3',null,'G2',null,'G3',null,'D2',null,'D3',null]
        if (mel[s]) V.pluck(N(mel[s]), t, 0.36, 0.8, out)
        if (s % 4 === 0) V.celesta(N(mel[s] || 'E5') * 2, t, 0.5, 0.32, out)
        if (bas[s]) V.bass(N(bas[s]), t, 0.26, 0.7, out)
        if (s % 2 === 1) V.noise(t, 0.05, 0.05, out, 'highpass', 5500)
      }
    },
    maceio: {
      step: 0.2,
      len: 16,
      play(s, t, out) {
        const mel = ['C5','E5','G5','A5','G5','E5','F5','D5','C5','E5','G5','C6','A5','G5','E5','D5']
        const bas = ['C2',null,'G2',null,'A2',null,'E2',null,'F2',null,'C3',null,'G2',null,'D2',null]
        if (mel[s]) V.pluck(N(mel[s]), t, 0.3, 0.82, out)
        if (bas[s]) V.bass(N(bas[s]), t, 0.24, 0.75, out)
        if (s % 4 === 2) V.noise(t, 0.06, 0.07, out, 'highpass', 4200)
      }
    },
    upside: {
      step: 0.145,
      len: 16,
      play(s, t, out) {
        // Arpejo clássico estilo synthwave anos 80 (C-E-G-B-C-B-G-E)
        const arp = ['C3','E3','G3','B3','C4','B3','G3','E3','C3','E3','G3','B3','C4','B3','G3','E3']
        V.synth80(N(arp[s]), t, 0.22, 0.85, out)
        if (s % 8 === 0) V.bass(N('C2'), t, 1.0, 0.95, out)
        if (s === 0) V.pad(['C3','G3','B3'].map(N), t, 2.2, 0.5, out)
      }
    },
    brasilia: {
      step: 0.34,
      len: 16,
      play(s, t, out) {
        const mel = ['G4','B4','D5','G5','F#5','D5','E5','C5','D5','G5','A5','B5','A5','G5','D5',null]
        const chords = {
          0: ['G3','B3','D4'], 4: ['E3','G3','B3'], 8: ['C3','E3','G3'], 12: ['D3','F#3','A3']
        }
        if (mel[s]) V.celesta(N(mel[s]), t, 0.65, 0.75, out)
        if (chords[s]) V.pad(chords[s].map(N), t, 1.3, 0.8, out)
        if (s % 4 === 0 && chords[s]) V.bass(N(chords[s][0]) * 0.5, t, 0.9, 0.55, out)
      }
    },
    finale: {
      step: 0.28,
      len: 16,
      play(s, t, out) {
        const mel = ['C5','E5','G5','C6','B5','G5','A5','C6','G5','E5','F5','A5','G5','D5','E5','C6']
        const chords = {
          0: ['C3','E3','G3'], 4: ['G3','B3','D4'], 8: ['F3','A3','C4'], 12: ['G3','B3','D4']
        }
        if (mel[s]) V.celesta(N(mel[s]), t, 0.62, 0.85, out)
        if (chords[s]) V.pad(chords[s].map(N), t, 1.1, 0.85, out)
        if (s % 4 === 0 && chords[s]) V.bass(N(chords[s][0]) * 0.5, t, 0.7, 0.6, out)
      }
    }
  }

  function stopTrack() {
    if (!current) return
    clearInterval(current.timer)
    if (ctx && current.gain) {
      const now = ctx.currentTime
      current.gain.gain.cancelScheduledValues(now)
      current.gain.gain.setValueAtTime(current.gain.gain.value, now)
      current.gain.gain.linearRampToValueAtTime(0.0001, now + 0.35)
      const oldGain = current.gain
      setTimeout(() => { try { oldGain.disconnect() } catch (e) {} }, 450)
    }
    current = null
  }

  function startTrack(name) {
    pending = name
    if (!ctx || ctx.state !== 'running') return
    if (current && current.name === name) return
    stopTrack()
    const tr = TRACKS[name]
    if (!tr) return
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, ctx.currentTime)
    g.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.4)
    g.connect(musicBus)
    let step = 0
    let nextTime = ctx.currentTime + 0.06
    const timer = setInterval(() => {
      if (!ctx || ctx.state !== 'running') return
      while (nextTime < ctx.currentTime + 0.18) {
        tr.play(step, nextTime, g)
        step = (step + 1) % tr.len
        nextTime += tr.step
      }
    }, 55)
    current = { name, gain: g, timer }
  }

  function playSfx(name) {
    if (!ctx || ctx.state !== 'running' || muted) return
    const t = ctx.currentTime
    if (name === 'jump') {
      osc('sine', 290, t, 0.16, sfxBus, 0.28, 0.004, 620)
    } else if (name === 'doubleJump') {
      osc('triangle', 440, t, 0.18, sfxBus, 0.28, 0.004, 880)
      V.celesta(N('E6'), t + 0.03, 0.25, 0.45, sfxBus)
    } else if (name === 'stomp') {
      osc('triangle', 220, t, 0.14, sfxBus, 0.35, 0.004, 75)
      V.noise(t, 0.08, 0.18, sfxBus, 'lowpass', 900)
    } else if (name === 'collect') {
      V.celesta(N('G5'), t, 0.24, 0.75, sfxBus)
      V.celesta(N('B5'), t + 0.07, 0.28, 0.8, sfxBus)
      V.celesta(N('D6'), t + 0.14, 0.4, 0.9, sfxBus)
    } else if (name === 'snitch') {
      V.celesta(N('E6'), t, 0.22, 0.7, sfxBus)
      V.celesta(N('G#6'), t + 0.06, 0.32, 0.75, sfxBus)
    } else if (name === 'hurt') {
      osc('sawtooth', 240, t, 0.24, sfxBus, 0.22, 0.005, 95)
    } else if (name === 'checkpoint') {
      ;['C5','E5','G5','C6'].forEach((n, i) => V.celesta(N(n), t + i * 0.07, 0.35, 0.75, sfxBus))
    } else if (name === 'portal') {
      osc('sawtooth', 140, t, 0.55, sfxBus, 0.2, 0.03, 420)
      V.noise(t, 0.45, 0.18, sfxBus, 'bandpass', 750, 2.5)
    } else if (name === 'bark') {
      osc('triangle', 460, t, 0.09, sfxBus, 0.32, 0.005, 640)
      osc('triangle', 580, t + 0.07, 0.09, sfxBus, 0.24, 0.005, 320)
    } else if (name === 'talk') {
      V.celesta(N('A5'), t, 0.18, 0.55, sfxBus)
      V.celesta(N('C#6'), t + 0.06, 0.22, 0.55, sfxBus)
    } else if (name === 'click') {
      osc('sine', 620, t, 0.06, sfxBus, 0.18, 0.003, 760)
    } else if (name === 'win') {
      ;['C5','E5','G5','B5','C6','E6'].forEach((n, i) => V.celesta(N(n), t + i * 0.08, 0.55, 0.85, sfxBus))
    }
  }

  function toggleMute() {
    muted = !muted
    Store.data.muted = muted
    Store.save()
    if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.88, ctx.currentTime, 0.04)
    return muted
  }

  return {
    unlock,
    music: startTrack,
    stopMusic: stopTrack,
    sfx: playSfx,
    toggleMute,
    get muted() { return muted }
  }
})()
