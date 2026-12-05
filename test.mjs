import assert from 'node:assert/strict';
import {KEYS,chordVoicings,contextSequence,degreeChord,noteIndex,parseChords,setOccurrenceVoicing,suggestions,transposeChordName} from './app.js';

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
assert.equal(chordVoicings(degreeChord('F#','i')).length,3);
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
    shapes++;
  }
}
console.log(`Verified ${shapes} guitar shapes across all keys and offered degrees.`);
