import React, { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { getSteeringInput, resolveRiderPosition, resolveTourCameraDistance } from './tourPhysics.js';

const SKIN = '#dca98f';
const HAIR = '#302035';
const JACKET = '#ed4ebd';
const PANTS = '#26344d';
const METAL = '#f3c64d';

function Tube({ a, b, radius = .025, color = METAL, emissive = '#000000' }) {
  const start = new THREE.Vector3(...a);
  const end = new THREE.Vector3(...b);
  const direction = end.clone().sub(start);
  const rotation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.clone().normalize());
  return <mesh position={start.add(end).multiplyScalar(.5)} quaternion={rotation} castShadow receiveShadow>
    <cylinderGeometry args={[radius, radius, direction.length(), 8]} />
    <meshStandardMaterial color={color} metalness={.38} roughness={.36} emissive={emissive} emissiveIntensity={.65} />
  </mesh>;
}

function Wheel({ position, spinRef, steer = false }) {
  return <group position={position} ref={spinRef}>
    <mesh rotation={[0, Math.PI / 2, 0]} castShadow>
      <torusGeometry args={[.285, .031, 8, 24]} />
      <meshStandardMaterial color="#161923" metalness={.45} roughness={.5} />
    </mesh>
    <mesh rotation={[0, Math.PI / 2, 0]}>
      <torusGeometry args={[.255, .009, 6, 20]} />
      <meshStandardMaterial color="#9caec1" metalness={.75} roughness={.28} />
    </mesh>
    {Array.from({ length: 10 }, (_, i) => {
      const angle = i * Math.PI / 5;
      return <Tube key={i} a={[0, 0, 0]} b={[0, Math.cos(angle) * .255, Math.sin(angle) * .255]} radius={.006} color="#b9c5d1" />;
    })}
    <mesh rotation={[0, 0, Math.PI / 2]}>
      <cylinderGeometry args={[.04, .04, .11, 10]} />
      <meshStandardMaterial color="#f5d477" metalness={.72} />
    </mesh>
    {steer && <mesh position={[0, .28, .02]}>
      <sphereGeometry args={[.047, 10, 8]} />
      <meshStandardMaterial color="#f6dd9d" emissive="#d9a739" emissiveIntensity={.35} />
    </mesh>}
  </group>;
}

function Cyclist({ headingRef, frontWheelRef, rearWheelRef, pedalRef, leftLegRef, rightLegRef }) {
  return <group ref={headingRef} scale={.82}>
    {/* Bicycle: compact city frame with lights, basket, fenders, and a rear rack. */}
    <Wheel position={[0, .29, .52]} spinRef={frontWheelRef} steer />
    <Wheel position={[0, .29, -.52]} spinRef={rearWheelRef} />
    <Tube a={[0, .29, -.52]} b={[0, .38, -.05]} radius={.029} />
    <Tube a={[0, .38, -.05]} b={[0, .29, .52]} radius={.029} />
    <Tube a={[0, .29, -.52]} b={[0, .78, -.19]} radius={.029} />
    <Tube a={[0, .78, -.19]} b={[0, .29, .52]} radius={.029} />
    <Tube a={[0, .78, -.19]} b={[0, .84, .35]} radius={.031} color="#d8e2ec" />
    <Tube a={[0, .84, .35]} b={[0, .93, .53]} radius={.027} color="#e6d7b7" />
    <Tube a={[0, .93, .53]} b={[0, .94, .68]} radius={.025} color="#e6d7b7" />
    <mesh position={[0, .81, -.23]} rotation={[0, 0, Math.PI / 2]}>
      <capsuleGeometry args={[.045, .20, 4, 8]} /><meshStandardMaterial color="#242633" />
    </mesh>
    <mesh position={[0, .40, -.52]}><boxGeometry args={[.31, .055, .30]} /><meshStandardMaterial color="#33384a" metalness={.55} /></mesh>
    <mesh position={[0, .77, .52]}><boxGeometry args={[.27, .23, .23]} /><meshStandardMaterial color="#a94888" roughness={.68} /></mesh>
    <mesh position={[0, .98, .64]}><sphereGeometry args={[.055, 10, 8]} /><meshStandardMaterial color="#eafaff" emissive="#a8f5ff" emissiveIntensity={2.1} /></mesh>
    <mesh position={[0, .48, -.57]}><sphereGeometry args={[.04, 10, 8]} /><meshStandardMaterial color="#ff3150" emissive="#f31337" emissiveIntensity={2} /></mesh>
    <group ref={pedalRef} position={[0, .29, .04]}>
      <Tube a={[-.19, 0, 0]} b={[.19, 0, 0]} radius={.022} color="#dbe5ee" />
      <mesh position={[-.19, 0, 0]}><boxGeometry args={[.12, .035, .07]} /><meshStandardMaterial color="#282d3c" /></mesh>
      <mesh position={[.19, 0, 0]}><boxGeometry args={[.12, .035, .07]} /><meshStandardMaterial color="#282d3c" /></mesh>
    </group>

    {/* Seated rider with helmet, hair, jacket, gloves, backpack and articulated legs. */}
    <mesh position={[0, 1.03, -.11]} rotation={[.34, 0, 0]} castShadow>
      <capsuleGeometry args={[.16, .35, 5, 10]} /><meshStandardMaterial color={JACKET} roughness={.72} />
    </mesh>
    <mesh position={[0, 1.07, -.20]} rotation={[.34, 0, 0]}>
      <capsuleGeometry args={[.035, .26, 4, 8]} /><meshStandardMaterial color="#ffe4a1" emissive="#bd6c29" emissiveIntensity={.12} />
    </mesh>
    <mesh position={[0, 1.12, -.36]} rotation={[.1, 0, 0]}><boxGeometry args={[.25, .32, .13]} /><meshStandardMaterial color="#7657b6" roughness={.7} /></mesh>
    <mesh position={[0, 1.38, .015]} castShadow><sphereGeometry args={[.115, 16, 12]} /><meshStandardMaterial color={SKIN} roughness={.82} /></mesh>
    <mesh position={[0, 1.43, -.045]} scale={[1.04, .9, 1]}><sphereGeometry args={[.13, 16, 12]} /><meshStandardMaterial color={HAIR} /></mesh>
    <mesh position={[-.095, 1.37, -.005]}><sphereGeometry args={[.045, 10, 8]} /><meshStandardMaterial color={HAIR} /></mesh>
    <mesh position={[.095, 1.37, -.005]}><sphereGeometry args={[.045, 10, 8]} /><meshStandardMaterial color={HAIR} /></mesh>
    <mesh position={[0, 1.49, -.02]} rotation={[.08, 0, 0]}><capsuleGeometry args={[.035, .18, 4, 8]} /><meshStandardMaterial color={HAIR} /></mesh>
    <mesh position={[0, 1.48, .02]} scale={[1.12, .54, 1.12]}>
      <sphereGeometry args={[.13, 16, 12, 0, Math.PI * 2, 0, Math.PI * .62]} />
      <meshStandardMaterial color="#38dcd8" metalness={.28} roughness={.3} />
    </mesh>
    <mesh position={[0, 1.45, .125]}><boxGeometry args={[.20, .018, .025]} /><meshStandardMaterial color="#ff5bc5" emissive="#ff2aa9" emissiveIntensity={.7} /></mesh>
    {[-.035, .035].map(x => <mesh key={x} position={[x, 1.395, .105]}><sphereGeometry args={[.012, 8, 6]} /><meshStandardMaterial color="#362330" /></mesh>)}
    <mesh position={[0, 1.37, .112]} rotation={[Math.PI / 2, 0, 0]}><coneGeometry args={[.018, .045, 6]} /><meshStandardMaterial color="#c88972" /></mesh>
    <Tube a={[-.13, 1.13, -.02]} b={[-.12, .96, .48]} radius={.055} color={JACKET} />
    <Tube a={[.13, 1.13, -.02]} b={[.12, .96, .48]} radius={.055} color={JACKET} />
    <mesh position={[-.12, .95, .50]}><sphereGeometry args={[.055, 10, 8]} /><meshStandardMaterial color="#372d39" /></mesh>
    <mesh position={[.12, .95, .50]}><sphereGeometry args={[.055, 10, 8]} /><meshStandardMaterial color="#372d39" /></mesh>
    <group ref={leftLegRef} position={[-.09, .94, -.12]}>
      <Tube a={[0, 0, 0]} b={[-.02, -.30, .16]} radius={.064} color={PANTS} />
      <Tube a={[-.02, -.30, .16]} b={[-.02, -.63, .22]} radius={.052} color={PANTS} />
      <mesh position={[-.02, -.66, .27]}><boxGeometry args={[.11, .06, .16]} /><meshStandardMaterial color="#d7dae2" /></mesh>
    </group>
    <group ref={rightLegRef} position={[.09, .94, -.12]}>
      <Tube a={[0, 0, 0]} b={[.02, -.30, .16]} radius={.064} color={PANTS} />
      <Tube a={[.02, -.30, .16]} b={[.02, -.63, .22]} radius={.052} color={PANTS} />
      <mesh position={[.02, -.66, .27]}><boxGeometry args={[.11, .06, .16]} /><meshStandardMaterial color="#d7dae2" /></mesh>
    </group>
  </group>;
}

function VirtualJoystick({ input }) {
  const [stick, setStick] = useState({ x: 0, y: 0 });
  const update = event => {
    const rect = event.currentTarget.getBoundingClientRect();
    const radius = Math.min(rect.width, rect.height) * .34;
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    const length = Math.hypot(dx, dy) || 1;
    const scale = Math.min(1, radius / length);
    const next = { x: dx * scale / radius, y: dy * scale / radius };
    input.current.joystick = next;
    setStick(next);
  };
  const release = event => {
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    input.current.joystick = { x: 0, y: 0 };
    setStick({ x: 0, y: 0 });
  };
  return <div className="tour-joystick" role="application" aria-label="Touch joystick: push up to ride, left or right to steer"
    onPointerDown={event => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); update(event); }}
    onPointerMove={event => { if (event.currentTarget.hasPointerCapture?.(event.pointerId)) update(event); }}
    onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>
    <span className="joystick-mark joystick-north">▲</span><span className="joystick-mark joystick-west">‹</span>
    <span className="joystick-mark joystick-east">›</span><span className="joystick-mark joystick-south">▼</span>
    <span className="joystick-stick" style={{ transform: `translate(${stick.x * 34}px, ${stick.y * 34}px)` }} />
  </div>;
}

export function TourOverlay({ onExit, input }) {
  return <div className="tour-hud" onContextMenu={event => event.preventDefault()}>
    <div className="tour-instructions"><b>NEON STREET · FREE ROAM</b><span>WASD / ARROWS TO RIDE · DRAG TO LOOK</span></div>
    <button type="button" className="tour-exit" onClick={onExit}>EXIT TOUR <span aria-hidden="true">×</span></button>
    <VirtualJoystick input={input} />
    <div className="tour-controls-hint">W accelerate · S reverse · A / D steer · Drag to rotate view</div>
  </div>;
}

export default function TourRider({ active, onExit, input: externalInput }) {
  const root = useRef();
  const heading = useRef();
  const frontWheel = useRef();
  const rearWheel = useRef();
  const pedal = useRef();
  const leftLeg = useRef();
  const rightLeg = useRef();
  const localInput = useRef({ joystick: { x: 0, y: 0 } });
  const input = externalInput || localInput;
  const keys = useRef({});
  const cameraOrbit = useRef({ yaw: .35, lift: .38 });
  const pointer = useRef({ down: false, x: 0, y: 0 });
  const cameraRaycaster = useRef(new THREE.Raycaster());
  const { camera, gl } = useThree();

  useEffect(() => {
    if (!active) {
      camera.position.set(10, 8, 12);
      camera.fov = 37;
      camera.updateProjectionMatrix();
      camera.lookAt(0, 1, 0);
      keys.current = {};
      input.current.joystick = { x: 0, y: 0 };
      cameraOrbit.current = { yaw: .35, lift: .38 };
      return undefined;
    }
    camera.fov = 49;
    camera.updateProjectionMatrix();
    camera.position.set(1.3, 2.65, -3.2);
    camera.lookAt(0, 1, 0);
    const down = event => {
      const key = event.key.toLowerCase();
      if (key === 'escape') { onExit(); return; }
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        event.preventDefault();
        keys.current[key] = true;
      }
    };
    const up = event => { keys.current[event.key.toLowerCase()] = false; };
    window.addEventListener('keydown', down, { passive: false });
    window.addEventListener('keyup', up);

    const canvas = gl.domElement;
    const pointerDown = event => {
      if (event.target.closest?.('.tour-hud')) return;
      pointer.current = { down: true, x: event.clientX, y: event.clientY };
    };
    const pointerMove = event => {
      if (!pointer.current.down) return;
      const dx = event.clientX - pointer.current.x;
      const dy = event.clientY - pointer.current.y;
      pointer.current.x = event.clientX;
      pointer.current.y = event.clientY;
      cameraOrbit.current.yaw -= dx * .006;
      cameraOrbit.current.lift = THREE.MathUtils.clamp(cameraOrbit.current.lift + dy * .004, .28, 1.55);
    };
    const pointerUp = () => { pointer.current.down = false; };
    canvas.addEventListener('pointerdown', pointerDown);
    window.addEventListener('pointermove', pointerMove);
    window.addEventListener('pointerup', pointerUp);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      canvas.removeEventListener('pointerdown', pointerDown);
      window.removeEventListener('pointermove', pointerMove);
      window.removeEventListener('pointerup', pointerUp);
      keys.current = {};
      input.current.joystick = { x: 0, y: 0 };
      pointer.current.down = false;
    };
  }, [active, camera, gl, onExit]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, .05);
    if (!active || !root.current || !heading.current) return;
    const keyboard = keys.current;
    const joystick = input.current.joystick;
    const throttle = THREE.MathUtils.clamp(
      Number(Boolean(keyboard.w || keyboard.arrowup)) - Number(Boolean(keyboard.s || keyboard.arrowdown)) - joystick.y,
      -1, 1
    );
    const steering = getSteeringInput({
      left: Boolean(keyboard.a || keyboard.arrowleft),
      right: Boolean(keyboard.d || keyboard.arrowright),
      joystickX: joystick.x
    });
    const targetSpeed = throttle >= 0 ? throttle * 2.35 : throttle * 1.05;
    const speed = THREE.MathUtils.damp(input.current.speed || 0, targetSpeed, 3.7, dt);
    input.current.speed = speed;
    const yaw = heading.current.rotation.y;
    const turnFactor = THREE.MathUtils.clamp(Math.abs(speed) / 1.1, .22, 1);
    heading.current.rotation.y += steering * dt * 1.65 * turnFactor * (speed < -.05 ? -1 : 1);
    const headingYaw = heading.current.rotation.y;
    const dx = Math.sin(headingYaw) * speed * dt;
    const dz = Math.cos(headingYaw) * speed * dt;
    const resolved = resolveRiderPosition(root.current.position, dx, dz);
    root.current.position.x = resolved.x;
    root.current.position.z = resolved.z;

    const spin = speed * dt / .285;
    if (frontWheel.current) {
      frontWheel.current.rotation.x += spin;
      frontWheel.current.rotation.y = THREE.MathUtils.damp(frontWheel.current.rotation.y, steering * .28, 8, dt);
    }
    if (rearWheel.current) rearWheel.current.rotation.x += spin;
    if (pedal.current) pedal.current.rotation.x += spin * 1.8;
    const pedalPhase = state.clock.elapsedTime * (4 + Math.abs(speed) * 2.1);
    if (leftLeg.current) leftLeg.current.rotation.x = Math.sin(pedalPhase) * .20 * Math.min(1, Math.abs(speed) + .25);
    if (rightLeg.current) rightLeg.current.rotation.x = Math.sin(pedalPhase + Math.PI) * .20 * Math.min(1, Math.abs(speed) + .25);
    heading.current.position.y = .008 + Math.sin(state.clock.elapsedTime * 9) * Math.min(Math.abs(speed) * .003, .009);

    const orbitYaw = headingYaw + cameraOrbit.current.yaw;
    const focus = root.current.position.clone().add(new THREE.Vector3(0, 1.02, 0));
    const desiredCamera = root.current.position.clone().add(new THREE.Vector3(
      Math.sin(orbitYaw) * 4.05,
      2.35 + cameraOrbit.current.lift,
      -Math.cos(orbitYaw) * 4.05
    ));
    const cameraOffset = desiredCamera.clone().sub(focus);
    const desiredDistance = cameraOffset.length();
    const cameraDirection = cameraOffset.normalize();
    const obstacles = state.scene.getObjectByName('tour-camera-obstacles');
    if (obstacles) {
      cameraRaycaster.current.set(focus, cameraDirection);
      const blocker = cameraRaycaster.current.intersectObject(obstacles, true).find(hit=>hit.object.userData.blocksTourCamera);
      if (blocker) desiredCamera.copy(focus).addScaledVector(cameraDirection, resolveTourCameraDistance(desiredDistance, blocker.distance));
    }
    camera.position.lerp(desiredCamera, 1 - Math.exp(-4.8 * dt));
    camera.lookAt(focus);
  });

  if (!active) return null;
  return <>
    <group ref={root} position={[0, .13, 0]}>
      <mesh position={[0, .012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[.43, 28]} /><meshBasicMaterial color="#080711" transparent opacity={.34} depthWrite={false} />
      </mesh>
      <Cyclist headingRef={heading} frontWheelRef={frontWheel} rearWheelRef={rearWheel} pedalRef={pedal} leftLegRef={leftLeg} rightLegRef={rightLeg} />
    </group>
  </>;
}
