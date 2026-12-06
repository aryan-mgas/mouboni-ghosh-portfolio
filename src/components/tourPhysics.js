export const RIDER_RADIUS = 0.28;

const WORLD = { minX: -5.72, maxX: 5.72, minZ: -4.18, maxZ: 4.18 };

// Building footprints plus solid street fixtures. Player radius is added at query time.
const BOXES = [
  { minX: -5.525, maxX: -2.975, minZ: -3.695, maxZ: -1.545 },
  { minX: -2.475, maxX: -.425, minZ: -3.68, maxZ: -1.68 },
  { minX: 2.925, maxX: 5.475, minZ: -3.65, maxZ: -1.55 },
  { minX: 3.075, maxX: 5.325, minZ: 1.625, maxZ: 3.475 },
  { minX: -5.475, maxX: -2.825, minZ: 1.45, maxZ: 3.65 },
  { minX: .4, maxX: 2.5, minZ: 1.63, maxZ: 3.53 },
  { minX: 2.98, maxX: 3.52, minZ: 3.10, maxZ: 3.60 }, // utility cabinet
  { minX: -4.64, maxX: -2.88, minZ: .93, maxZ: 1.08 }, // low rail
  { minX: -4.64, maxX: -2.88, minZ: 3.92, maxZ: 4.08 },
  { minX: -1.78, maxX: .31, minZ: 2.57, maxZ: 3.79 } // parked bicycles
];

const CIRCLES = [
  [-5, 1.65, .13], [-3, 1.85, .13], [3.1, 1.85, .13], [5, 1.55, .13], [-5, -.9, .13], [5, -.9, .13],
  [-.1, 1.35, .18], // central sign pole
  ...Array.from({ length: 8 }, (_, i) => [-4.5 + i * 1.25, 1.12, .13]) // bollards
];

function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }

// In the trailing camera's view, positive yaw turns the rider toward screen-left.
export function getSteeringInput({ left = false, right = false, joystickX = 0 }) {
  return clamp(Number(left) - Number(right) - joystickX, -1, 1);
}

export function canOccupyRider(x, z, radius = RIDER_RADIUS) {
  if (x < WORLD.minX || x > WORLD.maxX || z < WORLD.minZ || z > WORLD.maxZ) return false;
  if (BOXES.some(b => x + radius > b.minX && x - radius < b.maxX && z + radius > b.minZ && z - radius < b.maxZ)) return false;
  if (CIRCLES.some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < radius + cr)) return false;
  return true;
}

export function resolveRiderPosition(position, dx, dz, radius = RIDER_RADIUS) {
  const next = { x: position.x, z: position.z };
  const x = clamp(position.x + dx, WORLD.minX, WORLD.maxX);
  if (canOccupyRider(x, next.z, radius)) next.x = x;
  const z = clamp(position.z + dz, WORLD.minZ, WORLD.maxZ);
  if (canOccupyRider(next.x, z, radius)) next.z = z;
  return next;
}
