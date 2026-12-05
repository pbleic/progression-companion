// Shared renderer checks for source and native packaged-app tests.
exports.runDesktopChecks = async function () {
      const check = (value, description) => { if (!value) throw new Error(description); checks.push(description); };
      const checks = [];
      const byId = id => document.getElementById(id);
      const change = (id, value) => { byId(id).value = value; byId(id).dispatchEvent(new Event('change', {bubbles: true})); };
      const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
      check(document.querySelectorAll('.idea-card').length === 3, 'Offline file startup produces three ideas');
      check(document.querySelectorAll('.voicing-option').length >= 3, 'Guitar voicing diagrams render');
      check(typeof window.require === 'undefined' && typeof window.process === 'undefined', 'Renderer has no Node access');
      change('keySelect', 'D');
      check(byId('verseInput').value === 'Bm G D A', 'Changing key transposes the song');
      for (const target of ['verse', 'chorus', 'bridge']) {
        change('targetSelect', target);
        check(byId(target + 'Input').disabled, target + ' target is protected from manual input');
        document.querySelectorAll('[data-use]')[0].click();
        check(byId(target + 'Input').value.length > 0 && byId('songMap').textContent.includes(byId(target + 'Input').value.split(' ')[0]), target + ' idea can be accepted into the song');
      }
      const NativeAudio = window.AudioContext;
      let analyser, audio;
      window.AudioContext = class extends NativeAudio {
        constructor(...args) {
          super(...args); audio = this; analyser = this.createAnalyser();
          const create = this.createGain.bind(this);
          this.createGain = () => { const gain = create(); const connect = gain.connect.bind(gain); gain.connect = (...values) => { if (values[0] === this.destination) connect(analyser); return connect(...values); }; return gain; };
        }
      };
      document.querySelector('[data-play]').click();
      await pause(200);
      const samples = new Float32Array(analyser.fftSize); analyser.getFloatTimeDomainData(samples);
      check(audio.state === 'running' && samples.some(value => Math.abs(value) > 0.0001), 'Built-in playback generates a non-silent audio signal');
      byId('contextPlay').click();
      // Controllable devices verify MIDI routing without requiring hardware here.
      const messages = [];
      const input = {id: 'test-in', name: 'Test keyboard', onmidimessage: null};
      const output = {id: 'test-out', name: 'Test instrument', send: (data, at) => messages.push({data, at})};
      const midi = {inputs: new Map([[input.id, input]]), outputs: new Map([[output.id, output]])};
      Object.defineProperty(navigator, 'requestMIDIAccess', {configurable: true, value: async () => midi});
      byId('enableMidi').click(); await pause(20);
      change('midiInput', input.id); change('midiOutput', output.id); change('midiChannel', '2');
      check(typeof input.onmidimessage === 'function', 'MIDI input selection attaches handler');
      byId('verseInput').focus();
      for (const note of [60, 64, 67]) input.onmidimessage({data: [0x90, note, 100]});
      await pause(200);
      check(byId('verseInput').value.endsWith('C'), 'MIDI major triad capture adds a chord');
      document.querySelector('[data-voicing]').click();
      check(messages.some(message => message.data[0] === 0x92), 'Selected guitar voicing reaches MIDI output on chosen channel');
      check(messages.some(message => message.data[0] === 0x82 && Number.isFinite(message.at)), 'MIDI note-offs are scheduled');
      messages.length = 0;
      document.querySelector('[data-play]').click(); await pause(50);
      check(messages.some(message => message.data[0] === 0x92), 'Accepted voiced progression reaches MIDI output');
      return checks;
    };

exports.runArrangementChecks = async function (url) {
      const {state} = await import(url);
      const checks = [];
      const check = (value, description) => { if (!value) throw new Error(description); checks.push(description); };
      const snapshot = () => JSON.stringify(state.arrangements.bridge);
      const click = selector => document.querySelector(selector).click();
      click('[data-use="0"]');
      const before = JSON.parse(snapshot());
      click('[data-voicing="1"]');
      check(state.arrangements.bridge[0].voicingIndex === 1, 'Editing the accepted idea updates its selected occurrence');
      check(JSON.stringify(state.arrangements.bridge.slice(1)) === JSON.stringify(before.slice(1)), 'Editing an accepted occurrence preserves the other chords');
      const accepted = snapshot(), context = state.context.bridge;
      const contrast = document.getElementById('contrast');
      contrast.value = '2'; contrast.dispatchEvent(new Event('input', {bubbles: true}));
      click('#generate');
      click('[data-voicing="2"]');
      check(snapshot() === accepted, 'Regenerated unaccepted ideas cannot change the accepted arrangement');
      check(state.context.bridge === context, 'Regeneration preserves accepted chord text');
      click('[data-use="0"]');
      const newAccepted = snapshot();
      click('[data-refresh="0"]');
      click('[data-idea="0"][data-chord="0"]');
      click('[data-voicing="1"]');
      check(snapshot() === newAccepted, 'An unaccepted variation cannot change the accepted arrangement');
      click('[data-use="0"]');
      click('[data-voicing="2"]');
      check(state.arrangements.bridge[0].voicingIndex === 2, 'Accepting a new variation restores its own voicing edits');
      return checks;
    };
