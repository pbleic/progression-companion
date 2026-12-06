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
      const samples = new Float32Array(analyser.fftSize);
      let nonSilent = false;
      for (let attempt=0; attempt<60; attempt++) {
        await pause(50); analyser.getFloatTimeDomainData(samples);
        if (audio.state === 'running' && samples.some(value => Math.abs(value) > 0.0001)) { nonSilent = true; break; }
      }
      check(nonSilent, 'Built-in playback generates a non-silent audio signal');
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

// Data-URL inspection preserves normal absolute resolution of app module imports.
exports.appSourceForInspection = function (source, pageURL) {
  return source.replace(/(from\s+)(['"])(\.\/[^'"]+)\2/g, (_match, prefix, _quote, file) => prefix + JSON.stringify(new URL(file, pageURL).href)) + '\nexport {state};';
};

exports.runExtendedChecks = async function (url) {
  const {state,parseChord} = await import(url);
  const checks=[];
  const check=(value,description)=>{if(!value)throw Error(description);checks.push(description)};
  const $=id=>document.getElementById(id);
  const change=(id,value)=>{$(id).value=value;$(id).dispatchEvent(new Event('change',{bubbles:true}))};
  const input=(id,value)=>{$(id).value=value;$(id).dispatchEvent(new Event('input',{bubbles:true}))};
  const click=selector=>document.querySelector(selector).click();
  const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  check($('seedSelect').querySelectorAll('optgroup').length===13,'Starter library exposes 13 style groups');
  change('keySelect','F');change('seedSelect','jazz-turnaround');click('#loadSeed');
  check($('verseInput').value==='Gm7 C7 Fmaj7 Dm7','Jazz starter loads seventh chords in the selected key');
  check(state.ideas.every(idea=>idea.chords.every(chord=>chord.intervals.length>=4)),'Generated ideas follow the starter chord color');
  change('seedSelect','blues-twelve');click('#loadSeed');
  check(state.context.verse.split(' ').length===12,'A full 12-bar starter is retained');
  change('keySelect','C');
  input('verseInput','Cmaj7 Dm9 G7b9 C/E');
  check($('verseInput').getAttribute('aria-invalid')==='false','Extended chord input validates');
  click('.context-chord[data-section="verse"][data-occurrence="0"]');
  input('chordSymbolInput','C13');$('chordEditForm').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
  check(state.context.verse==='C13 Dm9 G7b9 C/E','Editing a source chord preserves the other occurrences');
  const messages=[];
  state.midiOutput={send:(data)=>messages.push(data)};
  const noteOns=()=>messages.filter(data=>(data[0]&0xf0)===0x90).map(data=>data[1]);
  const pitchSet=()=>[...new Set(noteOns().map(note=>note%12))].sort((a,b)=>a-b).join(',');
  change('midiChannel','0');click('#hearFullChord');
  check(pitchSet()==='0,2,4,7,9,10','A full thirteenth reaches MIDI with all defining tones');
  for(const [name,pitches] of [['Caug','0,4,8'],['Bdim7','2,5,8,11'],['Csus4','0,5,7'],['G7b9','2,5,7,8,11']]){
    input('chordSymbolInput',name);$('chordEditForm').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));messages.length=0;click('#hearFullChord');
    check(pitchSet()===pitches,name+' plays the correct chord tones');
  }
  input('chordSymbolInput','Cmaj7/E');$('chordEditForm').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));messages.length=0;click('#hearFullChord');
  check(Math.min(...noteOns())%12===4,'Slash-chord full playback preserves the bass note');
  input('chordSymbolInput','C7');$('chordEditForm').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
  const firstDiagram=document.querySelector('.voicing-option svg');
  check([...firstDiagram.querySelectorAll('text')].map(t=>t.textContent).join(',')==='×,3,2,4,1','C7 diagram shows its standard finger numbers');
  messages.length=0;click('[data-voicing="0"]');
  check(noteOns().join(',')==='48,52,58,60,64','Standard C7 fingering sends the displayed guitar notes');
  input('chordSymbolInput','F7');$('chordEditForm').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
  check(document.querySelector('.voicing-option svg line[stroke-linecap="round"]')!==null,'Published barre markings render');
  input('chordSymbolInput','Cmaj11');$('chordEditForm').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
  check(document.querySelector('.voicing-empty')?.textContent.includes('No standard library fingering'),'Unlisted fingerings show a clear explanation');
  messages.length=0;click('#hearFullChord');
  check(pitchSet()==='0,2,4,5,7,11','Unlisted fingerings retain complete chord playback');
  const prior=state.context.verse;
  input('chordSymbolInput','Cunknown');$('chordEditForm').dispatchEvent(new Event('submit',{bubbles:true,cancelable:true}));
  check(state.context.verse===prior&&$('chordEditError').textContent.includes('Unrecognized'),'Invalid replacement is visible and leaves the song unchanged');
  input('verseInput','Cunknown');click('#contextPlay');
  check(!state.playing&&$('inputErrors').textContent.includes('Unrecognized'),'Unsupported chord playback reports an error instead of playing a triad');
  input('verseInput','Cmaj7/E Dm9 G7b9');change('keySelect','D');
  check($('verseInput').value==='Dmaj7/F# Em9 A7b9','Transposition preserves extensions and slash bass');
  const fakeInput={id:'extended-in',name:'Extended input',onmidimessage:null};
  Object.defineProperty(navigator,'requestMIDIAccess',{configurable:true,value:async()=>({inputs:new Map([[fakeInput.id,fakeInput]]),outputs:new Map()})});
  click('#enableMidi');await pause(20);change('midiInput',fakeInput.id);
  input('verseInput','');$('verseInput').focus();
  for(const note of [60,64,67,70])fakeInput.onmidimessage({data:[0x90,note,100]});
  await pause(220);
  check(state.context.verse==='C7','MIDI seventh capture retains the seventh');
  for(const note of [60,64,67,70])fakeInput.onmidimessage({data:[0x80,note,0]});
  input('verseInput','');
  for(const note of [60,64,67,70,74])fakeInput.onmidimessage({data:[0x90,note,100]});
  await pause(220);
  check(state.context.verse==='C9','MIDI ninth capture retains the ninth');
  check(parseChord(state.context.verse).intervals.includes(14),'Captured ninth is represented as an extension');
  return checks;
};
