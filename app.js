import {parseChord, chordMidi, detectMidiChord, tokenizeProgression, noteIndex, spell, transposeChordName, chordVoicings, transposeNote} from './chords.js';
import {STARTERS, starterInKey} from './presets.js';
export {parseChord, chordMidi, noteIndex, spell, transposeChordName, chordVoicings, transposeNote} from './chords.js';
export const NOTES=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
export const KEYS=['C','Db','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
const FLAT_KEYS=['F','Bb','Eb','Ab','Db'];
const FLATS=['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
const SHARPS=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const DEGREE_INTERVALS={I:'1P',i:'1P',bII:'2m',ii:'2M',bIII:'3m',iii:'3M',IV:'4P',iv:'4P',V:'5P',bVI:'6m',vi:'6M',bVII:'7m','vii°':'7M'};
const DEGREE_OFFSETS={'I':0,'i':0,'bII':1,'ii':2,'bIII':3,'iii':4,'IV':5,'iv':5,'V':7,'bVI':8,'vi':9,'bVII':10,'vii°':11};
const OPEN_MIDI=[40,45,50,55,59,64];

const RECIPES={
  lift:[
    {title:'Open the horizon',degrees:['IV','I','V','vi'],why:'Begins away from home, then leaves a clean V–vi turn before the chorus.'},
    {title:'Bright detour',degrees:['ii','IV','I','V'],why:'A rising, familiar path with a strong dominant handoff back to the chorus.'},
    {title:'Borrowed sunlight',degrees:['bVII','IV','I','V'],why:'The borrowed bVII adds scale without losing the major-key center.'}
  ],
  darken:[
    {title:'Turn inward',degrees:['vi','iii','IV','iv'],why:'Moves through the relative minor, then uses borrowed iv for a bittersweet edge.'},
    {title:'Low-lit room',degrees:['ii','vi','iv','V'],why:'Minor colors dominate before the V creates a deliberate return.'},
    {title:'Shadow step',degrees:['bVI','bVII','vi','V'],why:'Two borrowed chords widen the palette before tightening toward the chorus.'}
  ],
  tension:[
    {title:'Slow pull',degrees:['ii','IV','iv','V'],why:'Each change adds pressure; borrowed iv makes the final V feel inevitable.'},
    {title:'Climb back home',degrees:['vi','bVII','IV','V'],why:'An ascending borrowed move grows into a direct dominant setup.'},
    {title:'Unstable ground',degrees:['bII','iv','ii','V'],why:'A bold chromatic opening gradually resolves into a familiar ii–V launch.'}
  ]
};
const SECTION_RECIPES={
  verse:{
    lift:[['I','V','vi','IV'],['I','iii','IV','V'],['I','bVII','IV','I']],
    darken:[['vi','IV','I','V'],['vi','iii','ii','V'],['i','bVII','bVI','V']],
    tension:[['I','ii','IV','V'],['vi','ii','IV','V'],['I','bVII','iv','V']]
  },
  chorus:{
    lift:[['IV','I','V','vi'],['I','V','IV','IV'],['bVII','IV','I','V']],
    darken:[['vi','IV','I','V'],['IV','iv','I','V'],['bVI','bVII','I','I']],
    tension:[['IV','V','vi','V'],['ii','IV','V','V'],['bVII','iv','V','V']]
  }
};
const DIRECTION_COPY={
  bridge:{heading:'What should the bridge do?',options:[['lift','Lift','Open up and build energy'],['darken','Darken','Turn inward for contrast'],['tension','Build tension','Pull hard toward the chorus']]},
  verse:{heading:'What kind of verse does the song need?',options:[['lift','Ground the story','Stable chords with room for lyrics'],['darken','Set a mood','A more reflective harmonic bed'],['tension','Keep it moving','Forward motion into the next section']]},
  chorus:{heading:'How should the chorus arrive?',options:[['lift','Make it lift','Open, memorable chords for the hook'],['darken','Deepen the hook','Emotional weight without losing focus'],['tension','Make it hit','Strong arrival and a driving turnaround']]}
};

export function degreeChord(key,degree,palette='triads'){
  const root=(noteIndex(key)+DEGREE_OFFSETS[degree])%12;
  const diminished=degree==='vii°',minor=['i','ii','iii','vi','iv'].includes(degree);
  const dominant=['V','bII','bVII'].includes(degree);
  let suffix=diminished?'dim':minor?'m':'';
  if(palette!=='triads'){
    suffix=diminished?'m7b5':minor?(palette==='extended'?'m11':palette==='ninths'?'m9':'m7'):dominant?(palette==='extended'?'13':palette==='ninths'?'9':'7'):(palette==='extended'?'maj13':palette==='ninths'?'maj9':'maj7');
  }
  return {...parseChord(transposeNote(key,DEGREE_INTERVALS[degree])+suffix),degree};
}
export function parseChords(value){return tokenizeProgression(value)}
export function contextSequence(context,accepted){return ['verse','chorus','bridge'].filter(name=>accepted[name]).flatMap(name=>parseChords(context[name]||''))}
export function setOccurrenceVoicing(arrangement,chordIndex,voicingIndex){return arrangement.map((chord,index)=>index===chordIndex?{...chord,voicingIndex}:{...chord})}
export function suggestions(key,intent,contrast=1,target='bridge',palette='triads'){
  const order=contrast===0?[0,1,2]:contrast===2?[2,1,0]:[1,0,2];
  const base=RECIPES[intent];
  const labels={verse:['Ground the story','Gentle motion','Unexpected opening'],chorus:['Raise the roof','Memorable center','Big color'],bridge:base.map(x=>x.title)}[target];
  const reasons={verse:['A stable opening leaves room for melody and lyric.','Enough movement to carry repeated lines without crowding them.','A stronger color gives the verse an identity of its own.'],chorus:['A broad, singable cycle creates immediate lift.','Clear repetition makes the hook feel inevitable.','Borrowed harmony separates the chorus from the verse.'],bridge:base.map(x=>x.why)}[target];
  const degrees=target==='bridge'?base.map(x=>x.degrees):SECTION_RECIPES[target][intent];
  return order.map(i=>({title:labels[i],why:reasons[i],degrees:degrees[i],chords:degrees[i].map(d=>degreeChord(key,d,palette))}));
}
function diagramSVG(chord,v=chordVoicings(chord)[0]){
  const start=Math.max(1,v.base),x=25,y=28,dx=23,dy=27;let svg=`<svg viewBox="0 0 155 155" role="img" aria-label="${chord.name} ${v.label} chord diagram">`;
  for(let i=0;i<6;i++)svg+=`<line x1="${x+i*dx}" y1="${y}" x2="${x+i*dx}" y2="${y+4*dy}" stroke="#ddd"/>`;
  for(let i=0;i<5;i++)svg+=`<line x1="${x}" y1="${y+i*dy}" x2="${x+5*dx}" y2="${y+i*dy}" stroke="#ddd" stroke-width="${i===0&&start===1?4:1}"/>`;
  if(start>1)svg+=`<text x="3" y="43" fill="#aaa" font-size="9">${start}fr</text>`;
  for(const fret of v.barres||[]){
    const strings=v.frets.flatMap((f,i)=>f===fret?[i]:[]),rel=fret-start;
    if(strings.length>1&&rel>=0&&rel<4)svg+=`<line x1="${x+strings[0]*dx}" y1="${y+(rel+.5)*dy}" x2="${x+strings.at(-1)*dx}" y2="${y+(rel+.5)*dy}" stroke="#c9f34a" stroke-width="14" stroke-linecap="round"/>`;
  }
  v.frets.forEach((f,i)=>{if(f===null)svg+=`<text x="${x+i*dx}" y="17" fill="#aaa" text-anchor="middle">×</text>`;else if(f===0)svg+=`<circle cx="${x+i*dx}" cy="13" r="4" fill="none" stroke="#c9f34a"/>`;else{const rel=f-start;if(rel>=0&&rel<4)svg+=`<circle cx="${x+i*dx}" cy="${y+(rel+.5)*dy}" r="7" fill="#c9f34a"/>${v.fingers?.[i]?`<text x="${x+i*dx}" y="${y+(rel+.5)*dy+3}" text-anchor="middle" font-size="9" font-weight="bold" fill="#171713">${v.fingers[i]}</text>`:''}`;}});return svg+'</svg>';
}

let state={key:'C',palette:'auto',starterId:null,intent:'lift',contrast:1,target:'bridge',targetUsed:false,accepted:{verse:true,chorus:true,bridge:false},acceptedIdea:{verse:null,chorus:null,bridge:null},arrangements:{verse:null,chorus:null,bridge:null},context:{verse:'Am F C G',chorus:'F C G Am',bridge:'Dm Am F G'},ideas:[],audio:null,master:null,playing:false,timers:[],selected:null,midi:null,midiInput:null,midiOutput:null,held:new Set(),captureTimer:null,activeField:'verseInput'};
const $=id=>document.getElementById(id);
function escapeHTML(value){return String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]))}
function showMessage(message){$('inputErrors').textContent=message}
function validateInputs(){
  const errors=[];
  for(const section of ['verse','chorus','bridge']){
    const invalid=(!state.accepted[section]&&section===state.target)?[]:parseChords(state.context[section]).filter(name=>!parseChord(name));
    const input=$(`${section}Input`),message=invalid.length?`${section}: unrecognized chord ${invalid.join(', ')}`:'';
    input.setCustomValidity(message);input.setAttribute('aria-invalid',String(!!message));if(message)errors.push(message);
  }
  showMessage(errors.join('. '));return errors.length===0;
}
function currentPalette(){
  if(state.palette!=='auto')return state.palette;
  const degrees=['verse','chorus','bridge'].filter(section=>section!==state.target||state.targetUsed).flatMap(section=>parseChords(state.context[section])).flatMap(name=>parseChord(name)?.intervals||[]);
  const largest=Math.max(0,...degrees);
  return largest>=17?'extended':largest>=14?'ninths':largest>=10?'sevenths':'triads';
}
function updateStarterStatus(){const starter=STARTERS.find(item=>item.id===state.starterId);if(starter)$('seedStatus').textContent=`Started from ${starter.genre}: ${starter.name}. Current key: ${state.key}. Edit the verse or chorus to make it yours.`}
function loadStarter(){
  const starter=starterInKey($('seedSelect').value,state.key,noteIndex);if(!starter)return;
  stop();state.starterId=starter.id;state.context={verse:starter.verse,chorus:starter.chorus,bridge:''};state.arrangements={verse:null,chorus:null,bridge:null};state.acceptedIdea={verse:null,chorus:null,bridge:null};state.accepted={verse:true,chorus:true,bridge:false};state.target='bridge';state.targetUsed=false;state.palette='auto';$('targetSelect').value='bridge';$('paletteSelect').value='auto';
  renderContextInputs();renderDirections();generate();updateStarterStatus();
}

function renderMap(){
  const node=(name,repeat=false)=>{
    const waiting=state.target===name&&!repeat&&!state.targetUsed;
    const chords=parseChords(state.context[name]);
    const contents=waiting?'Finding a new direction…':chords.length?chords.map((symbol,index)=>`<button type="button" class="context-chord" data-section="${name}" data-occurrence="${index}" title="Hear and inspect ${escapeHTML(symbol)}">${escapeHTML(symbol)}</button>`).join('<span> · </span>'):'Add chords';
    return `<div class="song-node ${waiting?'target':''}"><small>${name.toUpperCase()}</small><strong>${contents}</strong></div>`;
  };
  $('songMap').innerHTML=`${node('verse')}<i class="song-arrow">→</i>${node('chorus')}<i class="song-arrow">→</i>${node('bridge')}<i class="song-arrow">→</i>${node('chorus',true)}`;
  document.querySelectorAll('.context-chord').forEach(button=>button.onclick=()=>openContextChord(button.dataset.section,+button.dataset.occurrence));
}
function renderContextInputs(){['verse','chorus','bridge'].forEach(name=>{const input=$(`${name}Input`),field=$(`${name}Field`),isTarget=name===state.target;input.disabled=isTarget;input.value=isTarget?(state.targetUsed?state.context[name]:''):state.context[name];input.placeholder=isTarget?'Generated below':'Enter chords';field.classList.toggle('target-field',isTarget);field.querySelector('small').textContent=isTarget?(state.targetUsed?'chosen progression':'section to write'):'existing progression'});state.activeField=state.target==='verse'?'chorusInput':'verseInput'}
function transposeSong(fromKey,toKey){
  const shift=(noteIndex(toKey)-noteIndex(fromKey)+12)%12;
  ['verse','chorus','bridge'].forEach(section=>{
    state.context[section]=parseChords(state.context[section]).map(name=>transposeChordName(name,shift,toKey,fromKey)).join(' ');
    if(state.arrangements[section])state.arrangements[section]=state.arrangements[section].map(item=>{
      const old=chordVoicings(item)[item.voicingIndex||0],newItem={...item,...parseChord(transposeChordName(item.name,shift,toKey,fromKey))},choices=chordVoicings(newItem);
      let matching=choices.findIndex(voicing=>voicing.label===old?.label);
      if(matching<0)matching=choices.findIndex(voicing=>voicing.position===old?.position);
      return {...newItem,voicingIndex:matching>=0?matching:0};
    });
    state.acceptedIdea[section]=null;
  });
}
function renderIdeas(){
  $('ideas').innerHTML=state.ideas.map((idea,i)=>`<article class="idea-card"><div class="idea-top"><div class="idea-number"><span>OPTION 0${i+1}</span><span>${i===0?'RECOMMENDED':i===1?'CLOSE TO HOME':'BOLD MOVE'}</span></div><h3>${idea.title}</h3><p>${idea.why}</p></div><div class="chord-row">${idea.chords.map((c,j)=>`<button class="chord-chip" data-idea="${i}" data-chord="${j}" title="Show guitar voicings"><span class="voicing-cue">GUITAR ↘</span><strong>${c.name}</strong><small>${c.degree}</small></button>`).join('')}</div><div class="idea-actions"><button class="play-idea" data-play="${i}">▶ PLAY SECTION</button><button data-use="${i}">+ USE IDEA</button><button data-refresh="${i}">↻ VARY</button></div></article>`).join('');
  document.querySelectorAll('[data-play]').forEach(b=>b.onclick=()=>playIdea(+b.dataset.play,b));
  document.querySelectorAll('[data-refresh]').forEach(b=>b.onclick=()=>varyIdea(+b.dataset.refresh));
  document.querySelectorAll('[data-use]').forEach(b=>b.onclick=()=>useIdea(+b.dataset.use,b));
  document.querySelectorAll('.chord-chip').forEach(b=>b.onclick=()=>openChord(+b.dataset.idea,+b.dataset.chord,b));
}
function useIdea(i,button){const chords=state.ideas[i].chords.map(c=>({...c,voicingIndex:c.voicingIndex||0}));state.context[state.target]=chords.map(c=>c.name).join(' ');state.arrangements[state.target]=chords;state.acceptedIdea[state.target]=state.ideas[i].chords;state.accepted[state.target]=true;state.targetUsed=true;renderContextInputs();renderMap();button.textContent='✓ ADDED';button.disabled=true}
function generate(){validateInputs();state.ideas=suggestions(state.key,state.intent,state.contrast,state.target,currentPalette());$('resultsEyebrow').textContent=`03 / ${state.target.toUpperCase()} IDEAS`;renderMap();renderIdeas();document.querySelector('.chord-chip')?.click()}
function renderDirections(){const copy=DIRECTION_COPY[state.target];$('directionHeading').textContent=copy.heading;document.querySelectorAll('.intent').forEach((button,i)=>{const [intent,title,detail]=copy.options[i];button.dataset.intent=intent;button.querySelector('strong').textContent=title;button.querySelector('small').textContent=detail;button.classList.toggle('active',intent===state.intent)})}
function varyIdea(i){const idea=state.ideas[i];idea.chords=idea.chords.map((c,j)=>j===1?degreeChord(state.key,c.degree==='IV'?'ii':'IV',currentPalette()):c);idea.title=`${idea.title} — variation`;renderIdeas()}
function renderWorkbench(chord,heading,onVoicing,onReplace){
  const voicings=chordVoicings(chord),drawer=$('voicingDrawer');drawer.className='voicing-drawer open';
  const alternatives=['ii','IV','vi','iv','V'].map(degree=>degreeChord(state.key,degree,currentPalette()));
  drawer.innerHTML=`<div class="voicing-head"><p class="eyebrow">04 / GUITAR WORKBENCH</p><h3>${escapeHTML(chord.name)}</h3><small>${escapeHTML(heading)}</small><p>${escapeHTML(chord.notes.join(' · '))}${chord.bassName?` / bass ${escapeHTML(chord.bassName)}`:''}</p><p>Edits apply only to this chord occurrence.</p><p class="voicing-legend">Standard guitar fingerings<br>1 index · 2 middle · 3 ring · 4 little finger</p></div>
  <div class="voicing-options">${voicings.length?voicings.map((voicing,index)=>`<button type="button" class="voicing-option ${index===(chord.voicingIndex||0)?'active':''}" data-voicing="${index}"><span>${voicing.position}</span><div class="diagram">${diagramSVG(chord,voicing)}</div><strong>▶ ${voicing.label}</strong><small>${voicing.omitted?.length?'Shell: omits '+voicing.omitted.join(', '):'All chord tones'}${voicing.bassNote?' · bass '+voicing.bassNote:''}</small></button>`).join(''):'<p class="voicing-empty">No standard library fingering available for this chord. Full chord playback is still available.</p>'}</div>
  <div class="substitution-panel"><label class="eyebrow" for="chordSymbolInput">CHORD SYMBOL</label><form id="chordEditForm" class="chord-edit"><input id="chordSymbolInput" aria-label="Chord symbol" value="${escapeHTML(chord.name)}" spellcheck="false" autocomplete="off"><button type="submit">APPLY CHORD</button></form><p id="chordEditError" role="status"></p><button type="button" id="hearFullChord">▶ HEAR FULL CHORD</button><p class="eyebrow">OR CHANGE THE HARMONY</p><div class="swap-options">${alternatives.map(item=>`<button type="button" data-degree="${item.degree}">${item.name}</button>`).join('')}</div></div>`;
  drawer.querySelectorAll('[data-voicing]').forEach(button=>button.onclick=()=>{const index=+button.dataset.voicing;drawer.querySelectorAll('.voicing-option').forEach(item=>item.classList.remove('active'));button.classList.add('active');onVoicing(index);soundVoicing(voicings[index])});
  drawer.querySelectorAll('[data-degree]').forEach(button=>button.onclick=()=>onReplace(degreeChord(state.key,button.dataset.degree,currentPalette())));
  $('hearFullChord').onclick=()=>soundNamed(chord.name,0);
  $('chordEditForm').onsubmit=event=>{event.preventDefault();const parsed=parseChord($('chordSymbolInput').value);if(!parsed){$('chordEditError').textContent='Unrecognized chord. Try Cmaj7, Dm9, G7b9, Caug or C/E.';return}onReplace({...parsed,degree:chord.degree||'CUSTOM'})};
}
function openChord(i,j,button){
  document.querySelectorAll('.chord-chip').forEach(item=>item.classList.remove('selected'));button.classList.add('selected');state.selected={i,j};const idea=state.ideas[i],chord=idea.chords[j];
  renderWorkbench(chord,`${state.target.toUpperCase()} · OPTION ${i+1} · CHORD ${j+1} OF ${idea.chords.length}`,index=>{
    chord.voicingIndex=index;button.querySelector('.voicing-cue').textContent=chordVoicings(chord)[index].position;
    if(state.acceptedIdea[state.target]===idea.chords&&state.arrangements[state.target])state.arrangements[state.target]=setOccurrenceVoicing(state.arrangements[state.target],j,index);
  },replacement=>{
    const accepted=state.acceptedIdea[state.target]===idea.chords;
    idea.chords[j]={...replacement,voicingIndex:0};
    if(accepted){state.arrangements[state.target][j]={...idea.chords[j]};state.context[state.target]=state.arrangements[state.target].map(item=>item.name).join(' ');renderContextInputs();renderMap()}
    renderIdeas();document.querySelector(`[data-idea="${i}"][data-chord="${j}"]`)?.click();
  });
}
function openContextChord(section,index){
  const names=parseChords(state.context[section]),chord=state.arrangements[section]?.[index]||parseChord(names[index]);
  if(!chord){showMessage(`Unrecognized chord: ${names[index]}`);return}
  const arrangement=()=>{if(!state.arrangements[section])state.arrangements[section]=names.map(parseChord);return state.arrangements[section]};
  renderWorkbench(chord,`${section.toUpperCase()} · CHORD ${index+1} OF ${names.length}`,voicingIndex=>{
    if(names.some(name=>!parseChord(name))){validateInputs();return}
    arrangement()[index]={...chord,voicingIndex};state.acceptedIdea[section]=null;
  },replacement=>{
    if(names.some(name=>!parseChord(name))){validateInputs();return}
    arrangement()[index]={...replacement,voicingIndex:0};state.acceptedIdea[section]=null;state.context[section]=arrangement().map(item=>item.name).join(' ');renderContextInputs();renderMap();validateInputs();openContextChord(section,index);
  });
}
function ensureAudio(){if(!state.audio){state.audio=new AudioContext();state.master=state.audio.createGain();state.master.gain.value=.9;state.master.connect(state.audio.destination)}state.audio.resume()}
function pluck(freq,time,duration=.75){const ctx=state.audio,osc=ctx.createOscillator(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();osc.type='triangle';osc.frequency.value=freq;filter.type='lowpass';filter.frequency.value=1800;gain.gain.setValueAtTime(.0001,time);gain.gain.exponentialRampToValueAtTime(.18,time+.012);gain.gain.exponentialRampToValueAtTime(.0001,time+duration);osc.connect(filter).connect(gain).connect(state.master);osc.start(time);osc.stop(time+duration+.05)}
function soundVoicing(voicing){if(state.midiOutput){sendMidiNotes(voicing.frets.flatMap((f,string)=>f===null?[]:[OPEN_MIDI[string]+f]));return}ensureAudio();voicing.frets.forEach((f,string)=>{if(f!==null)pluck(440*Math.pow(2,(OPEN_MIDI[string]+f-69)/12),state.audio.currentTime+.02+string*.035,1)})}
function soundNamed(item,delay=0){
  if(typeof item==='object'&&item.voicingIndex!==undefined){const choices=chordVoicings(item),voicing=choices[item.voicingIndex]||choices[0];if(voicing){soundVoicing(voicing);return}}
  const notes=chordMidi(typeof item==='string'?item:item.name);if(!notes.length)return;
  if(state.midiOutput){sendMidiNotes(notes,delay);return}
  ensureAudio();notes.forEach((note,index)=>pluck(440*Math.pow(2,(note-69)/12),state.audio.currentTime+delay+index*.035));
}
function sendMidiNotes(notes,delay=0){const channel=+$('midiChannel').value,at=performance.now()+delay*1000;notes.forEach(note=>state.midiOutput.send([0x90+channel,note,92],at));notes.forEach(note=>state.midiOutput.send([0x80+channel,note,0],at+620))}
function stop(){state.timers.forEach(clearTimeout);state.timers=[];state.playing=false;document.querySelectorAll('.playing').forEach(x=>x.classList.remove('playing'));$('contextPlay').innerHTML='<span>▶</span> HEAR CONTEXT'}
function playSequence(names,button){stop();const invalid=names.filter(item=>!parseChord(typeof item==='string'?item:item.name));if(invalid.length){showMessage('Unrecognized chord: '+invalid.map(item=>typeof item==='string'?item:item.name).join(', '));return false}if(!names.length)return false;showMessage('');ensureAudio();state.playing=true;button.classList.add('playing');names.forEach((name,i)=>{state.timers.push(setTimeout(()=>soundNamed(name,0),i*720))});state.timers.push(setTimeout(stop,names.length*720+500));return true}
function sectionPlayback(name){return state.arrangements[name]||parseChords(state.context[name])}
function playIdea(i,button){playSequence(state.ideas[i].chords,button)}

function midiName(notes){return detectMidiChord(notes,state.key)}
function handleMidi({data}){const status=data[0]&0xf0,note=data[1],velocity=data[2];if(status===0x90&&velocity>0)state.held.add(note);else if(status===0x80||(status===0x90&&velocity===0))state.held.delete(note);if(state.held.size>=2){clearTimeout(state.captureTimer);const snapshot=[...state.held];state.captureTimer=setTimeout(()=>{const chord=midiName(snapshot);if(chord){const field=$(state.activeField),name=state.activeField.replace('Input',''),current=parseChords(field.value);if(current.at(-1)!==chord){field.value=[...current,chord].join(' ');state.context[name]=field.value}renderMap();$('midiStatus').textContent=`Captured ${chord}`}},160)}}
function refreshMidi(){
  const inputs=[...state.midi.inputs.values()],outputs=[...state.midi.outputs.values()];$('midiInput').innerHTML='<option value="">No input</option>'+inputs.map(x=>`<option value="${x.id}">${x.name}</option>`).join('');$('midiOutput').innerHTML='<option value="">Built-in sound</option>'+outputs.map(x=>`<option value="${x.id}">${x.name}</option>`).join('');['midiInput','midiOutput','midiChannel'].forEach(id=>$(id).disabled=false);$('midiStatus').textContent=`${inputs.length} input · ${outputs.length} output`;$('midiLight').classList.add('on');
}
async function enableMidi(){if(!navigator.requestMIDIAccess){$('midiStatus').textContent='Use Chrome or Edge for MIDI';return}try{state.midi=await navigator.requestMIDIAccess();refreshMidi();state.midi.onstatechange=refreshMidi;$('enableMidi').textContent='MIDI ENABLED'}catch{$('midiStatus').textContent='MIDI permission was not granted'}}
function selectMidiInput(id){if(state.midiInput)state.midiInput.onmidimessage=null;state.midiInput=state.midi?.inputs.get(id)||null;if(state.midiInput)state.midiInput.onmidimessage=handleMidi}
function init(){
  const groups=[...new Set(STARTERS.map(item=>item.genre))];
  $('seedSelect').innerHTML='<option value="">Choose a starter progression…</option>'+groups.map(genre=>`<optgroup label="${genre}">${STARTERS.filter(item=>item.genre===genre).map(item=>`<option value="${item.id}">${item.name}</option>`).join('')}</optgroup>`).join('');
  $('seedSelect').onchange=()=>{$('loadSeed').disabled=!$('seedSelect').value};$('loadSeed').onclick=loadStarter;
  $('paletteSelect').onchange=event=>{state.palette=event.target.value;generate()};

  $('keySelect').innerHTML=KEYS.map(k=>`<option>${k}</option>`).join('');$('keySelect').value=state.key;
  $('keySelect').onchange=e=>{const previous=state.key;state.key=e.target.value;transposeSong(previous,state.key);renderContextInputs();updateStarterStatus();generate()};['verse','chorus','bridge'].forEach(name=>{$(`${name}Input`).oninput=e=>{state.context[name]=e.target.value;state.arrangements[name]=null;state.acceptedIdea[name]=null;validateInputs();renderMap()};$(`${name}Input`).onfocus=()=>state.activeField=`${name}Input`});$('targetSelect').onchange=e=>{state.target=e.target.value;state.targetUsed=false;state.intent='lift';renderContextInputs();renderDirections();generate()};
  document.querySelectorAll('.intent').forEach(b=>b.onclick=()=>{document.querySelectorAll('.intent').forEach(x=>x.classList.remove('active'));b.classList.add('active');state.intent=b.dataset.intent});renderDirections();
  $('contrast').oninput=e=>{state.contrast=+e.target.value;$('contrastOutput').textContent=['FAMILIAR','BALANCED','SURPRISING'][state.contrast]};
  $('enableMidi').onclick=enableMidi;$('midiInput').onchange=e=>selectMidiInput(e.target.value);$('midiOutput').onchange=e=>{state.midiOutput=state.midi?.outputs.get(e.target.value)||null;$('midiStatus').textContent=state.midiOutput?`Output: ${state.midiOutput.name}`:'Using built-in sound'};
  $('generate').onclick=generate;$('contextPlay').onclick=e=>{if(state.playing){stop();return}const names=['verse','chorus','bridge'].filter(name=>state.accepted[name]).flatMap(sectionPlayback);if(!playSequence(names,e.currentTarget))return;e.currentTarget.innerHTML=`<span>■</span> PLAYING ${Object.entries(state.accepted).filter(([,included])=>included).map(([name])=>name.toUpperCase()).join(' + ')}`};renderContextInputs();generate();
}
if(typeof document!=='undefined')init();
