import test from 'node:test';
import assert from 'node:assert/strict';
import { canOccupyRider, getSteeringInput, resolveRiderPosition } from '../src/components/tourPhysics.js';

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
  const result = resolveRiderPosition({ x: 5.5, z: 0 }, 2, 0);
  assert.ok(result.x <= 5.72);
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
