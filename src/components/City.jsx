import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, OrbitControls, Sparkles, Text, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import TourRider from './TourRider.jsx';
import { CITY_BUILDINGS } from './cityLayout.js';

function CityModel({buildingsLit}){
  const { scene } = useGLTF('/models/neon_street_city.glb');
  const cloned = useMemo(()=>scene.clone(true),[scene]);
  const buildingMeshes = useMemo(()=>{
    const meshes=[];
    const palettes={
      1:{wall:'#572744',trim:'#241529',accent:'#ff62d2'},
      2:{wall:'#344271',trim:'#1b203d',accent:'#a886ff'},
      3:{wall:'#78343b',trim:'#32191f',accent:'#ff6155'},
      4:{wall:'#285d74',trim:'#172b3d',accent:'#41e6ff'},
      5:{wall:'#573661',trim:'#27182f',accent:'#ff55c9'},
      6:{wall:'#665522',trim:'#292315',accent:'#ffe066'}
    };
    cloned.traverse(object=>{
      const match=object.name.match(/B([1-6])/i);
      if(!object.isMesh || !match) return;
      object.material = Array.isArray(object.material) ? object.material.map(m=>m.clone()) : object.material.clone();
      const mats=Array.isArray(object.material)?object.material:[object.material];
      const palette=palettes[match[1]], name=object.name.toLowerCase();
      mats.forEach(material=>{
        material.color.set(palette.wall);
        material.roughness=.72;
        material.metalness=/metal|rail|grille|frame|antenna/.test(name)?.48:.12;
        if(name.includes('main_mass')) material.color.set(palette.wall);
        else if(/foundation|roof_cap|hvac|rear_service_panel|rear_vent/.test(name)) material.color.set(palette.trim);
        else if(name.includes('door')) material.color.set('#10121c');
        else if(name.includes('window_frame')) {
          material.userData.onColor=palette.accent; material.userData.offColor='#262433';
          material.userData.lightIntensity=.48;
          material.emissive.set(palette.accent); material.color.set(buildingsLit?palette.accent:'#262433'); meshes.push(material);
        } else if(/window_\d+_\d+/.test(name) && !name.includes('frame')) {
          material.userData.onColor='#ffd28a'; material.userData.offColor='#4b3541';
          material.userData.lightIntensity=1.35; material.emissive.set('#ff9b4d');
          material.color.set(buildingsLit?'#ffd28a':'#4b3541'); meshes.push(material);
        } else if(/neon|sign_glow|antenna|roof_rail/.test(name)) {
          material.userData.onColor=palette.accent; material.userData.offColor=palette.trim;
          material.userData.lightIntensity=1.8; material.emissive.set(palette.accent);
          material.color.set(buildingsLit?palette.accent:palette.trim); meshes.push(material);
        } else if(/awning/.test(name)) material.color.set(name.includes('stripe_')&&Number(name.match(/stripe_(\d+)/)?.[1])%2===1?'#fff0db':palette.accent);
        else if(name.includes('leaf')) material.color.set('#458963');
        else if(name.includes('sidewin')) {
          material.userData.onColor='#73efff'; material.userData.offColor='#263944';
          material.userData.lightIntensity=.72; material.emissive.set('#24bdda');
          material.color.set(buildingsLit?'#73efff':'#263944'); meshes.push(material);
        }
        else if(/front_ledge|planter|antenna|roof_rail/.test(name)) material.color.set(palette.trim);
      });
    });
    return meshes;
  },[cloned]);
  useEffect(()=>{
    buildingMeshes.forEach(material=>{
      material.emissiveIntensity=buildingsLit?material.userData.lightIntensity:0;
      material.color.set(buildingsLit?material.userData.onColor:material.userData.offColor);
    });
  },[buildingMeshes,buildingsLit]);
  return <primitive object={cloned} dispose={null} />;
}
function Hotspot({position,size,onSelect,id,label}){
  return <mesh position={position} onClick={e=>{e.stopPropagation();onSelect?.(id);}}>
    <boxGeometry args={size}/><meshBasicMaterial transparent opacity={0} depthWrite={false}/>
  </mesh>;
}
function ArchitecturalAccents({buildingsLit}){
  return <group>{CITY_BUILDINGS.filter(building=>building.model).map(({key,position:[x,z],size:[w,h,d],color:fallback})=>{
    const front=d/2+.105, floors=Math.max(1,Math.floor(h/.9));
    const glow = ({objective:'#ff55d6',academic:'#ae79ff',internship:'#ff6259',projects:'#48edff',languages:'#ff58cf',skills:'#ffe06a'})[key] || fallback;
    return <group key={key} position={[x,.12,z]}>
      {[-1,1].map(side=><React.Fragment key={side}>
        <mesh position={[side*(w/2-.055),h/2,front-.012]} castShadow><boxGeometry args={[.11,h-.18,.085]}/><meshStandardMaterial color="#444052" metalness={.68} roughness={.34}/></mesh>
        <mesh position={[side*(w/2-.055),h/2,front+.035]}><boxGeometry args={[.025,h-.32,.025]}/><meshStandardMaterial color={glow} emissive={glow} emissiveIntensity={buildingsLit?1.35:0} toneMapped={false}/></mesh>
      </React.Fragment>)}
      {Array.from({length:floors},(_,floor)=><mesh key={floor} position={[0,.82+floor*.82,front-.002]} castShadow><boxGeometry args={[w-.24,.045,.13]}/><meshStandardMaterial color="#292737" metalness={.55} roughness={.38}/></mesh>)}
      <mesh position={[0,h-.09,0]} castShadow><boxGeometry args={[w+.10,.12,d+.10]}/><meshStandardMaterial color="#5b5266" metalness={.55} roughness={.4}/></mesh>
    </group>;
  })}</group>;
}
function BuildingBoards({buildingsLit}){
  return <>
    {CITY_BUILDINGS.filter(building=>building.model).map(building=>{
      const [x,z]=building.position, [w,h,d]=building.size;
      const facing=building.facing, y=.12+h*.72;
      const boardWidth=(Math.abs(Math.sin(facing))>.5?d:w)-.22;
      const offset=.5*(Math.abs(Math.sin(facing))>.5?w:d)+.12;
      const position=facing===0?[x,y,z+offset]:facing===Math.PI?[x,y,z-offset]:facing>0?[x+offset,y,z]:[x-offset,y,z];
      const fontSize=Math.min(.15,boardWidth/(Math.max(...building.label.map(line=>line.length))* .64));
      const rows=building.key==='objective'?['ABOUT ME','EXCHANGE · CAFE']:building.label;
      return <group key={building.key}>
        {rows.map((line,index)=><Text key={line} position={[position[0],position[1]+(rows.length===1?0:(.07-index*.14)),position[2]]} rotation={[0,facing,0]} fontSize={building.key==='objective'&&index===0?.17:fontSize} color={buildingsLit?building.color:'#4b4656'} anchorX="center" anchorY="middle" outlineWidth={.006} outlineColor="#120c1b" maxWidth={boardWidth}>{line}</Text>)}
      </group>;
    })}
    <Text position={[4.45,3.35,-1.12]} fontSize={.15} color={buildingsLit?'#fff3ff':'#51485a'} anchorX="center" anchorY="middle" outlineWidth={.006} outlineColor="#120c1b">MOUBONI GHOSH</Text>
    <Text position={[4.45,3.08,-1.12]} fontSize={.10} color={buildingsLit?'#67f5ef':'#51485a'} anchorX="center" anchorY="middle" outlineWidth={.005} outlineColor="#120c1b">PORTFOLIO / 2026</Text>
  </>;
}
function AnnexBuilding({building,buildingsLit}){
  const [w,h,d]=building.size, front=d/2+.06, accent=building.color;
  const wall=building.style==='archives'?'#30284a':building.style==='studio'?'#472b3b':'#1f3f4b';
  const windowColor=buildingsLit?'#ffe1a6':'#29303c';
  const signColor=buildingsLit?accent:'#262434';
  const led=buildingsLit?1.4:0;
  return <group position={[building.position[0],.12,building.position[1]]} rotation={[0,building.facing,0]}>
    <mesh position={[0,h/2,0]} castShadow receiveShadow><boxGeometry args={[w,h,d]}/><meshStandardMaterial color={wall} roughness={.64} metalness={.18}/></mesh>
    <mesh position={[0,.10,0]} castShadow><boxGeometry args={[w+.12,.20,d+.12]}/><meshStandardMaterial color="#171522" metalness={.55} roughness={.36}/></mesh>
    <mesh position={[0,h+.06,0]} castShadow><boxGeometry args={[w+.16,.12,d+.16]}/><meshStandardMaterial color="#454154" metalness={.58} roughness={.34}/></mesh>
    {[-1,1].map(side=><React.Fragment key={side}>
      <mesh position={[side*w*.28,.72,front]} castShadow><boxGeometry args={[.36,.38,.055]}/><meshStandardMaterial color={windowColor} emissive={accent} emissiveIntensity={led*.65} roughness={.25}/></mesh>
      <mesh position={[side*w*.28,1.34,front]} castShadow><boxGeometry args={[.36,.38,.055]}/><meshStandardMaterial color={windowColor} emissive={accent} emissiveIntensity={led*.65} roughness={.25}/></mesh>
      <mesh position={[side*(w/2-.055),h*.52,front+.025]}><boxGeometry args={[.035,h*.58,.035]}/><meshStandardMaterial color={signColor} emissive={accent} emissiveIntensity={led} toneMapped={false}/></mesh>
    </React.Fragment>)}
    <mesh position={[0,.62,front+.02]} castShadow><boxGeometry args={[.38,1.02,.07]}/><meshStandardMaterial color="#11131f" roughness={.48}/></mesh>
    <mesh position={[0,h*.78,front+.055]} castShadow><boxGeometry args={[w-.14,.36,.09]}/><meshStandardMaterial color="#171522" emissive={accent} emissiveIntensity={buildingsLit ? .52 : 0} metalness={.35} roughness={.35}/></mesh>
    <Text position={[0,h*.78,front+.108]} fontSize={Math.min(.14,(w-.24)/(building.label[0].length*.62))} maxWidth={w-.24} color={buildingsLit?'#fff':accent} anchorX="center" anchorY="middle" outlineWidth={.004} outlineColor="#100c18">{building.label[0]}</Text>
    <mesh position={[0,h+.23,0]} castShadow><boxGeometry args={[.48,.28,.42]}/><meshStandardMaterial color="#252232" metalness={.55}/></mesh>
    <mesh position={[0,h+.41,0]}><boxGeometry args={[.40,.035,.04]}/><meshStandardMaterial color={signColor} emissive={accent} emissiveIntensity={led} toneMapped={false}/></mesh>
    {building.style==='archives'&&<>
      <mesh position={[0,h+.44,0]} castShadow><octahedronGeometry args={[.22,0]}/><meshStandardMaterial color="#ffe29a" emissive="#ffcf68" emissiveIntensity={led} metalness={.3}/></mesh>
      <mesh position={[0,h+.20,0]}><cylinderGeometry args={[.25,.20,.08,12]}/><meshStandardMaterial color="#c5a5ff" metalness={.6}/></mesh>
    </>}
    {building.style==='studio'&&<>
      {[-1,1].map(side=><mesh key={side} position={[side*.23,h+.22,0]} rotation={[0,0,side*.28]}><torusGeometry args={[.20,.025,8,18]}/><meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={led}/></mesh>)}
      <mesh position={[0,h+.25,0]}><sphereGeometry args={[.14,12,8]}/><meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={led}/></mesh>
    </>}
    {building.style==='gallery'&&<>
      <mesh position={[0,h+.28,0]} castShadow><cylinderGeometry args={[.17,.24,.14,12]}/><meshStandardMaterial color="#f2c76a" emissive="#f2c76a" emissiveIntensity={led*.65} metalness={.55}/></mesh>
      <mesh position={[0,h+.46,0]}><cylinderGeometry args={[.10,.18,.20,12,1,true]}/><meshStandardMaterial color="#f2c76a" emissive="#f2c76a" emissiveIntensity={led*.65} metalness={.45}/></mesh>
      {[-1,1].map(side=><mesh key={side} position={[side*.19,h+.46,0]}><torusGeometry args={[.105,.018,8,16,Math.PI]}/><meshStandardMaterial color="#f2c76a" emissive="#f2c76a" emissiveIntensity={led*.65}/></mesh>)}
    </>}
  </group>;
}
function CityExpansion({buildingsLit}){
  return <group>
    {[-1,1].map(side=><React.Fragment key={side}>
      <mesh position={[side*7,-.20,0]} receiveShadow><boxGeometry args={[2,.42,9]}/><meshStandardMaterial color="#252333" roughness={.7}/></mesh>
      <mesh position={[side*7,.025,0]} receiveShadow><boxGeometry args={[2,.08,9]}/><meshStandardMaterial color="#514b61" roughness={.82}/></mesh>
      <mesh position={[side*7,.085,0]} receiveShadow><boxGeometry args={[2,.05,3.2]}/><meshStandardMaterial color="#292934" roughness={.9}/></mesh>
      <mesh position={[side*7,.12,0]}><boxGeometry args={[.7,.025,.07]}/><meshStandardMaterial color="#f2d46f" emissive="#f2d46f" emissiveIntensity={.18}/></mesh>
    </React.Fragment>)}
    {[-1,1].map(side=><React.Fragment key={`end-${side}`}>
      <mesh position={[0,-.20,side*5.5]} receiveShadow><boxGeometry args={[16,.42,2]}/><meshStandardMaterial color="#252333" roughness={.7}/></mesh>
      <mesh position={[0,.025,side*5.5]} receiveShadow><boxGeometry args={[16,.08,2]}/><meshStandardMaterial color="#514b61" roughness={.82}/></mesh>
      <mesh position={[0,.085,side*5.5]} receiveShadow><boxGeometry args={[3.2,.05,2]}/><meshStandardMaterial color="#292934" roughness={.9}/></mesh>
      <mesh position={[0,.12,side*5.5]}><boxGeometry args={[.07,.025,.7]}/><meshStandardMaterial color="#f2d46f" emissive="#f2d46f" emissiveIntensity={.18}/></mesh>
    </React.Fragment>)}
    {CITY_BUILDINGS.filter(building=>!building.model).map(building=><AnnexBuilding key={building.key} building={building} buildingsLit={buildingsLit}/>)}
    {buildingsLit&&<>
      <pointLight position={[-7,2,-2.6]} color="#ff83d4" intensity={1.15} distance={5}/>
      <pointLight position={[7,2,-2.6]} color="#69dcff" intensity={1.15} distance={5}/>
      <pointLight position={[1.4,2,5.65]} color="#89f5da" intensity={1.1} distance={4.5}/>
    </>}
  </group>;
}
function CameraObstacleBounds(){
  return <group name="tour-camera-obstacles">{CITY_BUILDINGS.map(({key,position:[x,z],size:[w,h,d]})=><mesh key={key} name={`camera-obstacle-${key}`} position={[x,.12+(h+.4)/2,z]} userData={{blocksTourCamera:true}}>
    <boxGeometry args={[w+.12,h+.4,d+.12]}/><meshBasicMaterial transparent opacity={0} colorWrite={false} depthWrite={false}/>
  </mesh>)}</group>;
}
function Scene({onSelect,buildingsLit,tourMode,onExit,tourInput}){
  return <>
    <color attach="background" args={['#070610']} />
    <fog attach="fog" args={['#070610',23,43]} />
    <ambientLight intensity={.68}/>
    <directionalLight position={[7,12,8]} intensity={1.65} castShadow shadow-mapSize={[2048,2048]}/>
    <pointLight position={[-5,4,3]} color="#e03bff" intensity={11} distance={14}/>
    <pointLight position={[5,4,-3]} color="#20dff2" intensity={10} distance={14}/>
    {buildingsLit&&<group name="building-illumination">
      <pointLight position={[-4.25,2,-2.62]} color="#ff77df" intensity={2.8} distance={4.4}/>
      <pointLight position={[-1.45,2,-2.68]} color="#ffe066" intensity={2.3} distance={3.8}/>
      <pointLight position={[4.2,2,-2.6]} color="#ff6259" intensity={2.8} distance={4.5}/>
      <pointLight position={[4.2,1.8,2.55]} color="#48edff" intensity={2.1} distance={3.8}/>
      <pointLight position={[-4.15,2.1,2.55]} color="#74e8b1" intensity={2.6} distance={4.4}/>
      <pointLight position={[1.45,1.9,2.58]} color="#48edff" intensity={2.1} distance={3.8}/>
    </group>}
    <Suspense fallback={null}><CityModel buildingsLit={buildingsLit}/></Suspense>
    <CityExpansion buildingsLit={buildingsLit}/>
    <ArchitecturalAccents buildingsLit={buildingsLit}/>
    <BuildingBoards buildingsLit={buildingsLit}/>
    <CameraObstacleBounds/>
    {!tourMode&&CITY_BUILDINGS.map(building=><Hotspot key={building.key} position={[building.position[0],.12+building.size[1]/2,building.position[1]]} size={[building.size[0],building.size[1]+.1,building.size[2]]} id={building.section} onSelect={onSelect}/>)}
    <Text position={[-.1,3.55,1.53]} fontSize={.20} color={buildingsLit?'#27f4ed':'#3f3b4b'} anchorX="center" outlineWidth={.008} outlineColor="#27f4ed">MOUBONI GHOSH</Text>
    <Sparkles count={110} scale={[16,5,13]} size={1.3} speed={.22} opacity={.45} color="#8b73ff" />
    <ContactShadows position={[0,-.02,0]} opacity={.45} scale={20} blur={2.5} far={8}/>
    <Environment preset="night" />
    <TourRider active={tourMode} onExit={onExit} input={tourInput}/>
  </>;
}
export default function City({onSelect,buildingsLit=true,tourMode=false,onExit,tourInput}){
  const controls=useRef();
  useEffect(()=>{
    const focus=()=>{
      if(!controls.current) return;
      controls.current.target.set(0,1.15,0);
      controls.current.object.position.set(12,9,14);
      controls.current.update();
    };
    window.addEventListener('focus-neon-city',focus);
    return ()=>window.removeEventListener('focus-neon-city',focus);
  },[]);
  return <Canvas shadows dpr={[1,1.5]} camera={{position:[12,9,14],fov:38}} gl={{antialias:true,alpha:false,powerPreference:'high-performance'}}>
    <Scene onSelect={onSelect} buildingsLit={buildingsLit} tourMode={tourMode} onExit={onExit} tourInput={tourInput}/>
    <OrbitControls ref={controls} makeDefault enabled={!tourMode} enableDamping dampingFactor={.06} rotateSpeed={.65} minDistance={7} maxDistance={28} minPolarAngle={.16} maxPolarAngle={Math.PI*.49} target={[0,1,0]} />
  </Canvas>;
}
useGLTF.preload('/models/neon_street_city.glb');
