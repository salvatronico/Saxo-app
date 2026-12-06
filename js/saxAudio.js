/* ==========================================================================
   MOTOR DE SONIDO DEL SAXOFÓN ALTO EN Mi♭ (js/saxAudio.js)
   Sintetizador físico expresivo construido con Web Audio API nativa:
   - Armónicos de caña simple en tubo cónico (diente de sierra + cuerpo cálido)
   - Banco de filtros formantes reales del saxofón alto (~620 Hz y ~1450 Hz)
   - Ataque suave de soplo (ruido de aire filtrado) y vibrato natural
   - Reverberación cálida de sala de madera (estudio años 80)
   100% offline, sin archivos externos y fácil de reemplazar luego por samples.
   ========================================================================== */

(function (global) {
  class SaxAudio {
    constructor() {
      this.ctx = null;
      this.enabled = true;
      this.masterGain = null;
      this.reverbNode = null;
      this.noiseBuffer = null;
      this.activeVoice = null;
      this.sustained = false;
    }

    _ensureContext() {
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();

        // Salida maestra con compresor suave para evitar distorsión
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.ratio.value = 3.2;

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.72;

        // Reverberación cálida de estudio de madera (impulse response procedural)
        this.reverbNode = this.ctx.createConvolver();
        this.reverbNode.buffer = this._createWarmStudioIR(0.75);

        const dryGain = this.ctx.createGain();
        dryGain.gain.value = 0.86;
        const wetGain = this.ctx.createGain();
        wetGain.gain.value = 0.22;

        this.masterGain.connect(dryGain);
        this.masterGain.connect(this.reverbNode);
        this.reverbNode.connect(wetGain);

        dryGain.connect(comp);
        wetGain.connect(comp);
        comp.connect(this.ctx.destination);

        this.noiseBuffer = this._createNoiseBuffer();
      }

      if (this.ctx.state === "suspended") {
        this.ctx.resume();
      }
      return true;
    }

    _createWarmStudioIR(seconds) {
      const rate = this.ctx.sampleRate;
      const len = Math.floor(rate * seconds);
      const buf = this.ctx.createBuffer(2, len, rate);
      for (let ch = 0; ch < 2; ch++) {
        const data = buf.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < len; i++) {
          const decay = Math.pow(1 - i / len, 2.8);
          const white = (Math.random() * 2 - 1) * decay;
          // Filtrado pasa-bajos cálido (reflexiones de madera)
          lp = lp * 0.78 + white * 0.22;
          data[i] = lp;
        }
      }
      return buf;
    }

    _createNoiseBuffer() {
      const rate = this.ctx.sampleRate;
      const buf = this.ctx.createBuffer(1, rate * 2, rate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      return buf;
    }

    setEnabled(enabled) {
      this.enabled = Boolean(enabled);
      if (!this.enabled) {
        this.stop();
      }
    }

    isEnabled() {
      return this.enabled;
    }

    isSustaining() {
      return this.sustained && Boolean(this.activeVoice);
    }

    _createVoice(freqHz) {
      const now = this.ctx.currentTime;

      // 1. Oscilador principal de caña en tubo cónico (sawtooth) + cuerpo cálido (triangle)
      const oscMain = this.ctx.createOscillator();
      oscMain.type = "sawtooth";
      oscMain.frequency.setValueAtTime(freqHz, now);

      const oscWarm = this.ctx.createOscillator();
      oscWarm.type = "triangle";
      oscWarm.frequency.setValueAtTime(freqHz, now);
      oscWarm.detune.setValueAtTime(-3.5, now);

      const oscHarm = this.ctx.createOscillator();
      oscHarm.type = "sine";
      oscHarm.frequency.setValueAtTime(freqHz * 2, now);
      oscHarm.detune.setValueAtTime(2.5, now);

      const gMain = this.ctx.createGain();
      gMain.gain.value = 0.56;
      const gWarm = this.ctx.createGain();
      gWarm.gain.value = 0.42;
      const gHarm = this.ctx.createGain();
      gHarm.gain.value = 0.14;

      // 2. Soplo sutil de aire rozando la caña
      const breathSrc = this.ctx.createBufferSource();
      breathSrc.buffer = this.noiseBuffer;
      breathSrc.loop = true;

      const breathFilter = this.ctx.createBiquadFilter();
      breathFilter.type = "bandpass";
      breathFilter.frequency.setValueAtTime(1750, now);
      breathFilter.Q.value = 1.6;

      const breathGain = this.ctx.createGain();
      breathGain.gain.setValueAtTime(0.001, now);
      breathGain.gain.linearRampToValueAtTime(0.055, now + 0.045);
      breathGain.gain.exponentialRampToValueAtTime(0.022, now + 0.24);

      // 3. Filtro dinámico de embocadura + banco formante de saxofón alto
      const toneLP = this.ctx.createBiquadFilter();
      toneLP.type = "lowpass";
      toneLP.Q.value = 1.3;
      const cutoffStart = Math.min(3400, freqHz * 1.8);
      const cutoffPeak = Math.min(3900, freqHz * 4.4);
      const cutoffSustain = Math.min(3100, freqHz * 3.1);
      toneLP.frequency.setValueAtTime(cutoffStart, now);
      toneLP.frequency.exponentialRampToValueAtTime(cutoffPeak, now + 0.09);
      toneLP.frequency.exponentialRampToValueAtTime(cutoffSustain, now + 0.34);

      const formantLow = this.ctx.createBiquadFilter();
      formantLow.type = "peaking";
      formantLow.frequency.value = 620;
      formantLow.Q.value = 1.8;
      formantLow.gain.value = 4.8;

      const formantMid = this.ctx.createBiquadFilter();
      formantMid.type = "peaking";
      formantMid.frequency.value = 1440;
      formantMid.Q.value = 2.3;
      formantMid.gain.value = 3.8;

      // 4. Envolvente suave de volumen (ataque de lengüeta sin chasquidos)
      const envGain = this.ctx.createGain();
      envGain.gain.setValueAtTime(0.0001, now);
      envGain.gain.linearRampToValueAtTime(0.55, now + 0.065);
      envGain.gain.linearRampToValueAtTime(0.46, now + 0.22);

      // 5. Vibrato natural de saxofón que entra suavemente tras el ataque
      const lfo = this.ctx.createOscillator();
      lfo.type = "sine";
      lfo.frequency.value = 5.1;

      const lfoGain = this.ctx.createGain();
      lfoGain.gain.setValueAtTime(0.0, now);
      lfoGain.gain.linearRampToValueAtTime(freqHz * 0.0085, now + 0.42);

      lfo.connect(lfoGain);
      lfoGain.connect(oscMain.frequency);
      lfoGain.connect(oscWarm.frequency);

      // Conexiones
      oscMain.connect(gMain);
      oscWarm.connect(gWarm);
      oscHarm.connect(gHarm);
      gMain.connect(toneLP);
      gWarm.connect(toneLP);
      gHarm.connect(toneLP);

      breathSrc.connect(breathFilter);
      breathFilter.connect(breathGain);
      breathGain.connect(formantLow);

      toneLP.connect(formantLow);
      formantLow.connect(formantMid);
      formantMid.connect(envGain);
      envGain.connect(this.masterGain);

      oscMain.start(now);
      oscWarm.start(now);
      oscHarm.start(now);
      breathSrc.start(now);
      lfo.start(now);

      return {
        oscMain,
        oscWarm,
        oscHarm,
        breathSrc,
        lfo,
        lfoGain,
        toneLP,
        envGain,
        stopTimer: null
      };
    }

    // Reproduce una nota expresiva breve (al tocar una llave o elegir una nota)
    playNote(freqHz, durationSec) {
      if (!this.enabled || !this._ensureContext()) return;

      // Si estamos en modo "soplo sostenido", cambiamos la altura con ligado suave (legato)
      if (this.sustained && this.activeVoice) {
        this.glideTo(freqHz);
        return;
      }

      this.stop(0.04);
      const voice = this._createVoice(freqHz);
      this.activeVoice = voice;
      this.sustained = false;

      const dur = durationSec || 1.05;
      voice.stopTimer = setTimeout(() => {
        if (this.activeVoice === voice && !this.sustained) {
          this.stop(0.18);
        }
      }, dur * 1000);
    }

    // Mantiene el soplo continuo para escuchar cambios en vivo al abrir/cerrar llaves
    startSustained(freqHz) {
      if (!this.enabled || !this._ensureContext()) return;
      this.stop(0.04);
      this.activeVoice = this._createVoice(freqHz);
      this.sustained = true;
    }

    // Transición suave (legato) cuando cambia la digitación durante un soplo continuo
    glideTo(freqHz) {
      if (!this.activeVoice || !this.ctx) return;
      const now = this.ctx.currentTime;
      const v = this.activeVoice;
      v.oscMain.frequency.cancelScheduledValues(now);
      v.oscWarm.frequency.cancelScheduledValues(now);
      v.oscHarm.frequency.cancelScheduledValues(now);
      v.oscMain.frequency.setTargetAtTime(freqHz, now, 0.025);
      v.oscWarm.frequency.setTargetAtTime(freqHz, now, 0.025);
      v.oscHarm.frequency.setTargetAtTime(freqHz * 2, now, 0.025);
      v.lfoGain.gain.setTargetAtTime(freqHz * 0.0085, now, 0.04);
      v.toneLP.frequency.setTargetAtTime(Math.min(3100, freqHz * 3.1), now, 0.04);
    }

    stop(fadeSec) {
      this.sustained = false;
      if (!this.activeVoice || !this.ctx) return;
      const v = this.activeVoice;
      this.activeVoice = null;

      if (v.stopTimer) clearTimeout(v.stopTimer);

      const now = this.ctx.currentTime;
      const fade = fadeSec || 0.14;
      v.envGain.gain.cancelScheduledValues(now);
      v.envGain.gain.setValueAtTime(Math.max(0.0001, v.envGain.gain.value), now);
      v.envGain.gain.exponentialRampToValueAtTime(0.0001, now + fade);

      setTimeout(() => {
        try {
          v.oscMain.stop();
          v.oscWarm.stop();
          v.oscHarm.stop();
          v.breathSrc.stop();
          v.lfo.stop();
        } catch (_) {}
      }, Math.ceil((fade + 0.05) * 1000));
    }
  }

  global.SaxAudio = SaxAudio;
})(window);
