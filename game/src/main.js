// Lantern Mail Run — entry point. Keyboard and mouse fly the mail
// plane through seven lantern rings over a dusk valley and home to
// the runway. A ?shot= pose freezes a composed frame for screenshots.

import { buildScenery } from './world.js';
import { newFlight, applyShotPose, stepFlight } from './flight.js';
import { drawScene } from './render.js';
import { MailAudio } from './audio.js';

const canvas = document.getElementById('sky');
const ctx = canvas.getContext('2d');
const scenery = buildScenery();
const audio = new MailAudio();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

let flight = newFlight();
if (shot) applyShotPose(flight, shot);

const keys = new Set();
let mouseX = 0, mouseY = 0, mouseActive = false;

addEventListener('keydown', (e) => {
  audio.ensure();
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  keys.add(e.key.toLowerCase());
  if (e.key.toLowerCase() === 'r') flight = newFlight();
  if (e.key.toLowerCase() === 'c') flight.camera = flight.camera === 'chase' ? 'cockpit' : 'chase';
  if (e.key.toLowerCase() === 'p') flight.state = flight.state === 'paused' ? 'flying' : 'paused';
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointermove', (e) => {
  const rect = canvas.getBoundingClientRect();
  mouseX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  mouseY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
  mouseActive = true;
});
canvas.addEventListener('pointerdown', () => audio.ensure());

function readInput() {
  return {
    throttleUp: keys.has('w') || keys.has('shift'),
    throttleDown: keys.has('s') || keys.has('control'),
    pitchUp: keys.has('arrowup'),
    pitchDown: keys.has('arrowdown'),
    rollLeft: keys.has('arrowleft') || keys.has('a'),
    rollRight: keys.has('arrowright') || keys.has('d'),
    mousePitch: mouseActive ? -mouseY * 0.22 : 0,
    mouseRoll: mouseActive ? mouseX * 0.4 : 0,
  };
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) {
    stepFlight(flight, readInput(), dt);
    for (const event of flight.events || []) audio.play(event);
    flight.events = [];
    audio.update(flight);
  }
  drawScene(ctx, flight, scenery, shot ? 4200 : now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
