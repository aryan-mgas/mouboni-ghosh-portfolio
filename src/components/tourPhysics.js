import { CITY_BOUNDS, CITY_BUILDINGS, getBuildingWorldFootprint } from './cityLayout.js';

export const RIDER_RADIUS = 0.28;

const WORLD = {
  minX: CITY_BOUNDS.minX + RIDER_RADIUS,
  maxX: CITY_BOUNDS.maxX - RIDER_RADIUS,
  minZ: CITY_BOUNDS.minZ + RIDER_RADIUS,
  maxZ: CITY_BOUNDS.maxZ - RIDER_RADIUS
};

// Building footprints plus solid street fixtures. Player radius is added at query time.
const BUILDING_BOXES = CITY_BUILDINGS.map(building => {
  const [width, depth] = getBuildingWorldFootprint(building);
  const [x, z] = building.position;
  return {
  minX: x - width / 2,
  maxX: x + width / 2,
  minZ: z - depth / 2,
  maxZ: z + depth / 2
  };
});

const FIXTURE_BOXES = [
  { minX: 2.98, maxX: 3.52, minZ: 3.10, maxZ: 3.60 }, // utility cabinet
  { minX: -4.64, maxX: -2.88, minZ: .93, maxZ: 1.08 }, // low rail
  { minX: -4.64, maxX: -2.88, minZ: 3.92, maxZ: 4.08 },
  { minX: -1.78, maxX: .31, minZ: 2.57, maxZ: 3.79 }, // parked bicycles
  { minX: -7.62, maxX: -6.38, minZ: 3.18, maxZ: 4.42 }, // west garden planter
  { minX: 6.38, maxX: 7.62, minZ: 3.18, maxZ: 4.42 }, // east garden planter
  { minX: -5.22, maxX: -3.98, minZ: -6.44, maxZ: -5.20 }, // rear gardens
  { minX: 3.98, maxX: 5.22, minZ: -6.44, maxZ: -5.20 }
];

const BOXES = [...BUILDING_BOXES, ...FIXTURE_BOXES];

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

export function resolveTourCameraDistance(distance, obstructionDistance) {
  if (!Number.isFinite(obstructionDistance)) return distance;
  return Math.min(distance, Math.max(0.45, obstructionDistance - 0.34));
}

export function resolveRiderPosition(position, dx, dz, radius = RIDER_RADIUS) {
  const next = { x: position.x, z: position.z };
  const x = clamp(position.x + dx, WORLD.minX, WORLD.maxX);
  if (canOccupyRider(x, next.z, radius)) next.x = x;
  const z = clamp(position.z + dz, WORLD.minZ, WORLD.maxZ);
  if (canOccupyRider(next.x, z, radius)) next.z = z;
  return next;
}
