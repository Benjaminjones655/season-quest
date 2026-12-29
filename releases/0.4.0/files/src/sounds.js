import { CLIPS } from './content.js'

export const SCALE = { root: 'C', mode: 'pentatonic' }
export const SOUNDS = {
  nope: { instrument: 'marimba', notes: [3, 2], octave: 4, gap: 0.1, gain: 0.6 },
  hit: { layers: [{ instrument: 'marimba', notes: [1], octave: 4 }, { instrument: 'xylophone', notes: [3, 5], gap: 0.06 }] },
  bonk: { layers: [{ instrument: 'marimba', notes: [2, 1], octave: 3, gap: 0.05 }, { instrument: 'shaker', notes: [1], gain: 0.5 }] },
  miss: { layers: [{ instrument: 'shaker', notes: [2, 1], gap: 0.06 }, { instrument: 'marimba', notes: [4, 2], gain: 0.55 }] },
  pop: { instrument: 'kalimba', notes: [3, 4, 6], gap: 0.075 },
  hop: { instrument: 'kalimba', notes: [3, 5], gap: 0.06, gain: 0.5 },
  coin: { instrument: 'glock', notes: [5, 6], gap: 0.07, gain: 0.6 },
  heal: { layers: [{ instrument: 'kalimba', notes: [1, 3, 5], gap: 0.09 }, { instrument: 'glock', notes: [6], delay: 0.28, gain: 0.4 }] },
  rustle: { layers: [{ instrument: 'shaker', notes: [1, 2, 1], gap: 0.07 }, { instrument: 'marimba', notes: [1, 3], delay: 0.18 }] },
  wind: { instrument: 'shaker', notes: [1, 2, 3, 2, 1], gap: 0.13, gain: 0.7 },
  charge: { instrument: 'glock', notes: [1, 2, 3, 4, 5], gap: 0.08, gain: 0.35 },
  zip: { layers: [{ instrument: 'shaker', notes: [3], gain: 0.5 }, { instrument: 'kalimba', notes: [6, 4], gap: 0.04, gain: 0.45 }] },
  leap: { instrument: 'xylophone', notes: [1, 2, 4], gap: 0.06, gain: 0.5 },
  rumble: { instrument: 'marimba', notes: [1, 2, 1, 2, 1], octave: 3, gap: 0.08, gain: 0.5 },
  quake: { layers: [{ instrument: 'marimba', notes: [3, 1], octave: 3, gap: 0.06 }, { instrument: 'block', notes: [1], gain: 0.6 }, { instrument: 'shaker', notes: [1, 2], gap: 0.09, gain: 0.7 }] },
  level: { layers: [{ instrument: 'marimba', notes: [1, 3, 4, 6] }, { instrument: 'glock', notes: [1, 3], delay: 0.32, gain: 0.6 }] },
}
const song = (file, gain = 0.5) => ({ file, loop: true, gain })
export const TRACKS = {
  // The narrator takes the music's place while a line is read, so nothing talks over anything.
  ...Object.fromEntries(Object.entries(CLIPS).map(([name, file]) => [name, { file, loop: false, gain: 2.1 }])),
  title: song('audio/title.mp3', 0.52), battle: song('audio/battle.mp3', 0.55), boss: song('audio/boss.mp3', 0.5), town: song('audio/town.mp3', 0.45),
  travel1: song('audio/travel-1.mp3'), travel2: song('audio/travel-2.mp3'), travel3: song('audio/travel-3.mp3'), travel4: song('audio/travel-4.mp3'), travel5: song('audio/travel-5.mp3')
}
