import guitarChords from './vendor/chords-db.js';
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

// Match musical definitions rather than suffix spellings (m7, min7, -7, etc.).
const signature = chord => [...new Set(chord.intervals.map(n=>n%12))].sort((a,b)=>a-b).join(',');
const library = new Map();
for (const entries of Object.values(guitarChords)) for (const entry of entries) {
  const suffix = ({major:'', minor:'m', '69':'6/9', m69:'m6/9'})[entry.suffix] ?? entry.suffix;
  const chord = parseChord(entry.key + suffix);
  if (!chord) continue;
  const key = chord.root + ':' + signature(chord) + ':' + (chord.bass??'root');
  if (!library.has(key)) library.set(key, []);
  library.get(key).push(...entry.positions);
}
const cache = new Map();

function libraryVoicings(chord) {
  const prefix = chord.root + ':' + signature(chord) + ':';
  const positions = [...(library.get(prefix+(chord.bass??'root'))||[]), ...(chord.bass!==null?(library.get(prefix+'root')||[]):[])];
  const found = new Map();
  for (const position of positions) {
    // Database frets and barres are relative to baseFret; opens remain open.
    const frets = position.frets.map(f=>f<0?null:f===0?0:f+position.baseFret-1);
    const pressed = frets.filter(f=>f>0), base = pressed.length?Math.min(...pressed):1;
    if (pressed.length && Math.max(...pressed)-base>3) continue;
    const midi = frets.flatMap((f,i)=>f===null?[]:[TUNING[i]+f]);
    if (!midi.length) continue;
    const actual = new Set(midi.map(n=>n%12)), bass = Math.min(...midi)%12;
    if ([...actual].some(pc=>!chord.pitchClasses.includes(pc))) continue;
    if (chord.bass!==null && bass!==chord.bass) continue;
    const omitted = chord.pitchClasses.filter(pc=>!actual.has(pc));
    // Allow labelled shells, but never lose thirds, sevenths or altered tones.
    if (omitted.some(pc=>pc===chord.bass || (pc!==chord.root && !(chord.intervals.includes(7)&&pc===(chord.root+7)%12)))) continue;
    const assignments = position.fingers;
    if (!assignments || assignments.length!==6 || assignments.some((f,i)=>frets[i]>0?f<1||f>4:f!==0)) continue;
    let playable = true;
    for (const finger of new Set(assignments.filter(f=>f>0))) {
      const strings = assignments.flatMap((f,i)=>f===finger?[i]:[]), fret = frets[strings[0]];
      if (strings.some(i=>frets[i]!==fret) || frets.slice(strings[0],strings.at(-1)+1).some(f=>f!==null&&f<fret)) playable=false;
    }
    if (!playable) continue;
    const id = frets.join(',');
    if (found.has(id)) continue;
    const open = frets.includes(0);
    found.set(id, {frets, base:Math.max(...pressed,1)<=4?1:base, fingers:[...assignments],
      barres:(position.barres||[]).map(f=>f+position.baseFret-1), omitted:omitted.map(pc=>spell(pc)),
      bassNote:spell(bass), source:'chords-db',
      label:open?'Open position':`Fret ${base} position`,
      position:open?'OPEN':base<5?'LOW NECK':base<9?'MID NECK':'UP THE NECK'});
  }
  // Prefer low positions and preserve the published order on ties.
  return [...found.values()].sort((a,b)=>a.base-b.base);
}

export function chordVoicings(value) {
  const chord=typeof value==='string'?parseChord(value):parseChord(value.name);
  if(!chord)return [];
  if(cache.has(chord.name))return cache.get(chord.name);
  const result=libraryVoicings(chord);
  if(cache.size>=256)cache.delete(cache.keys().next().value);
  cache.set(chord.name,result);
  return result;
}
