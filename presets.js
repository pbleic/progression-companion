import {transposeChordName} from './chords.js';

// Conventional harmonic starters, expressed in C and transposed to the selected key.
// These are editable chord charts, not recordings or style-specific accompaniment.
export const STARTERS = [
  {id:'rock-four',genre:'Rock',name:'Four-chord anthem',verse:'C G Am F',chorus:'F C G Am'},
  {id:'rock-modal',genre:'Rock',name:'Mixolydian drive',verse:'C Bb F C',chorus:'F Bb C C'},
  {id:'rock-minor',genre:'Rock',name:'Minor movement',verse:'Cm Bb Ab G7',chorus:'Ab Bb Cm G7'},
  {id:'pop-fifties',genre:'Pop',name:'1950s turnaround',verse:'C Am F G',chorus:'F G C Am'},
  {id:'pop-axis',genre:'Pop',name:'Modern four-chord cycle',verse:'C G Am F',chorus:'Am F C G'},
  {id:'jazz-turnaround',genre:'Jazz',name:'Major ii–V–I turnaround',verse:'Dm7 G7 Cmaj7 Am7',chorus:'Fmaj7 Fm7 Cmaj7 A7 Dm7 G7 C6 C6'},
  {id:'jazz-minor',genre:'Jazz',name:'Minor iiø–V–i turnaround',verse:'Dm7b5 G7b9 Cm6 Am7b5',chorus:'Fm7 Bb7 Ebmaj7 Abmaj7 Dm7b5 G7b9 Cm6 Cm6'},
  {id:'jazz-rhythm',genre:'Jazz',name:'Rhythm turnaround',verse:'Cmaj7 A7 Dm7 G7',chorus:'E7 A7 D7 G7'},
  {id:'blues-twelve',genre:'Blues',name:'12-bar blues',verse:'C7 C7 C7 C7 F7 F7 C7 C7 G7 F7 C7 G7',chorus:'C7 C7 C7 C7 F7 F7 C7 C7 G7 F7 C7 G7'},
  {id:'blues-quick',genre:'Blues',name:'Quick-change 12-bar',verse:'C7 F7 C7 C7 F7 F7 C7 C7 G7 F7 C7 G7',chorus:'C7 F7 C7 C7 F7 F7 C7 C7 G7 F7 C7 G7'},
  {id:'blues-minor',genre:'Blues',name:'Minor 12-bar',verse:'Cm7 Cm7 Cm7 Cm7 Fm7 Fm7 Cm7 Cm7 G7 Fm7 Cm7 G7',chorus:'Cm7 Cm7 Cm7 Cm7 Fm7 Fm7 Cm7 Cm7 Ab7 G7 Cm7 G7'},
  {id:'blues-eight',genre:'Blues',name:'Eight-bar blues',verse:'C7 G7 F7 F7 C7 G7 C7 G7',chorus:'C7 G7 F7 F7 C7 G7 C7 G7'},
  {id:'blues-jazz',genre:'Blues',name:'Jazz blues',verse:'C7 F7 C7 Am7 Dm7 G7 C7 A7 Dm7 G7 C7 G7',chorus:'C7 F7 C7 Am7 Dm7 G7 C7 A7 Dm7 G7 C7 G7'},
  {id:'country-three',genre:'Country',name:'Three-chord country',verse:'C F G C',chorus:'F C G C'},
  {id:'country-turnaround',genre:'Country',name:'Country turnaround',verse:'C Am Dm G',chorus:'F C G C'},
  {id:'folk-three',genre:'Folk',name:'Three-chord folk',verse:'C F C G',chorus:'F G C C'},
  {id:'folk-bass',genre:'Folk',name:'Descending bass walk',verse:'C C/B Am Am/G F C/E Dm G7',chorus:'F G Am F C/G G7 C C'},
  {id:'funk-minor',genre:'Funk',name:'Minor ninth vamp',verse:'Cm9 F9 Cm9 F9',chorus:'Abmaj7 G7 Cm9 Cm9'},
  {id:'funk-dominant',genre:'Funk',name:'Dominant ninth groove',verse:'C9 F9 C9 Bb9',chorus:'F9 Eb9 C9 G9'},
  {id:'soul-cycle',genre:'Soul / R&B',name:'Major seventh cycle',verse:'Cmaj7 Am7 Dm9 G13',chorus:'Fmaj7 Em7 Dm9 G13'},
  {id:'rnb-minor',genre:'Soul / R&B',name:'Minor ninth loop',verse:'Cm9 Fm9 Abmaj7 G7b9',chorus:'Ebmaj9 Abmaj7 Dm7b5 G7b9'},
  {id:'gospel-plagal',genre:'Gospel',name:'Major-to-minor plagal lift',verse:'C C7 F Fm C/G G7 C C',chorus:'F Fm C/E Am7 Dm7 G7 C C'},
  {id:'gospel-color',genre:'Gospel',name:'Altered turnaround',verse:'Cmaj9 A7b9 Dm9 G13',chorus:'Fmaj9 Fm6 C/G G7b9'},
  {id:'bossa-major',genre:'Bossa / Latin',name:'Major bossa turnaround',verse:'Dm9 G13 Cmaj9 A7b13',chorus:'Fmaj7 Fm6 Em7 A7 Dm9 G13 C6/9 C6/9'},
  {id:'bossa-minor',genre:'Bossa / Latin',name:'Minor bossa cycle',verse:'Cm6 Dm7b5 G7b9 Cm6',chorus:'Fm6 Bb13 Ebmaj7 Abmaj7 Dm7b5 G7b9 Cm6 Cm6'},
  {id:'reggae-three',genre:'Reggae / Ska',name:'Three-chord cycle',verse:'C F G F',chorus:'Am F C G'},
  {id:'classical-canon',genre:'Classical',name:'Canon-style sequence',verse:'C G Am Em F C F G',chorus:'Am Em F C Dm Am Dm G'},
  {id:'classical-circle',genre:'Classical',name:'Minor circle of fifths',verse:'Cm Fm Bb Eb Ab Ddim G7 Cm',chorus:'Fm Bb Eb Ab Ddim G7 Cm Cm'},
  {id:'modal-dorian',genre:'Modal',name:'Dorian minor-to-major IV',verse:'Cm7 F7 Cm7 F7',chorus:'Cm7 Bb F Cm7'},
  {id:'modal-sus',genre:'Modal',name:'Suspended pedal',verse:'Csus2 Csus4 C Csus2',chorus:'Fadd9 Gsus4 Cadd9 C'}
];

export function starterInKey(id, key, noteIndex) {
  const starter = STARTERS.find(item=>item.id===id);
  if (!starter) return null;
  const transpose = sequence => sequence.split(' ').map(name=>transposeChordName(name,noteIndex(key),key,'C')).join(' ');
  return {...starter, verse:transpose(starter.verse), chorus:transpose(starter.chorus)};
}
