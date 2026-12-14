// Read-aloud narrator and background music for the Bible reader.
// Both are self-contained; app.js wires them to the page.

/* ------------------------------------------------------------------ */
/* Narrator: reads verses aloud with the computer's built-in voices.   */
/* ------------------------------------------------------------------ */
class Narrator {
  /**
   * hooks.page()        -> { intro, items: [{ key, text }] } for what is on screen now
   * hooks.startKey()    -> key of the verse the user chose, or null for the start
   * hooks.nextPage()    -> moves the reader to the next chapter/reading; false at the end
   * hooks.highlight(k)  -> marks the verse being read (null clears)
   * hooks.onState(s)    -> "playing" | "paused" | "stopped"
   */
  constructor(hooks) {
    this.hooks = hooks;
    this.state = "stopped";
    this.queue = [];
    this.index = 0;
    this.token = 0;
    this.voiceURI = localStorage.getItem("bible-reader-voice") || "";
    this.rate = Number(localStorage.getItem("bible-reader-rate")) || 0.95;
    this.supported = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
  }

  voices() {
    if (!this.supported) return [];
    return speechSynthesis.getVoices().filter((voice) => voice.lang.toLowerCase().startsWith("en"));
  }

  pickVoice() {
    const voices = this.voices();
    return voices.find((voice) => voice.voiceURI === this.voiceURI)
      || voices.find((voice) => voice.default)
      || voices.find((voice) => /en[-_]GB/i.test(voice.lang) && voice.localService)
      || voices.find((voice) => voice.localService)
      || voices[0]
      || null;
  }

  setVoice(uri) {
    this.voiceURI = uri;
    localStorage.setItem("bible-reader-voice", uri);
  }

  setRate(rate) {
    this.rate = rate;
    localStorage.setItem("bible-reader-rate", String(rate));
  }

  buildQueue(fromKey) {
    const { intro, items } = this.hooks.page();
    let start = 0;
    if (fromKey !== null && fromKey !== undefined) {
      const found = items.findIndex((item) => String(item.key) === String(fromKey));
      start = Math.max(found, 0);
    }
    const queue = items.slice(start);
    if (start === 0 && intro) {
      queue.unshift({ key: null, text: intro });
    }
    this.queue = queue;
    this.index = 0;
  }

  play() {
    if (!this.supported) return;
    if (this.state === "paused") {
      this.setState("playing");
      this.speakCurrent();
      return;
    }
    if (this.state === "playing") return;
    this.buildQueue(this.hooks.startKey());
    this.setState("playing");
    this.speakCurrent();
  }

  // Start (or restart) from a verse the user picked while listening.
  playFrom(key) {
    if (!this.supported) return;
    this.cancelSpeech();
    this.buildQueue(key);
    this.setState("playing");
    this.speakCurrent();
  }

  // Pause cancels the voice and remembers the verse; resume re-reads that verse.
  // (speechSynthesis.pause() is unreliable across browsers and platforms.)
  pause() {
    if (this.state !== "playing") return;
    this.cancelSpeech();
    this.setState("paused");
  }

  toggle() {
    if (this.state === "playing") this.pause();
    else this.play();
  }

  stop() {
    if (this.state === "stopped") return;
    this.cancelSpeech();
    this.queue = [];
    this.index = 0;
    this.hooks.highlight(null);
    this.setState("stopped");
  }

  cancelSpeech() {
    this.token += 1;
    if (this.supported) speechSynthesis.cancel();
  }

  setState(state) {
    this.state = state;
    this.hooks.onState(state);
  }

  speakCurrent() {
    const token = ++this.token;
    const item = this.queue[this.index];
    if (!item) {
      this.finishPage(token);
      return;
    }
    this.hooks.highlight(item.key);
    const utterance = new SpeechSynthesisUtterance(item.text);
    const voice = this.pickVoice();
    if (voice) {
      try {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      } catch {
        // Fall back to the system default voice.
      }
    }
    utterance.rate = this.rate;
    const advance = () => {
      if (token !== this.token || this.state !== "playing") return;
      this.index += 1;
      setTimeout(() => {
        if (token === this.token && this.state === "playing") this.speakCurrent();
      }, item.key === null ? 450 : 160);
    };
    utterance.onend = advance;
    utterance.onerror = (event) => {
      if (event.error === "interrupted" || event.error === "canceled") return;
      advance();
    };
    this.current = utterance; // keep a reference so the end event always fires
    // A short delay after cancel() avoids dropped utterances in Chromium.
    setTimeout(() => {
      if (token === this.token && this.state === "playing") speechSynthesis.speak(utterance);
    }, 60);
  }

  finishPage(token) {
    if (token !== this.token) return;
    if (this.hooks.nextPage()) {
      this.buildQueue(null);
      this.speakCurrent();
    } else {
      this.stop();
    }
  }
}

/* ------------------------------------------------------------------ */
/* Music: gentle ambient music generated live with the Web Audio API.  */
/* An original slow chord progression with soft harp-like notes.       */
/* ------------------------------------------------------------------ */
class AmbientMusic {
  constructor() {
    this.ctx = null;
    this.playing = false;
    this.volume = Number(localStorage.getItem("bible-reader-music-volume") ?? 0.35);
    if (!Number.isFinite(this.volume)) this.volume = 0.35;
    this.ducked = false;
    this.timer = null;
    this.nextChordTime = 0;
    this.chordIndex = 0;
    this.supported = Boolean(window.AudioContext || window.webkitAudioContext);
  }

  static note(name) {
    const names = { C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, "A#": 10, B: 11 };
    const [, letter, octave] = /^([A-G]#?)(\d)$/.exec(name);
    const midi = (Number(octave) + 1) * 12 + names[letter];
    return 440 * 2 ** ((midi - 69) / 12);
  }

  setup() {
    const Context = window.AudioContext || window.webkitAudioContext;
    const ctx = new Context();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -18;
    compressor.ratio.value = 3;
    this.master.connect(compressor).connect(ctx.destination);

    // Long, soft reverb made from decaying noise.
    this.reverb = ctx.createConvolver();
    const seconds = 4.5;
    const impulse = ctx.createBuffer(2, ctx.sampleRate * seconds, ctx.sampleRate);
    for (let channel = 0; channel < 2; channel += 1) {
      const data = impulse.getChannelData(channel);
      for (let i = 0; i < data.length; i += 1) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2.6;
      }
    }
    this.reverb.buffer = impulse;
    const wet = ctx.createGain();
    wet.gain.value = 0.55;
    this.reverb.connect(wet).connect(this.master);

    this.dry = ctx.createGain();
    this.dry.gain.value = 0.6;
    this.dry.connect(this.master);

    this.padFilter = ctx.createBiquadFilter();
    this.padFilter.type = "lowpass";
    this.padFilter.frequency.value = 950;
    this.padFilter.Q.value = 0.4;
    this.padFilter.connect(this.dry);
    this.padFilter.connect(this.reverb);

    // Very quiet drone on D.
    const drone = ctx.createOscillator();
    drone.type = "sine";
    drone.frequency.value = AmbientMusic.note("D2");
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0.05;
    drone.connect(droneGain).connect(this.padFilter);
    drone.start();
  }

  // D major: I – vi – IV – V – I – IV – ii – V
  static progression = [
    ["D3", "F#3", "A3", "D4"],
    ["B2", "F#3", "B3", "D4"],
    ["G2", "D3", "G3", "B3"],
    ["A2", "E3", "A3", "C#4"],
    ["D3", "A3", "D4", "F#4"],
    ["G2", "B3", "D4", "G4"],
    ["E3", "G3", "B3", "E4"],
    ["A2", "E3", "A3", "C#4"]
  ];

  static melodyNotes = ["D4", "E4", "F#4", "A4", "B4", "D5", "E5", "F#5", "A5"];

  scheduleChord(time) {
    const ctx = this.ctx;
    const chord = AmbientMusic.progression[this.chordIndex % AmbientMusic.progression.length];
    const length = 9;
    for (const name of chord) {
      const frequency = AmbientMusic.note(name);
      for (const detune of [-6, 5]) {
        const osc = ctx.createOscillator();
        osc.type = "triangle";
        osc.frequency.value = frequency;
        osc.detune.value = detune;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(0.045, time + 3);
        gain.gain.setValueAtTime(0.045, time + length - 1);
        gain.gain.linearRampToValueAtTime(0, time + length + 3);
        osc.connect(gain).connect(this.padFilter);
        osc.start(time);
        osc.stop(time + length + 3.2);
      }
    }
    // A few soft harp-like notes over each chord.
    const plucks = 3 + Math.floor(Math.random() * 3);
    for (let k = 0; k < plucks; k += 1) {
      const at = time + 0.8 + Math.random() * (length - 1.5);
      const name = AmbientMusic.melodyNotes[Math.floor(Math.random() * AmbientMusic.melodyNotes.length)];
      this.pluck(AmbientMusic.note(name), at);
    }
    this.chordIndex += 1;
    return length;
  }

  pluck(frequency, time) {
    const ctx = this.ctx;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(0.07, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0008, time + 3.2);
    gain.connect(this.reverb);
    gain.connect(this.dry);
    for (const [type, mult, level] of [["sine", 1, 1], ["triangle", 2, 0.25]]) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = frequency * mult;
      const partial = ctx.createGain();
      partial.gain.value = level;
      osc.connect(partial).connect(gain);
      osc.start(time);
      osc.stop(time + 3.3);
    }
  }

  tick() {
    while (this.nextChordTime < this.ctx.currentTime + 4) {
      this.nextChordTime += this.scheduleChord(this.nextChordTime);
    }
  }

  targetGain() {
    return this.volume * (this.ducked ? 0.35 : 1);
  }

  applyGain(seconds = 1.2) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(this.master.gain.value, now);
    this.master.gain.linearRampToValueAtTime(this.playing ? this.targetGain() : 0, now + seconds);
  }

  async start() {
    if (!this.supported || this.playing) return;
    if (!this.ctx) this.setup();
    await this.ctx.resume();
    this.playing = true;
    this.nextChordTime = this.ctx.currentTime + 0.1;
    this.tick();
    this.timer = setInterval(() => this.tick(), 1000);
    this.applyGain(2.5);
  }

  stop() {
    if (!this.playing) return;
    this.playing = false;
    clearInterval(this.timer);
    this.applyGain(1.2);
    const ctx = this.ctx;
    setTimeout(() => {
      if (!this.playing && ctx.state === "running") ctx.suspend();
    }, 1500);
  }

  toggle() {
    if (this.playing) this.stop();
    else this.start();
    return !this.playing;
  }

  setVolume(volume) {
    this.volume = volume;
    localStorage.setItem("bible-reader-music-volume", String(volume));
    this.applyGain(0.3);
  }

  duck(on) {
    this.ducked = on;
    this.applyGain(1);
  }
}
