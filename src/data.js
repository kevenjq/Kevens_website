/* Words that the script puts on the page. Everything else is in index.html. */

/* the robots on the belt, as line drawings for the picker */
export const LINE = {
  emotion: 'M4 4h16v16H4zM8.5 9.5h.01M15.5 9.5h.01M8 14c1 1.7 2.5 2.5 4 2.5s3-.8 4-2.5',
  queens: 'M5 19h14M6 16l-2-9 4.5 4L12 5l3.5 6L20 7l-2 9z',
  recorder: 'M4 4v16h16M7.5 15l3.5-5 3 3 5-7',
  scraper: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5 21 21M8 10.5h5',
  camera: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 14.5v2',
  tailor: 'M6 20.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 20.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM7.8 15 16.5 3.5M16.2 15 7.5 3.5',
  ninja: 'M3.5 11.5h17a8.5 8.5 0 0 1-17 0zM9.5 11.5 5.5 3M14.5 11.5l3-9M9 20.2h6',
  houses: 'M4 11.5 12 4l8 7.5V20H4zM10 20v-5.5h4V20',
  quotes: 'M10 6.5c-3 .6-5 2.7-5 6V17h5v-5H7.4M19 6.5c-3 .6-5 2.7-5 6V17h5v-5h-2.6',
  car: 'M3 16v-3l2-1 2.5-5h8L18 12l3 1v3zM7.5 18.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM16.5 18.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
};

/* the seven wheels of the train, and where each was used */
export const WHEELS = [
  ['HTML and CSS', 'In every web project here, from the first practice website in 2022 to this one.'],
  ['TypeScript', 'My first homepage is written in it. It still runs here, in reverse gear.'],
  ['React', 'Front-end features at Juvigo, and my first homepage.'],
  ['REST', 'At Juvigo, on both ends of the line.'],
  ['Java', 'Back-end endpoints at Juvigo, and a card game at university.'],
  ['PostgreSQL', 'The database behind those endpoints at Juvigo.'],
  ['Tests', 'Integration tests for the Java endpoints at Juvigo.'],
];

/* what the machine on stage answers to: the second line of the card that says how it works */
export const TIPS = {
  keven: ['Poke a letter', 'and it jumps'],
  facts: ['Tap the robot', 'and it waves'],
  projects: ['Tap the robot', 'to see what it does'],
  experience: ['Tap the robot', 'and it waves'],
  skills: ['Tap a name', 'and its wheel comes out'],
  contact: ['Press a key', 'and its link opens'],
  original: ['Scroll in the frame', 'because it still runs'],
};

/* what comes when you scroll on. Between two projects it is the name of the next one */
export const CUES = {
  keven: 'Scroll down',
  facts: 'Scroll on: things I have built',
  projects: 'Scroll on: experience',
  experience: 'Scroll on: skills',
  skills: 'Scroll on: contact',
  contact: 'Scroll on: my first homepage',
};

/* the hour of music: what is played, and in how many pieces of 16 bars. All written for this site */
export const SONGS = [
  { name: 'Title screen', pieces: 13 },
  { name: 'Workshop', pieces: 13 },
  { name: 'First floor', pieces: 13 },
  { name: 'Rooftop', pieces: 13 },
  { name: 'Night shift', pieces: 13 },
  { name: 'Long road', pieces: 13 },
  { name: 'Race', pieces: 13 },
  { name: 'Snow level', pieces: 13 },
  { name: 'Conveyor', pieces: 13 },
  { name: 'Campfire', pieces: 13 },
  { name: 'Boss door', pieces: 13 },
  { name: 'Home again', pieces: 13 },
];
