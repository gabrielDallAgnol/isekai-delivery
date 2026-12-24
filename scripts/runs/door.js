// npm run play -- "?house=scene" run=scripts/runs/door.js   Driving into the house, from a command: the yard with its door, the car going in at it, the inside as the car arrives and once it has stopped, and the car backing out again tail first. Pictures in scratch/shots/door_*.jpg; what is returned says which room the car was in at each. (docs/house-look-test.md, "Driving into the house".)
document.getElementById('house-pictures').style.display = 'none';
const key = (code, down) => window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, key: code }));
const seen = [];
const take = async (name) => {
  await shot(name);
  const { room, car } = g.state();
  seen.push(`${name}: ${room}, car at ${car.x} ${car.z}, ${car.speed} m/s`);
};
/** Step until this is so (or so many seconds have gone by), drawing nothing. */
const until = (so, seconds = 12) => {
  for (let i = 0; i < seconds * 60 && !so(); i++) g.step(1 / 60, false);
};
go(0.2);
const door = g.state().door;
if (!door) return 'This scene has no door: its four numbers are not beside the picture (docs/house-look-test.md).';
const middle = (door.left + door.right) / 2;
const past = () => door.z - g.state().car.z;
await take('door_1_yard');

// In at the door, nose first.
g.place(middle, door.z + 7, 0);
go(0.1);
key('KeyW', true);
until(() => past() > -3.2);
await take('door_2_at_the_door');
until(() => past() > 0.4);
await take('door_3_going_in');
until(() => past() > 2);
await take('door_4_into_the_dark');
until(() => g.room() === 'inside');
key('KeyW', false);
go(0.12);
await take('door_5_arriving');
// (Let it roll on to the middle of the room before braking.)
until(() => g.state().car.z > door.z - 5 || g.state().car.speed < 4, 2);
until(() => g.state().car.z > g.state().door.z + 1.1, 4);
key('Space', true);
until(() => Math.abs(g.state().car.speed) < 0.3, 4);
key('Space', false);
go(0.3);
await take('door_6_inside');

// Out again, tail first.
key('KeyS', true);
until(() => g.room() === 'yard');
go(0.3);
await take('door_7_backing_out');
go(0.8);
key('KeyS', false);
// (Backing, it is stopped with the pedal that goes forward.)
key('KeyW', true);
until(() => g.state().car.speed > -0.3, 2);
key('KeyW', false);
await take('door_8_out_again');
return seen;
