import {getChord, detectChords, noteChroma, intervalSemitones, transposeNote, noteDistance} from './vendor/tonal.js';
export {transposeNote} from './vendor/tonal.js';

export const TUNING = [40, 45, 50, 55, 59, 64];
const SHARP = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];
const FLAT = ['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'];
export function noteIndex(note) { return noteChroma(String(note).replaceAll('♭','b').replaceAll('♯','#')) ?? -1; }
export function spell(index, key='C') { return (['F','Bb','Eb','Ab','Db','Gb'].includes(key) ? FLAT : SHARP)[((index % 12) + 12) % 12]; }

export function tokenizeProgression(value) {
  const result = []; let token = '', depth = 0;
  const flush = () => { if (token.trim()) result.push(token.trim()); token = ''; };
  const text = String(value).replace(/[–—]/g, '-');
  for (let i=0; i<text.length; i++) {
    const char = text[i];
    if (char === '(') depth++;
    if (char === ')') depth = Math.max(0, depth-1);
    const dashSeparator = char === '-' && (/[A-G]/.test(text[i+1] || '') || (!token.trim() && /\s/.test(text[i+1] || '')));
    if (!depth && (/[\s,|;]/.test(char) || dashSeparator)) flush();
    else token += char;
  }
  flush();
  return result.filter(token => token !== '-');
}

export function parseChord(value) {
  const name = String(value).trim().replace(/\s+/g,'').replaceAll('♭','b').replaceAll('♯','#').replace(/[−–]/g,'-')
    .replaceAll('∆','Δ').replace(/ø7?/g,'m7b5').replace(/[(),]/g,'').replace(/^([a-g])/, letter => letter.toUpperCase()).replace(/\/([a-g])(?=[#bx]*$)/,(_match,letter)=>'/'+letter.toUpperCase());
  const match = name.match(/^([A-G](?:#{1,2}|b{1,2}|x)?)(.*)$/);
  if (!match) return null;
  const bassMatch = match[2].match(/\/([A-G](?:#{1,2}|b{1,2}|x)?)$/);
  const rawSuffix = bassMatch ? match[2].slice(0, -bassMatch[0].length) : match[2];
  let suffix = rawSuffix.replace(/^minor/i,'m').replace(/^min/,'m').replace(/^major/i,'maj')
    .replace(/^Δ$/, 'maj7').replace(/^Δ(?=\d)/, 'maj').replace(/^M(?=\d)/,'maj').replace(/^mmaj/, 'mMaj').replace(/^(M|maj|\^)$/,'');
  const original = getChord(match[1] + rawSuffix), normalized = getChord(match[1] + suffix);
  // Some dictionary aliases that look similar denote different note sets.
  // Normalize spelling only when it preserves the exact interval definition.
  if(!original.empty && (normalized.empty || original.intervals.join(',')!==normalized.intervals.join(',')))suffix=rawSuffix;
  const core = suffix===rawSuffix ? original : normalized;
  if (core.empty) return null;
  const root = noteIndex(core.tonic), bass = bassMatch ? noteIndex(bassMatch[1]) : null;
  if (root < 0 || bass === -1) return null;
  const intervals = core.intervals.map(intervalSemitones);
  const pitchClasses = [...new Set(intervals.map(interval => (root + interval) % 12))];
  if (bass !== null && !pitchClasses.includes(bass)) pitchClasses.push(bass);
  return {name: match[1]+suffix+(bassMatch ? bassMatch[0] : ''), tonic:core.tonic, root, bass, suffix,
    quality: ({Major:'major',Minor:'minor',Diminished:'dim',Augmented:'aug'})[core.quality] || 'other',
    type: core.type || suffix, intervals, pitchClasses, notes: core.notes,
    bassName: bassMatch?.[1] || null};
}

export function transposeChordName(name, semitones, key, fromKey=null) {
  const chord = parseChord(name);
  if (!chord) return name;
  if(fromKey){
    const interval=noteDistance(fromKey,key);
    return transposeNote(chord.tonic,interval)+chord.suffix+(chord.bassName?'/'+transposeNote(chord.bassName,interval):'');
  }
  return spell(chord.root+semitones, key) + chord.suffix + (chord.bass !== null ? '/'+spell(chord.bass+semitones, key) : '');
}

export function chordMidi(value) {
  const chord = typeof value === 'string' ? parseChord(value) : parseChord(value.name);
  if (!chord) return [];
  const notes = chord.intervals.map(interval => 48 + chord.root + interval);
  if (chord.bass !== null) notes.unshift(36 + chord.bass);
  return notes;
}

export function detectMidiChord(notes, key='C') {
  const sorted = [...new Set(notes)].sort((a,b)=>a-b);
  const names = sorted.map(note => SHARP[note%12] + (Math.floor(note/12)-1));
  const wanted = [...new Set(sorted.map(note=>note%12))].sort((a,b)=>a-b).join(',');
  const candidate = detectChords(names).find(name => {
    const chord = parseChord(name);
    return chord && [...chord.pitchClasses].sort((a,b)=>a-b).join(',') === wanted;
  });
  return candidate ? transposeChordName(candidate, 0, key) : null;
}

const OPEN = {C:[null,3,2,0,1,0],D:[null,null,0,2,3,2],Dm:[null,null,0,2,3,1],E:[0,2,2,1,0,0],Em:[0,2,2,0,0,0],F:[1,3,3,2,1,1],G:[3,2,0,0,0,3],A:[null,0,2,2,2,0],Am:[null,0,2,2,1,0]};
const TRIADS = [
  {label:'E-shape',open:4,shape:{major:[0,2,2,1,0,0],minor:[0,2,2,0,0,0],dim:[0,1,2,0,null,0]}},
  {label:'A-shape',open:9,shape:{major:[null,0,2,2,2,0],minor:[null,0,2,2,1,0],dim:[null,0,1,2,1,null]}},
  {label:'D-shape',open:2,shape:{major:[null,null,0,2,3,2],minor:[null,null,0,2,3,1],dim:[null,null,0,1,3,1]}}
];
const cache = new Map();
function fingers(frets) {
  let count = 0;
  for (const fret of new Set(frets.filter(f=>f>0))) {
    const strings = frets.flatMap((f,i)=>f===fret?[i]:[]);
    const between = frets.slice(strings[0], strings.at(-1)+1);
    count += between.every(f=>f===null || f>=fret) ? 1 : strings.length;
  }
  return count;
}

function searchVoicings(chord) {
  const found = new Map();
  const allowed = new Set(chord.pitchClasses);
  // A guitar can use a shell voicing when the full extension needs too many fingers.
  // Preserve altered fifths, thirds, sevenths, extensions and any explicit bass.
  const omitSets = [[], ...(chord.intervals.includes(7) && chord.pitchClasses.length>3 ? [[(chord.root+7)%12]] : [])];
  const optionalFifth = chord.intervals.includes(7) ? [(chord.root+7)%12] : [];
  if (chord.pitchClasses.length>4 && chord.bass!==chord.root) omitSets.push([...optionalFifth, chord.root]);
  for (const omittable of omitSets) {
    const required = chord.pitchClasses.filter(pc=>!omittable.includes(pc) || pc===chord.bass);
    if (required.length>6) continue;
    for (let start=1; start<=17; start++) {
      const choices = TUNING.map(open=>[null, ...[0,start,start+1,start+2,start+3].filter(f=>allowed.has((open+f)%12))]);
      const frets=[];
      const walk = (string, covered, count) => {
        if (required.filter(pc=>!covered.has(pc)).length > 6-string) return;
        if (string===6) {
          if (count<Math.min(3,required.length) || required.some(pc=>!covered.has(pc))) return;
          const fingerCount=fingers(frets);
          if (fingerCount>4) return;
          const midi=frets.flatMap((f,i)=>f===null?[]:[TUNING[i]+f]);
          const bass=Math.min(...midi)%12;
          if (chord.bass!==null && bass!==chord.bass) return;
          const pressed=frets.filter(f=>f>0), base=pressed.length?Math.min(...pressed):1;
          const omitted=chord.pitchClasses.filter(pc=>!covered.has(pc));
          const span=pressed.length?Math.max(...pressed)-base:0;
          const score=omitted.length*100+fingerCount*3+span*2+base*.3+(6-count)*.7+(bass===chord.root?0:5);
          const id=frets.join(',');
          if (!found.has(id)) found.set(id,{frets:[...frets],base,score,omitted:omitted.map(pc=>spell(pc)),bassNote:spell(bass)});
          return;
        }
        for (const fret of choices[string]) {
          frets.push(fret);
          const next=new Set(covered); if(fret!==null)next.add((TUNING[string]+fret)%12);
          walk(string+1,next,count+(fret===null?0:1));
          frets.pop();
        }
      };
      walk(0,new Set(),0);
    }
    if (found.size>=4) break;
  }
  const ranked=[...found.values()].sort((a,b)=>a.score-b.score);
  const chosen=[];
  const band=v=>v.frets.includes(0)?'OPEN':v.base<5?'LOW NECK':v.base<9?'MID NECK':'UP THE NECK';
  for(const v of ranked)if(!chosen.some(x=>band(x)===band(v)))chosen.push(v);
  for(const v of ranked)if(chosen.length<4&&!chosen.includes(v))chosen.push(v);
  return chosen.slice(0,4).map(v=>({...v,label:`Fret ${v.base} shape`,position:band(v)}));
}

export function chordVoicings(value) {
  const chord=typeof value==='string'?parseChord(value):parseChord(value.name);
  if(!chord)return [];
  if(cache.has(chord.name))return cache.get(chord.name);
  const triad=chord.bass===null && chord.intervals.join(',')===({major:'0,4,7',minor:'0,3,7',dim:'0,3,6'})[chord.quality];
  let result;
  if(triad) {
    const movable=TRIADS.map(def=>{const base=(chord.root-def.open+12)%12||12;return {label:def.label,base,frets:def.shape[chord.quality].map(f=>f===null?null:f+base),omitted:[]}}).sort((a,b)=>a.base-b.base);
    const openName=spell(chord.root)+(chord.quality==='minor'?'m':chord.quality==='dim'?'dim':'');
    result=OPEN[openName]?[{label:'Open position',base:1,frets:OPEN[openName],omitted:[]},...movable]:movable;
    result=result.map(v=>({...v,position:v.label==='Open position'?'OPEN':v.base<5?'LOW NECK':v.base<9?'MID NECK':'UP THE NECK'}));
  } else result=searchVoicings(chord);
  if(cache.size>=256)cache.delete(cache.keys().next().value);
  cache.set(chord.name,result);
  return result;
}
