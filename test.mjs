import assert from 'node:assert/strict';
import {KEYS,chordVoicings,contextSequence,degreeChord,noteIndex,parseChords,setOccurrenceVoicing,suggestions,transposeChordName} from './app.js';
import {parseChord,chordMidi,detectMidiChord,TUNING} from './chords.js';
import {STARTERS,starterInKey} from './presets.js';
import guitarLibrary from './vendor/chords-db.js';
import {all as chordTypes} from '@tonaljs/chord-type';
import {get as dictionaryChord} from '@tonaljs/chord';

assert.equal(noteIndex('Bb'),10);
assert.equal(degreeChord('C','vi').name,'Am');
assert.equal(degreeChord('D','IV').name,'G');
assert.equal(degreeChord('D','i').name,'Dm');
assert.deepEqual(parseChords('Am, F | C - G'),['Am','F','C','G']);
assert.equal(suggestions('C','darken',1).length,3);
assert.equal(suggestions('C','darken',1)[0].chords.length,4);
assert.notDeepEqual(suggestions('C','lift',0)[0].degrees,suggestions('C','lift',2)[0].degrees);
assert.equal(suggestions('D','lift',1,'verse')[0].chords.length,4);
assert.equal(suggestions('D','lift',1,'chorus')[0].chords.length,4);
assert.deepEqual(contextSequence({verse:'C G',chorus:'F C',bridge:'Dm G'},{verse:true,chorus:true,bridge:true}),['C','G','F','C','Dm','G']);
assert.equal(chordVoicings(degreeChord('C','I'))[0].label,'Open position');
assert.ok(chordVoicings(degreeChord('C','I')).some(v=>v.base>=8));
assert.ok(chordVoicings(degreeChord('F#','i')).length>=3);
assert.equal(transposeChordName('Am',2,'D'),'Bm');
assert.equal(transposeChordName('Bb',2,'C'),'C');
assert.equal(transposeChordName('F#dim',1,'G'),'Gdim');
const repeated=[{name:'Dm',voicingIndex:0},{name:'G',voicingIndex:0},{name:'Dm',voicingIndex:0}];
const changed=setOccurrenceVoicing(repeated,0,2);
assert.deepEqual(changed.map(c=>c.voicingIndex),[2,0,0]);
assert.deepEqual(repeated.map(c=>c.voicingIndex),[0,0,0]);
console.log('All progression tests passed.');

// Every offered shape must play exactly the triad printed on its label.
const tuning=[40,45,50,55,59,64];
let shapes=0;
for(const key of KEYS)for(const degree of ['I','i','bII','ii','bIII','iii','IV','iv','V','bVI','vi','bVII','vii°']){
  const chord=degreeChord(key,degree);
  const expected=chord.quality==='dim'?[0,3,6]:chord.quality==='minor'?[0,3,7]:[0,4,7];
  for(const shape of chordVoicings(chord)){
    const intervals=[...new Set(shape.frets.flatMap((f,i)=>f===null?[]:[(tuning[i]+f-chord.root+120)%12]))].sort((a,b)=>a-b);
    assert.deepEqual(intervals,expected,`${chord.name} ${shape.label}`);
    assert.equal(shape.source,'chords-db');
    shapes++;
  }
}
console.log(`Verified ${shapes} guitar shapes across all keys and offered degrees.`);

const families={
  '7':[0,4,7,10],maj7:[0,4,7,11],m7:[0,3,7,10],mMaj7:[0,3,7,11],
  '6':[0,4,7,9],m6:[0,3,7,9],'6/9':[0,4,7,9,14],
  '9':[0,4,7,10,14],maj9:[0,4,7,11,14],m9:[0,3,7,10,14],
  '11':[0,7,10,14,17],maj11:[0,4,7,11,14,17],m11:[0,3,7,10,14,17],
  '13':[0,4,7,10,14,21],maj13:[0,4,7,11,14,21],m13:[0,3,7,10,14,21],
  aug:[0,4,8],aug7:[0,4,8,10],dim:[0,3,6],dim7:[0,3,6,9],m7b5:[0,3,6,10],
  sus2:[0,2,7],sus4:[0,5,7],'7sus4':[0,5,7,10],'9sus4':[0,5,7,10,14],
  add9:[0,4,7,14],madd9:[0,3,7,14],
  '7b9':[0,4,7,10,13],'7#9':[0,4,7,10,15],'7b5':[0,4,6,10],'7#5':[0,4,8,10],
  'maj7#11':[0,4,7,11,18],'7b9#11':[0,4,7,10,13,18],
  '7alt':[0,4,8,10,15],'7no5':[0,4,10],'5':[0,7]
};
let extendedShapes=0;
for(const key of KEYS)for(const [suffix,intervals] of Object.entries(families)){
  const name=key+suffix, chord=parseChord(name), root=noteIndex(key);
  assert.ok(chord,name);
  assert.deepEqual(chord.intervals,intervals,name);
  const expected=[...new Set(intervals.map(interval=>(root+interval)%12))].sort((a,b)=>a-b);
  assert.deepEqual([...new Set(chordMidi(name).map(note=>note%12))].sort((a,b)=>a-b),expected,name+' full playback');
  const voicings=chordVoicings(chord);
  // Unlisted shapes are explicitly unavailable; full playback remains complete.
  if (['7','maj7','m7','dim7','m7b5'].includes(suffix)) assert.ok(voicings.length,name+' library coverage');
  for(const voicing of voicings){
    const actual=[...new Set(voicing.frets.flatMap((f,i)=>f===null?[]:[(TUNING[i]+f)%12]))];
    assert.ok(actual.every(pc=>expected.includes(pc)),name+' adds an incorrect guitar note');
    for(const pc of expected)if(!actual.includes(pc)){
      assert.ok(voicing.omitted.includes(['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'][pc]),name+' unlabelled omitted tone');
      assert.ok(pc===root||(intervals.includes(7)&&pc===(root+7)%12),name+' omitted a defining tone');
    }
    const pressed=voicing.frets.filter(f=>f>0);
    assert.ok(Math.max(...pressed)-Math.min(...pressed)<=3,name+' excessive fret span');
    extendedShapes++;
  }
}
for(const name of ['C/E','Cmaj7/E','G7/F','C7/F#','Am9/G','C6/9/E']){
  const chord=parseChord(name);
  assert.equal(Math.min(...chordMidi(name))%12,chord.bass,name+' MIDI bass');
  for(const shape of chordVoicings(chord))assert.equal(Math.min(...shape.frets.flatMap((f,i)=>f===null?[]:[TUNING[i]+f]))%12,chord.bass,name+' guitar bass');
}
assert.equal(transposeChordName('Cmaj7/E',2,'D'),'Dmaj7/F#');
assert.equal(transposeChordName('Bb7/Db',2,'C'),'C7/D#');
assert.equal(transposeChordName('C6/9',2,'D'),'D6/9');
assert.equal(noteIndex('Cb'),11);assert.equal(noteIndex('E#'),5);
for(const [symbol,canonical] of [['CΔ9','Cmaj9'],['Cø7','Cm7b5'],['Cmin9','Cm9'],['CM9','Cmaj9'],['C7(b9,#11)','C7b9#11'],['C7(b9, #11)','C7b9#11'],['cmaj7/eb','Cmaj7/Eb']])assert.equal(parseChord(symbol).name,canonical);
for(const symbol of ['Cwhat','H7','Cmaj99','<script>'])assert.equal(parseChord(symbol),null);
assert.deepEqual(parseChords('C-7, F7(b9,#11) | C6/9 - C/E'),['C-7','F7(b9,#11)','C6/9','C/E']);
assert.equal(detectMidiChord([60,64,67]),'C');
assert.equal(detectMidiChord([60,64,67,70]),'C7');
assert.equal(detectMidiChord([60,64,67,70,74]),'C9');
assert.equal(detectMidiChord([60,67]),'C5');
assert.equal(transposeChordName('Abmaj7/Eb',7,'G','C'),'Ebmaj7/Bb');
assert.equal(degreeChord('C','bII').name,'Db');
assert.equal(degreeChord('F#','vii°').name,'E#dim');
assert.equal(STARTERS.length,30);
assert.equal(new Set(STARTERS.map(starter=>starter.genre)).size,13);
for(const key of KEYS)for(const starter of STARTERS){
  const loaded=starterInKey(starter.id,key,noteIndex);
  for(const section of ['verse','chorus']){
    const before=parseChords(starter[section]),after=parseChords(loaded[section]);
    assert.equal(after.length,before.length,starter.id+' was truncated');
    after.forEach((name,index)=>{
      const chord=parseChord(name),original=parseChord(before[index]);
      assert.ok(chord,starter.id+': '+name);
      assert.deepEqual(chord.intervals,original.intervals,starter.id+' extension changed during transposition');
      assert.equal(chord.root,(original.root+noteIndex(key))%12);
    });
  }
}
assert.equal(parseChords(starterInKey('blues-twelve','C',noteIndex).verse).length,12);
console.log(`Verified ${extendedShapes} extended-chord guitar shapes, ${Object.keys(families).length} chord families in 12 keys, slash bass, MIDI detection and all 30 starters.`);

let dictionaryTypes=0;
for(const type of chordTypes()){
  const alias=type.aliases[0];if(alias===undefined)continue;
  const name='C'+alias,reference=dictionaryChord(name);if(reference.empty)continue;
  const actual=parseChord(name);assert.ok(actual,name+' dictionary type');
  assert.deepEqual(actual.intervals,reference.intervals.map(interval=>{
    const note=reference.notes[reference.intervals.indexOf(interval)];return noteIndex(note);
  }).map((pitch,index)=>{const degree=+reference.intervals[index].match(/^\d+/)[0];return pitch+12*Math.floor((degree-1)/7)}),name+' alias must preserve its interval definition');
  dictionaryTypes++;
}
console.log(`Verified all ${dictionaryTypes} dictionary chord types without changing alias meanings.`);

// Familiar published seventh fingerings, never synthesized by shifting a shape.
for(const [name,frets] of Object.entries({C7:[null,3,2,3,1,0],D7:[null,null,0,2,1,2],E7:[0,2,0,1,0,0],G7:[3,2,0,0,0,1],A7:[null,0,2,0,2,0],B7:[null,2,1,2,0,2],Am7:[null,0,2,0,1,0],Dm7:[null,null,0,2,1,1]})){
  assert.deepEqual(chordVoicings(name)[0].frets,frets,name+' standard first position');
  assert.equal(chordVoicings(name)[0].fingers.length,6);
}
assert.deepEqual(chordVoicings('C-7'),chordVoicings('Cm7'));
assert.deepEqual(chordVoicings('Db7'),chordVoicings('C#7'));
assert.deepEqual(chordVoicings('Cmaj11'),[]);
console.log('Verified standard seventh defaults, finger assignments, aliases and unavailable-shape handling.');

// Independently check every offered position for every database chord entry.
let libraryShapes=0;
for(const entries of Object.values(guitarLibrary))for(const entry of entries){
  const suffix=({major:'',minor:'m','69':'6/9',m69:'m6/9'})[entry.suffix]??entry.suffix;
  const chord=parseChord(entry.key+suffix);if(!chord)continue;
  for(const shape of chordVoicings(chord)){
    const played=shape.frets.flatMap((f,i)=>f===null?[]:[TUNING[i]+f]);
    assert.ok(played.every(n=>chord.pitchClasses.includes(n%12)),chord.name+' library note validation');
    if(chord.bass!==null)assert.equal(Math.min(...played)%12,chord.bass,chord.name+' explicit bass');
    for(const pc of chord.pitchClasses)if(!played.some(n=>n%12===pc)){
      assert.ok(shape.omitted.includes(['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'][pc]));
      assert.ok(pc===chord.root||(chord.intervals.includes(7)&&pc===(chord.root+7)%12));
    }
    shape.frets.forEach((f,i)=>{
      if(f>0){assert.ok(f>=shape.base&&f<shape.base+4,'Every fretted dot must fit in the diagram');assert.ok(shape.fingers[i]>=1&&shape.fingers[i]<=4);}
      else assert.equal(shape.fingers[i],0);
    });
    assert.equal(shape.source,'chords-db');
    libraryShapes++;
  }
}
console.log(`Verified ${libraryShapes} offered positions across all database entries, including diagram bounds and slash bass.`);
