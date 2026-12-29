// The physics is public. To discover it experimentally, use the sky links first.
export const skies = ['Low Sun', 'Glass Sea', 'Afterlight'];
export const bodies = ['Ember', 'Pearl', 'Tide'];
export const verbs = ['Pulse Ember', 'Pulse Pearl', 'Pulse Tide', 'Drift', 'Cross'];
export const keys = 'eptdx';
export const start = [0, 1, 3, 2];
const mod = n => (n % 8 + 8) % 8;

// Keeping the four fixed impulses invertible by repetition makes a visit
// reversible by experiment, even for a player with no browser history.
const forces = [
  [[2,1,0], [0,2,1], [1,0,2], [1,2,3]],
  [[1,-2,0], [0,1,-2], [-2,0,1], [-1,0,1]],
  [[1,2,2], [2,1,2], [2,2,1], [3,3,3]]
];

export function gate([s,a,b,c]) {
  if (s === 0) return a === b && b === c;
  if (s === 1) return a === c && mod(b-a) === 4;
  return mod(b-a) === 2 && mod(c-b) === 2;
}

export function step(state, key) {
  const [s,a,b,c] = state;
  const i = keys.indexOf(key);
  if (key === 'x' && gate(state)) return [(s+1)%3, mod(a+1), mod(b+4), mod(c-1)];
  if (key.length !== 1 || i < 0 || i > 3) throw new Error('Unavailable move');
  return [s, ...forces[s][i].map((v,j) => mod(state[j+1]+v))];
}

// A short arbitrary label avoids giving away the results of moves in advance.
// This is just a permutation of 0..1535. No secrets or user identifiers.
export function id([s,a,b,c]) {
  return ((s*512+a*64+b*8+c)*1063 % 1536).toString(36).padStart(3, '0');
}

export const states = new Map();
for (let n = 0; n < 1536; n++) {
  const v = [n>>9, n>>6&7, n>>3&7, n&7];
  states.set(id(v), v);
}

const stories = [
  [
    ['Daybreak', 'A door forms along the line of three moons. There is a sea on the other side.'],
    ['A second dawn', 'The planet throws two shadows. One belongs to something much larger.'],
    ['The choir', 'A thin chord of light stretches between the paired moons.'],
    ['Falling stars', 'A shower of sparks falls upward. One leaves a long blue seam.'],
    ['The sundial', 'A needle of light points between three equally spaced shadows.'],
    ['Low tide', 'The sun breathes out. A band of amber lifts from its surface.']
  ],[
    ['Through the ice', 'A door opens under the reflection. The light behind it is violet.'],
    ['Still water', 'A ladder descends into the glass. Its middle rung points the wrong way.'],
    ['Ripples', 'The reflections touch. The sea ripples before the light arrives.'],
    ['Silver rain', 'Every falling drop breaks into two at the horizon.'],
    ['The shoal', 'Small triangles gather under the glass and turn in unison.'],
    ['Blue hour', 'Under the quiet surface a pale current flows against the moons.']
  ],[
    ['Homeward', 'A door returns you to the first sun, a little to the side of where you began.'],
    ['The echo', 'A distant moon copies every gesture, one beat late.'],
    ['Double exposure', 'For a moment the two moons share one shadow.'],
    ['The migration', 'A flock of lights flees the dark side of the planet.'],
    ['A bent arrow', 'A broken staircase of light bends around the world.'],
    ['The long dusk', 'The dark side glows faintly. The last light still travels.']
  ]
];
export function reading(v) {
  const [s,a,b,c] = v;
  const gaps = [mod(b-a), mod(c-b), mod(a-c)];
  let type = 5;
  if (gate(v)) type = 0;
  else if (gaps.includes(4)) type = 1;
  else if (gaps.includes(0)) type = 2;
  else if (mod(a+b+c) === 0) type = 3;
  else if (gaps[0] === gaps[1]) type = 4;
  const [title, note] = stories[s][type];
  return {type, title, note};
}

export function pathFrom(hash) {
  const [label, moves=''] = hash.replace(/^#/, '').split('.');
  let state = states.get(label) || start;
  const path = [state];
  for (const key of moves.slice(0,1024)) {
    if (!keys.includes(key) || (key === 'x' && !gate(state))) break;
    state = step(state,key);
    path.push(state);
  }
  return {path, moves:moves.slice(0,path.length-1)};
}

export const root = 'https://www.1curious.dev/universe/';
export const repo = 'https://github.com/1curiousdev/the-universe-without-instructions';
export function observation(v) {
  const [s,...positions] = v;
  const {title,note} = reading(v);
  const next = {};
  for (const k of keys) {
    if (k === 'x' && !gate(v)) continue;
    next[k] = root+'sky/'+id(step(v,k))+'.json';
  }
  return {
    sky:skies[s], sectors:Object.fromEntries(bodies.map((name,i)=>[name,positions[i]])),
    observation:title+' — '+note,
    next, view:root+'#'+id(v)
  };
}
