export const NOTES=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
export const KEYS=['C','Db','D','Eb','E','F','F#','G','Ab','A','Bb','B'];
const FLAT_KEYS=['F','Bb','Eb','Ab','Db'];
const FLATS=['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
const SHARPS=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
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

export function noteIndex(note){const normalized=note.replace('♭','b').replace('♯','#');let i=NOTES.indexOf(normalized);if(i>=0)return i;return FLATS.indexOf(normalized)}
export function spell(index,key){return (FLAT_KEYS.includes(key)?FLATS:SHARPS)[(index+120)%12]}
export function degreeChord(key,degree){
  const root=(noteIndex(key)+DEGREE_OFFSETS[degree])%12;
  const diminished=degree==='vii°',minor=['i','ii','iii','vi','iv'].includes(degree);
  return {degree,root,quality:diminished?'dim':minor?'minor':'major',name:spell(root,key)+(diminished?'dim':minor?'m':'')};
}
export function parseChords(value){return value.trim().split(/[\s,|–-]+/).filter(Boolean).slice(0,8)}
export function contextSequence(context,accepted){return ['verse','chorus','bridge'].filter(name=>accepted[name]).flatMap(name=>parseChords(context[name]||''))}
export function transposeChordName(name,semitones,key){const match=name.match(/^([A-G](?:#|b|♯|♭)?)(.*)$/);if(!match)return name;const root=noteIndex(match[1]);return root<0?name:spell(root+semitones,key)+match[2]}
export function setOccurrenceVoicing(arrangement,chordIndex,voicingIndex){return arrangement.map((chord,index)=>index===chordIndex?{...chord,voicingIndex}:{...chord})}
export function suggestions(key,intent,contrast=1,target='bridge'){
  const order=contrast===0?[0,1,2]:contrast===2?[2,1,0]:[1,0,2];
  const base=RECIPES[intent];
  const labels={verse:['Ground the story','Gentle motion','Unexpected opening'],chorus:['Raise the roof','Memorable center','Big color'],bridge:base.map(x=>x.title)}[target];
  const reasons={verse:['A stable opening leaves room for melody and lyric.','Enough movement to carry repeated lines without crowding them.','A stronger color gives the verse an identity of its own.'],chorus:['A broad, singable cycle creates immediate lift.','Clear repetition makes the hook feel inevitable.','Borrowed harmony separates the chorus from the verse.'],bridge:base.map(x=>x.why)}[target];
  const degrees=target==='bridge'?base.map(x=>x.degrees):SECTION_RECIPES[target][intent];
  return order.map(i=>({title:labels[i],why:reasons[i],degrees:degrees[i],chords:degrees[i].map(d=>degreeChord(key,d))}));
}
export function chordVoicings(chord){
  const open={C:[null,3,2,0,1,0],D:[null,null,0,2,3,2],Dm:[null,null,0,2,3,1],E:[0,2,2,1,0,0],Em:[0,2,2,0,0,0],F:[1,3,3,2,1,1],G:[3,2,0,0,0,3],A:[null,0,2,2,2,0],Am:[null,0,2,2,1,0]};
  const roots=[{label:'E-shape',open:4,shape:{major:[0,2,2,1,0,0],minor:[0,2,2,0,0,0],dim:[0,1,2,0,null,0]}},{label:'A-shape',open:9,shape:{major:[null,0,2,2,2,0],minor:[null,0,2,2,1,0],dim:[null,0,1,2,1,null]}},{label:'D-shape',open:2,shape:{major:[null,null,0,2,3,2],minor:[null,null,0,2,3,1],dim:[null,null,0,1,3,1]}}];
  const movable=roots.map(def=>{const base=(chord.root-def.open+12)%12||12;return {label:def.label,base,frets:def.shape[chord.quality].map(f=>f===null?null:f+base)}}).sort((a,b)=>a.base-b.base);
  const result=open[chord.name]?[{label:'Open position',base:1,frets:open[chord.name]},...movable]:movable;
  return result.map((v,i)=>({...v,position:i===0&&v.label==='Open position'?'OPEN':v.base<5?'LOW NECK':v.base<9?'MID NECK':'UP THE NECK'}));
}
function diagramSVG(chord,v=chordVoicings(chord)[0]){
  const start=Math.max(1,v.base),x=25,y=28,dx=23,dy=27;let svg=`<svg viewBox="0 0 155 155" role="img" aria-label="${chord.name} ${v.label} chord diagram">`;
  for(let i=0;i<6;i++)svg+=`<line x1="${x+i*dx}" y1="${y}" x2="${x+i*dx}" y2="${y+4*dy}" stroke="#ddd"/>`;
  for(let i=0;i<5;i++)svg+=`<line x1="${x}" y1="${y+i*dy}" x2="${x+5*dx}" y2="${y+i*dy}" stroke="#ddd" stroke-width="${i===0&&start===1?4:1}"/>`;
  if(start>1)svg+=`<text x="3" y="43" fill="#aaa" font-size="9">${start}fr</text>`;
  v.frets.forEach((f,i)=>{if(f===null)svg+=`<text x="${x+i*dx}" y="17" fill="#aaa" text-anchor="middle">×</text>`;else if(f===0)svg+=`<circle cx="${x+i*dx}" cy="13" r="4" fill="none" stroke="#c9f34a"/>`;else{const rel=f-start;if(rel>=0&&rel<4)svg+=`<circle cx="${x+i*dx}" cy="${y+(rel+.5)*dy}" r="7" fill="#c9f34a"/>`;}});return svg+'</svg>';
}

let state={key:'C',intent:'lift',contrast:1,target:'bridge',targetUsed:false,accepted:{verse:true,chorus:true,bridge:false},acceptedIdea:{verse:null,chorus:null,bridge:null},arrangements:{verse:null,chorus:null,bridge:null},context:{verse:'Am F C G',chorus:'F C G Am',bridge:'Dm Am F G'},ideas:[],audio:null,master:null,playing:false,timers:[],selected:null,midi:null,midiInput:null,midiOutput:null,held:new Set(),captureTimer:null,activeField:'verseInput'};
const $=id=>document.getElementById(id);
function renderMap(){
  const values=Object.fromEntries(['verse','chorus','bridge'].map(name=>[name,parseChords(state.context[name]).join(' · ')||'Add chords']));
  const node=(name,repeat=false)=>`<div class="song-node ${state.target===name&&!repeat?'target':''}"><small>${name.toUpperCase()}</small><strong>${state.target===name&&!repeat&&!state.targetUsed?'Finding a new direction…':values[name]}</strong></div>`;
  $('songMap').innerHTML=`${node('verse')}<i class="song-arrow">→</i>${node('chorus')}<i class="song-arrow">→</i>${node('bridge')}<i class="song-arrow">→</i>${node('chorus',true)}`;
}
function renderContextInputs(){['verse','chorus','bridge'].forEach(name=>{const input=$(`${name}Input`),field=$(`${name}Field`),isTarget=name===state.target;input.disabled=isTarget;input.value=isTarget?(state.targetUsed?state.context[name]:''):state.context[name];input.placeholder=isTarget?'Generated below':'Enter chords';field.classList.toggle('target-field',isTarget);field.querySelector('small').textContent=isTarget?(state.targetUsed?'chosen progression':'section to write'):'existing progression'});state.activeField=state.target==='verse'?'chorusInput':'verseInput'}
function transposeSong(fromKey,toKey){
  const shift=(noteIndex(toKey)-noteIndex(fromKey)+12)%12;
  ['verse','chorus','bridge'].forEach(section=>{
    state.context[section]=parseChords(state.context[section]).map(name=>transposeChordName(name,shift,toKey)).join(' ');
    if(state.arrangements[section])state.arrangements[section]=state.arrangements[section].map(item=>{const oldVoicing=chordVoicings(item)[item.voicingIndex||0]?.label,newItem={...item,root:(item.root+shift)%12,name:transposeChordName(item.name,shift,toKey)};const choices=chordVoicings(newItem),matching=choices.findIndex(v=>v.label===oldVoicing);return {...newItem,voicingIndex:matching>=0?matching:0}});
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
function generate(){state.ideas=suggestions(state.key,state.intent,state.contrast,state.target);$('resultsEyebrow').textContent=`03 / ${state.target.toUpperCase()} IDEAS`;renderMap();renderIdeas();document.querySelector('.chord-chip')?.click()}
function renderDirections(){const copy=DIRECTION_COPY[state.target];$('directionHeading').textContent=copy.heading;document.querySelectorAll('.intent').forEach((button,i)=>{const [intent,title,detail]=copy.options[i];button.dataset.intent=intent;button.querySelector('strong').textContent=title;button.querySelector('small').textContent=detail;button.classList.toggle('active',intent===state.intent)})}
function varyIdea(i){const idea=state.ideas[i];idea.chords=idea.chords.map((c,j)=>j===1?degreeChord(state.key,c.degree==='IV'?'ii':'IV'):c);idea.title=`${idea.title} — variation`;renderIdeas()}
function openChord(i,j,button){
  document.querySelectorAll('.chord-chip').forEach(x=>x.classList.remove('selected'));button.classList.add('selected');state.selected={i,j};const chord=state.ideas[i].chords[j];
  const alternatives=['ii','IV','vi','iv','V'].filter(d=>d!==chord.degree).slice(0,4).map(d=>degreeChord(state.key,d));
  const voicings=chordVoicings(chord),drawer=$('voicingDrawer');drawer.className='voicing-drawer open';drawer.innerHTML=`<div class="voicing-head"><p class="eyebrow">04 / GUITAR WORKBENCH</p><h3>${chord.name}</h3><small>${state.target.toUpperCase()} · OPTION ${i+1} · CHORD ${j+1} OF ${state.ideas[i].chords.length}</small><p>Only this highlighted ${chord.name} occurrence will change. Tap a shape to select and hear it.</p></div><div class="voicing-options">${voicings.map((v,k)=>`<button class="voicing-option ${k===(chord.voicingIndex||0)?'active':''}" data-voicing="${k}"><span>${v.position}</span><div class="diagram">${diagramSVG(chord,v)}</div><strong>▶ ${v.label}</strong><small>${v.label==='Open position'?'Open strings':`Starts at fret ${v.base}`}</small></button>`).join('')}</div><div class="substitution-panel"><p class="eyebrow">CHANGE THE HARMONY</p><p>Or replace only this chord without losing the rest of the idea.</p><div class="swap-options">${alternatives.map(c=>`<button data-degree="${c.degree}">${c.name}</button>`).join('')}</div></div>`;
  drawer.querySelectorAll('[data-degree]').forEach(b=>b.onclick=()=>{state.ideas[i].chords[j]=degreeChord(state.key,b.dataset.degree);renderIdeas();document.querySelector(`[data-idea="${i}"][data-chord="${j}"]`)?.click()});
  drawer.querySelectorAll('[data-voicing]').forEach(b=>b.onclick=()=>{drawer.querySelectorAll('.voicing-option').forEach(x=>x.classList.remove('active'));b.classList.add('active');chord.voicingIndex=+b.dataset.voicing;button.querySelector('.voicing-cue').textContent=voicings[chord.voicingIndex].position;if(state.acceptedIdea[state.target]===state.ideas[i].chords&&state.arrangements[state.target])state.arrangements[state.target]=setOccurrenceVoicing(state.arrangements[state.target],j,chord.voicingIndex);soundVoicing(voicings[chord.voicingIndex])});
}
function ensureAudio(){if(!state.audio){state.audio=new AudioContext();state.master=state.audio.createGain();state.master.gain.value=.9;state.master.connect(state.audio.destination)}state.audio.resume()}
function pluck(freq,time,duration=.75){const ctx=state.audio,osc=ctx.createOscillator(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();osc.type='triangle';osc.frequency.value=freq;filter.type='lowpass';filter.frequency.value=1800;gain.gain.setValueAtTime(.0001,time);gain.gain.exponentialRampToValueAtTime(.18,time+.012);gain.gain.exponentialRampToValueAtTime(.0001,time+duration);osc.connect(filter).connect(gain).connect(state.master);osc.start(time);osc.stop(time+duration+.05)}
function soundVoicing(voicing){if(state.midiOutput){sendMidiNotes(voicing.frets.flatMap((f,string)=>f===null?[]:[OPEN_MIDI[string]+f]));return}ensureAudio();voicing.frets.forEach((f,string)=>{if(f!==null)pluck(440*Math.pow(2,(OPEN_MIDI[string]+f-69)/12),state.audio.currentTime+.02+string*.035,1)})}
function soundNamed(item,delay){if(typeof item==='object'&&item.voicingIndex!==undefined){soundVoicing(chordVoicings(item)[item.voicingIndex]||chordVoicings(item)[0]);return}const name=typeof item==='string'?item:item.name;let root=noteIndex(name.replace(/m|dim/g,''));if(root<0)return;const minor=name.includes('m')&&!name.includes('dim'),ints=name.includes('dim')?[0,3,6]:minor?[0,3,7]:[0,4,7];if(state.midiOutput){sendMidiChord(root,ints,delay);return}ints.forEach((n,k)=>pluck(220*Math.pow(2,(root+n-9)/12),state.audio.currentTime+delay+k*.035))}
function sendMidiChord(root,intervals,delay=0){sendMidiNotes(intervals.map(n=>60+root+n),delay)}
function sendMidiNotes(notes,delay=0){const channel=+$('midiChannel').value,at=performance.now()+delay*1000;notes.forEach(note=>state.midiOutput.send([0x90+channel,note,92],at));notes.forEach(note=>state.midiOutput.send([0x80+channel,note,0],at+620))}
function stop(){state.timers.forEach(clearTimeout);state.timers=[];state.playing=false;document.querySelectorAll('.playing').forEach(x=>x.classList.remove('playing'));$('contextPlay').innerHTML='<span>▶</span> HEAR CONTEXT'}
function playSequence(names,button){stop();ensureAudio();state.playing=true;button.classList.add('playing');names.forEach((name,i)=>{state.timers.push(setTimeout(()=>soundNamed(name,0),i*720))});state.timers.push(setTimeout(stop,names.length*720+500))}
function sectionPlayback(name){return state.arrangements[name]||parseChords(state.context[name])}
function playIdea(i,button){playSequence(state.ideas[i].chords,button)}

function midiName(notes){const pcs=[...new Set(notes.map(n=>n%12))];for(const root of pcs){const rel=pcs.map(n=>(n-root+12)%12);if([0,4,7].every(n=>rel.includes(n)))return spell(root,state.key);if([0,3,7].every(n=>rel.includes(n)))return spell(root,state.key)+'m';if([0,3,6].every(n=>rel.includes(n)))return spell(root,state.key)+'dim'}return null}
function handleMidi({data}){const status=data[0]&0xf0,note=data[1],velocity=data[2];if(status===0x90&&velocity>0)state.held.add(note);else if(status===0x80||(status===0x90&&velocity===0))state.held.delete(note);if(state.held.size>=3){clearTimeout(state.captureTimer);const snapshot=[...state.held];state.captureTimer=setTimeout(()=>{const chord=midiName(snapshot);if(chord){const field=$(state.activeField),name=state.activeField.replace('Input',''),current=parseChords(field.value);if(current.at(-1)!==chord){field.value=[...current,chord].join(' ');state.context[name]=field.value}renderMap();$('midiStatus').textContent=`Captured ${chord}`}},160)}}
function refreshMidi(){
  const inputs=[...state.midi.inputs.values()],outputs=[...state.midi.outputs.values()];$('midiInput').innerHTML='<option value="">No input</option>'+inputs.map(x=>`<option value="${x.id}">${x.name}</option>`).join('');$('midiOutput').innerHTML='<option value="">Built-in sound</option>'+outputs.map(x=>`<option value="${x.id}">${x.name}</option>`).join('');['midiInput','midiOutput','midiChannel'].forEach(id=>$(id).disabled=false);$('midiStatus').textContent=`${inputs.length} input · ${outputs.length} output`;$('midiLight').classList.add('on');
}
async function enableMidi(){if(!navigator.requestMIDIAccess){$('midiStatus').textContent='Use Chrome or Edge for MIDI';return}try{state.midi=await navigator.requestMIDIAccess();refreshMidi();state.midi.onstatechange=refreshMidi;$('enableMidi').textContent='MIDI ENABLED'}catch{$('midiStatus').textContent='MIDI permission was not granted'}}
function selectMidiInput(id){if(state.midiInput)state.midiInput.onmidimessage=null;state.midiInput=state.midi?.inputs.get(id)||null;if(state.midiInput)state.midiInput.onmidimessage=handleMidi}
function init(){
  $('keySelect').innerHTML=KEYS.map(k=>`<option>${k}</option>`).join('');$('keySelect').value=state.key;
  $('keySelect').onchange=e=>{const previous=state.key;state.key=e.target.value;transposeSong(previous,state.key);renderContextInputs();generate()};['verse','chorus','bridge'].forEach(name=>{$(`${name}Input`).oninput=e=>{state.context[name]=e.target.value;state.arrangements[name]=null;state.acceptedIdea[name]=null;renderMap()};$(`${name}Input`).onfocus=()=>state.activeField=`${name}Input`});$('targetSelect').onchange=e=>{state.target=e.target.value;state.targetUsed=false;state.intent='lift';renderContextInputs();renderDirections();generate()};
  document.querySelectorAll('.intent').forEach(b=>b.onclick=()=>{document.querySelectorAll('.intent').forEach(x=>x.classList.remove('active'));b.classList.add('active');state.intent=b.dataset.intent});renderDirections();
  $('contrast').oninput=e=>{state.contrast=+e.target.value;$('contrastOutput').textContent=['FAMILIAR','BALANCED','SURPRISING'][state.contrast]};
  $('enableMidi').onclick=enableMidi;$('midiInput').onchange=e=>selectMidiInput(e.target.value);$('midiOutput').onchange=e=>{state.midiOutput=state.midi?.outputs.get(e.target.value)||null;$('midiStatus').textContent=state.midiOutput?`Output: ${state.midiOutput.name}`:'Using built-in sound'};
  $('generate').onclick=generate;$('contextPlay').onclick=e=>{if(state.playing){stop();return}const names=['verse','chorus','bridge'].filter(name=>state.accepted[name]).flatMap(sectionPlayback);playSequence(names,e.currentTarget);e.currentTarget.innerHTML=`<span>■</span> PLAYING ${Object.entries(state.accepted).filter(([,included])=>included).map(([name])=>name.toUpperCase()).join(' + ')}`};renderContextInputs();generate();
}
if(typeof document!=='undefined')init();
