import test from 'node:test';
import assert from 'node:assert/strict';
import { canOccupyRider, getSteeringInput, resolveRiderPosition, resolveTourCameraDistance } from '../src/components/tourPhysics.js';
import { CITY_BUILDINGS, getBuildingWorldFootprint } from '../src/components/cityLayout.js';

test('the tour starts in the open central street', () => {
  assert.equal(canOccupyRider(0, 0), true);
});

test('the rider cannot cross a building footprint', () => {
  const result = resolveRiderPosition({ x: 0, z: 2.1 }, .8, 0);
  assert.equal(result.x, 0);
  assert.equal(result.z, 2.1);
});

test('axis-separated movement lets the rider slide along a building edge', () => {
  const result = resolveRiderPosition({ x: 0, z: 2.1 }, .8, -1.6);
  assert.equal(result.x, 0);
  assert.ok(result.z < .8);
  assert.equal(canOccupyRider(result.x, result.z), true);
});

test('the rider remains inside the city boundary', () => {
  const result = resolveRiderPosition({ x: 7.5, z: 0 }, 2, 0);
  assert.ok(result.x <= 7.72);
  assert.equal(canOccupyRider(result.x, result.z), true);
});

test('street fixtures block the rider without blocking the main road', () => {
  assert.equal(canOccupyRider(-.1, 1.35), false);
  assert.equal(canOccupyRider(0, .7), true);
});

test('A and D steer left and right from the rider view', () => {
  assert.equal(getSteeringInput({ left: true }), 1);
  assert.equal(getSteeringInput({ right: true }), -1);
  assert.equal(getSteeringInput({ joystickX: -1 }), 1);
  assert.equal(getSteeringInput({ joystickX: 1 }), -1);
});

test('the city has one dedicated building for each of the nine CV sections', () => {
  assert.equal(CITY_BUILDINGS.length, 9);
  assert.equal(new Set(CITY_BUILDINGS.map(building=>building.section)).size, 9);
});

test('the three added section buildings face the entry and have dedicated street footprints', () => {
  const annexKeys = ['certifications', 'soft-skills', 'achievements'];
  const annexes = annexKeys.map(key=>CITY_BUILDINGS.find(building=>building.key===key));
  assert.ok(annexes.every(building=>building && building.facing===0));
  assert.deepEqual(getBuildingWorldFootprint(annexes[0]),[1.55,1.75]);
  assert.ok(annexes.every(({position:[x,z]})=>canOccupyRider(x,z)===false));
  assert.equal(canOccupyRider(0,0),true);
});

test('the follow camera shortens its path before a building occludes the rider', () => {
  assert.ok(Math.abs(resolveTourCameraDistance(7, 2) - 1.66) < 1e-9);
  assert.equal(resolveTourCameraDistance(7, Number.POSITIVE_INFINITY), 7);
});
