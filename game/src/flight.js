// Flight model: a forgiving little mail plane. Throttle sets the
// target speed, pitch trades speed for altitude, bank slides the
// plane sideways across the valley and swings the heading. Fuel and
// hull turn the sortie into decisions: burn too much throttle early
// and the last rings are flown on fumes; scrape the ground or a ring
// post and the hull pays for it.

import { RINGS, RUNWAY, COURSE_END } from './world.js';

export function newFlight() {
  return {
    x: 0, y: 220, z: 0,
    heading: 42, speed: 118, verticalSpeed: 0,
    pitch: 0, roll: 0, throttle: 0.68,
    fuel: 100, hull: 100,
    ring: 0, score: 0, time: 0,
    state: 'flying', // flying | landed | crashed | paused
    message: 'Thread the first lantern ring',
    messageUntil: 6,
    camera: 'chase',
  };
}

export function applyShotPose(flight, shot) {
  if (shot === 'cover') {
    Object.assign(flight, { x: -18, y: 224, z: 320, heading: 42, speed: 128, throttle: 0.72, ring: 0, score: 0, fuel: 94, hull: 100, roll: -0.12, pitch: 0.04, message: 'Ring 1 of 7 — straight ahead, lit amber', messageUntil: 99 });
  } else if (shot === 'rings') {
    Object.assign(flight, { x: 62, y: 205, z: 1620, heading: 58, speed: 136, throttle: 0.8, ring: 2, score: 240, fuel: 81, hull: 96, roll: 0.42, pitch: -0.05, message: 'Ring 3 of 7 — bank right, mind the post', messageUntil: 99 });
  } else if (shot === 'landing') {
    Object.assign(flight, { x: 6, y: 58, z: 4420, heading: 44, speed: 84, throttle: 0.34, ring: 7, score: 980, fuel: 43, hull: 92, roll: 0.03, pitch: -0.08, message: 'Final approach — runway ahead, ease her down', messageUntil: 99 });
  } else if (shot === 'cockpit') {
    Object.assign(flight, { x: -40, y: 292, z: 2180, heading: 31, speed: 122, throttle: 0.66, ring: 3, score: 470, fuel: 72, hull: 100, roll: -0.2, pitch: 0.1, camera: 'cockpit', message: 'Ring 4 of 7 — climb over the ridge light', messageUntil: 99 });
  }
  return flight;
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function stepFlight(f, input, dt) {
  if (f.state !== 'flying') return f;
  f.time += dt;

  if (input.throttleUp) f.throttle = clamp(f.throttle + dt * 0.55, 0, 1);
  if (input.throttleDown) f.throttle = clamp(f.throttle - dt * 0.55, 0, 1);
  const targetSpeed = 46 + f.throttle * 118 - f.pitch * 34;
  f.speed += (targetSpeed - f.speed) * Math.min(1, dt * 0.9);
  if (f.fuel <= 0) f.speed = Math.max(38, f.speed - dt * 9);
  f.fuel = Math.max(0, f.fuel - dt * (0.55 + f.throttle * 1.5));

  const pitchTarget = (input.pitchUp ? 0.32 : 0) + (input.pitchDown ? -0.34 : 0) + (input.mousePitch || 0);
  const rollTarget = (input.rollLeft ? -0.62 : 0) + (input.rollRight ? 0.62 : 0) + (input.mouseRoll || 0);
  f.pitch += (clamp(pitchTarget, -0.4, 0.38) - f.pitch) * Math.min(1, dt * 3.2);
  f.roll += (clamp(rollTarget, -0.75, 0.75) - f.roll) * Math.min(1, dt * 3.6);

  const stall = f.speed < 58;
  f.verticalSpeed = f.pitch * f.speed * 0.62 - (stall ? 26 : 0) + (f.throttle - 0.45) * 7;
  f.y += f.verticalSpeed * dt;
  f.x += Math.sin(f.roll) * f.speed * 0.85 * dt;
  f.heading = (f.heading + f.roll * 26 * dt + 360) % 360;
  f.z += f.speed * 1.55 * dt;
  f.x = clamp(f.x, -520, 520);

  if (stall && f.time > f.messageUntil) say(f, 'Stall warning — nose down, add throttle', 2);

  // Ring gate: crossing the ring plane inside its radius scores.
  const ring = RINGS[f.ring];
  if (ring && f.z >= ring.z) {
    const dx = f.x - ring.x, dy = f.y - ring.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= ring.r) {
      f.score += 120 + Math.round(f.speed / 4);
      f.ring += 1;
      say(f, f.ring >= RINGS.length ? 'All rings threaded — bring her home to the runway' : `Ring ${f.ring} threaded — ${RINGS.length - f.ring} to go`, 4);
      f.events = [...(f.events || []), 'chime'];
    } else if (dist <= ring.r + 26) {
      f.hull = Math.max(0, f.hull - 14);
      f.ring += 1;
      say(f, 'Clipped the ring post — hull dented, keep flying', 4);
      f.events = [...(f.events || []), 'thud'];
    } else {
      say(f, 'Missed the ring — it stays lit behind you, press on', 4);
      f.ring += 1;
    }
  }

  // Ground contact: on the runway, slow and gentle, is a landing.
  if (f.y <= 6) {
    const onRunway = Math.abs(f.x - RUNWAY.x) <= RUNWAY.halfWidth && f.z >= RUNWAY.z0 - 60 && f.z <= RUNWAY.z1;
    if (onRunway && f.speed < 105 && f.verticalSpeed > -34 && f.ring >= RINGS.length) {
      f.state = 'landed';
      f.score += Math.round(f.fuel * 3 + f.hull * 2);
      say(f, `Mail delivered. Score ${f.score} — press R to fly again`, 999);
      f.events = [...(f.events || []), 'fanfare'];
    } else if (f.speed < 78 && f.verticalSpeed > -22) {
      f.y = 6;
      f.hull = Math.max(0, f.hull - dt * 9);
      f.speed = Math.max(30, f.speed - dt * 26);
      if (f.time > f.messageUntil) say(f, 'Scraping the valley floor — climb!', 2);
    } else {
      f.state = 'crashed';
      say(f, 'Down in the pines. The mail is damp but the pilot is fine — press R', 999);
      f.events = [...(f.events || []), 'thud'];
    }
  }
  if (f.hull <= 0 && f.state === 'flying') {
    f.state = 'crashed';
    say(f, 'Hull gave out — press R to fly again', 999);
  }
  if (f.z > COURSE_END && f.state === 'flying') {
    f.state = 'crashed';
    say(f, 'Past the valley with the mail still aboard — press R', 999);
  }
  return f;
}

function say(f, text, seconds) {
  f.message = text;
  f.messageUntil = f.time + seconds;
}
