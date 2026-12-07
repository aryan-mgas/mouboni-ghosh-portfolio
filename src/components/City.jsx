import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, OrbitControls, Sparkles, Text, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import TourRider from './TourRider.jsx';
import { CITY_BUILDINGS, getBuildingWorldFootprint } from './cityLayout.js';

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
  const palettes={
    archives:{wall:'#50417a',deep:'#292342',metal:'#dbc8ff'},
    studio:{wall:'#704054',deep:'#362335',metal:'#ffd0e4'},
    gallery:{wall:'#34747b',deep:'#183c46',metal:'#c5fff1'}
  };
  const palette=palettes[building.style] || palettes.gallery;
  const windowColor=buildingsLit?'#ffe1a6':'#29303c';
  const signColor=buildingsLit?accent:'#262434';
  const led=buildingsLit?1.55:0;
  const signSize=Math.min(.145,(w-.36)/(building.label[0].length*.58));
  const signY=h+.32;
  const roofOrnamentZ=-d*.24;
  return <group position={[building.position[0],.12,building.position[1]]} rotation={[0,building.facing,0]}>
    <mesh position={[0,.12,0]} castShadow receiveShadow><boxGeometry args={[w+.32,.24,d+.32]}/><meshStandardMaterial color={palette.deep} metalness={.38} roughness={.46}/></mesh>
    <mesh position={[0,h/2,0]} castShadow receiveShadow><boxGeometry args={[w,h,d]}/><meshStandardMaterial color={palette.wall} roughness={.52} metalness={.2}/></mesh>
    <mesh position={[0,h+.06,0]} castShadow><boxGeometry args={[w+.22,.16,d+.22]}/><meshStandardMaterial color={palette.deep} metalness={.58} roughness={.32}/></mesh>
    <mesh position={[0,h+.15,0]}><boxGeometry args={[w+.12,.035,d+.12]}/><meshStandardMaterial color={signColor} emissive={accent} emissiveIntensity={led*.52} toneMapped={false}/></mesh>
    {[-1,1].map(side=><React.Fragment key={side}>
      <mesh position={[side*(w/2-.10),h/2,front+.025]} castShadow><boxGeometry args={[.13,h-.43,.16]}/><meshStandardMaterial color={palette.deep} metalness={.46} roughness={.36}/></mesh>
      <mesh position={[side*(w/2-.10),h/2,front+.112]}><boxGeometry args={[.035,h-.60,.025]}/><meshStandardMaterial color={signColor} emissive={accent} emissiveIntensity={led} toneMapped={false}/></mesh>
      <mesh position={[side*w*.28,.92,front+.045]} castShadow><boxGeometry args={[w*.28,.78,.045]}/><meshStandardMaterial color={windowColor} emissive={accent} emissiveIntensity={led*.72} roughness={.2} metalness={.12}/></mesh>
      <mesh position={[side*w*.28,.92,front+.075]}><boxGeometry args={[.035,.78,.03]}/><meshStandardMaterial color={palette.metal} metalness={.56} roughness={.32}/></mesh>
    </React.Fragment>)}
    <mesh position={[0,.68,front+.055]} castShadow><boxGeometry args={[.43,1.12,.10]}/><meshStandardMaterial color={palette.deep} roughness={.4} metalness={.3}/></mesh>
    <mesh position={[0,.72,front+.112]}><boxGeometry args={[.025,.84,.025]}/><meshStandardMaterial color={palette.metal} metalness={.62}/></mesh>
    <mesh position={[0,1.36,front+.045]}><boxGeometry args={[w-.32,.045,.06]}/><meshStandardMaterial color={palette.deep} metalness={.48}/></mesh>
    {[1,-1].map(face=>{
      const z=face*(d/2+.18);
      return <group key={`sign-${face}`} position={[0,signY,z]} rotation={[0,face===1?0:Math.PI,0]}>
        {[-1,1].map(side=><mesh key={`post-${side}`} position={[side*(w-.30)/2,-.31,-.035]}><boxGeometry args={[.045,.62,.045]}/><meshStandardMaterial color={palette.metal} metalness={.55} roughness={.34}/></mesh>)}
        <mesh><boxGeometry args={[w-.24,.40,.075]}/><meshStandardMaterial color={palette.deep} emissive={accent} emissiveIntensity={buildingsLit ? .5 : 0} metalness={.32} roughness={.26}/></mesh>
        <mesh position={[0,.205,.012]}><boxGeometry args={[w-.34,.025,.025]}/><meshStandardMaterial color={signColor} emissive={accent} emissiveIntensity={led} toneMapped={false}/></mesh>
        <Text position={[0,0,.038]} fontSize={signSize} maxWidth={w-.34} color={buildingsLit?'#fff':accent} anchorX="center" anchorY="middle" outlineWidth={.004} outlineColor="#100c18">{building.label[0]}</Text>
      </group>;
    })}
    <mesh position={[0,.11,front+.30]} castShadow><boxGeometry args={[w*.68,.18,.46]}/><meshStandardMaterial color={palette.metal} metalness={.22} roughness={.72}/></mesh>
    <mesh position={[0,.19,front+.53]} castShadow><boxGeometry args={[w*.54,.10,.20]}/><meshStandardMaterial color={palette.deep} metalness={.4}/></mesh>
    {Array.from({length:4},(_,i)=><mesh key={`rib-${i}`} position={[0,.44+i*.19,-d*.30]}><boxGeometry args={[w*.72,.035,.025]}/><meshStandardMaterial color={palette.metal} metalness={.44} roughness={.38}/></mesh>)}
    {building.style==='archives'&&<>
      <mesh position={[0,h+.43,roofOrnamentZ]} castShadow><octahedronGeometry args={[.28,0]}/><meshStandardMaterial color="#f7e1ad" emissive="#d8a7ff" emissiveIntensity={led} metalness={.38}/></mesh>
      <mesh position={[0,h+.17,roofOrnamentZ]}><cylinderGeometry args={[.36,.27,.09,16]}/><meshStandardMaterial color="#c5a5ff" metalness={.6}/></mesh>
      {[-1,1].map(side=><mesh key={side} position={[side*w*.32,h*.49,front+.16]}><boxGeometry args={[.05,h*.47,.055]}/><meshStandardMaterial color={palette.metal} metalness={.52}/></mesh>)}
    </>}
    {building.style==='studio'&&<>
      {[-1,1].map(side=><mesh key={side} position={[side*.28,h+.23,roofOrnamentZ]} rotation={[0,0,side*.28]}><torusGeometry args={[.24,.035,10,24]}/><meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={led*.72}/></mesh>)}
      <mesh position={[0,h+.24,roofOrnamentZ]}><sphereGeometry args={[.18,16,12]}/><meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={led*.72}/></mesh>
      <mesh position={[0,h+.32,roofOrnamentZ]}><cylinderGeometry args={[.62,.45,.10,8]}/><meshStandardMaterial color={palette.deep} metalness={.42}/></mesh>
    </>}
    {building.style==='gallery'&&<>
      <mesh position={[0,h+.29,roofOrnamentZ]} castShadow><cylinderGeometry args={[.25,.36,.16,16]}/><meshStandardMaterial color="#f2c76a" emissive="#f2c76a" emissiveIntensity={led*.65} metalness={.55}/></mesh>
      <mesh position={[0,h+.48,roofOrnamentZ]}><cylinderGeometry args={[.14,.25,.22,16,1,true]}/><meshStandardMaterial color="#f2c76a" emissive="#f2c76a" emissiveIntensity={led*.65} metalness={.45}/></mesh>
      <mesh position={[0,h+.48,roofOrnamentZ]}><torusGeometry args={[.23,.028,8,24]}/><meshStandardMaterial color="#f2c76a" emissive="#f2c76a" emissiveIntensity={led*.65}/></mesh>
    </>}
  </group>;
}
function GardenTree({position}){
  return <group position={position} scale={.74}>
    <mesh position={[0,.12,0]} castShadow receiveShadow><boxGeometry args={[1.22,.24,1.22]}/><meshStandardMaterial color="#363547" roughness={.76}/></mesh>
    <mesh position={[0,.26,0]}><boxGeometry args={[1.08,.055,1.08]}/><meshStandardMaterial color="#343c39" roughness={.9}/></mesh>
    <mesh position={[0,.75,0]} castShadow><cylinderGeometry args={[.12,.18,.95,8]}/><meshStandardMaterial color="#76513c" roughness={.88}/></mesh>
    <mesh position={[0,1.35,0]} castShadow><icosahedronGeometry args={[.55,1]}/><meshStandardMaterial color="#32765c" roughness={.84}/></mesh>
    <mesh position={[-.30,1.20,.13]} castShadow><icosahedronGeometry args={[.34,1]}/><meshStandardMaterial color="#4c9c6a" roughness={.82}/></mesh>
    <mesh position={[.28,1.48,-.08]} castShadow><icosahedronGeometry args={[.33,1]}/><meshStandardMaterial color="#6bab72" roughness={.82}/></mesh>
    {[-1,1].map(side=><mesh key={side} position={[side*.24,.36,.30]}><boxGeometry args={[.10,.035,.10]}/><meshStandardMaterial color={side>0?'#eab1df':'#e9cb77'} emissive={side>0?'#bd74b8':'#a68941'} emissiveIntensity={.22}/></mesh>)}
  </group>;
}
function CityExpansion({buildingsLit}){
  return <group>
    {[-1,1].map(side=><React.Fragment key={side}>
      <mesh position={[side*7,-.20,0]} receiveShadow><boxGeometry args={[2,.42,9]}/><meshStandardMaterial color="#252333" roughness={.7}/></mesh>
      <mesh position={[side*7,.025,0]} receiveShadow><boxGeometry args={[2,.08,9]}/><meshStandardMaterial color="#5b5667" roughness={.82}/></mesh>
      {Array.from({length:8},(_,i)=><mesh key={i} position={[side*7,.071,-3.85+i*1.1]} receiveShadow><boxGeometry args={[1.86,.018,.035]}/><meshStandardMaterial color="#847a88" roughness={.84}/></mesh>)}
      <mesh position={[side*7.72,.095,0]} receiveShadow><boxGeometry args={[.52,.055,9]}/><meshStandardMaterial color="#42644d" roughness={.96}/></mesh>
      <mesh position={[side*7.45,.105,0]} receiveShadow><boxGeometry args={[.08,.09,9]}/><meshStandardMaterial color="#777285" metalness={.24} roughness={.52}/></mesh>
    </React.Fragment>)}
    {[-1,1].map(side=><React.Fragment key={`end-${side}`}>
      <mesh position={[0,-.20,side*5.5]} receiveShadow><boxGeometry args={[16,.42,2]}/><meshStandardMaterial color="#252333" roughness={.7}/></mesh>
      <mesh position={[0,.025,side*5.5]} receiveShadow><boxGeometry args={[16,.08,2]}/><meshStandardMaterial color="#565163" roughness={.82}/></mesh>
      {Array.from({length:13},(_,i)=><mesh key={i} position={[-7.35+i*1.225,.071,side*5.5]} receiveShadow><boxGeometry args={[.035,.018,1.86]}/><meshStandardMaterial color="#827988" roughness={.84}/></mesh>)}
      <mesh position={[0,.095,side*6.22]} receiveShadow><boxGeometry args={[16,.055,.52]}/><meshStandardMaterial color="#42644d" roughness={.96}/></mesh>
      <mesh position={[0,.105,side*5.95]} receiveShadow><boxGeometry args={[16,.09,.08]}/><meshStandardMaterial color="#777285" metalness={.24} roughness={.52}/></mesh>
    </React.Fragment>)}
    {[[-7.05,3.78],[7.05,3.78],[-4.6,-5.82],[4.6,-5.82]].map(([x,z],i)=><GardenTree key={`garden-${i}`} position={[x,.10,z]}/>)}
    {[-1,1].map(side=><group key={`bollard-row-${side}`} position={[side*7.2,.09,0]}>
      {[-2.55,2.55].map(z=><React.Fragment key={z}>
        <mesh position={[0,.13,z]} castShadow><cylinderGeometry args={[.19,.23,.18,10]}/><meshStandardMaterial color="#292735" metalness={.5}/></mesh>
        <mesh position={[0,.43,z]} castShadow><cylinderGeometry args={[.08,.11,.48,10]}/><meshStandardMaterial color="#e0c77b" metalness={.48} roughness={.3}/></mesh>
        <mesh position={[0,.63,z]}><cylinderGeometry args={[.085,.085,.06,10]}/><meshStandardMaterial color="#92eee2" emissive="#54d9cf" emissiveIntensity={.45}/></mesh>
      </React.Fragment>)}
    </group>)}
    {CITY_BUILDINGS.filter(building=>!building.model).map(building=><AnnexBuilding key={building.key} building={building} buildingsLit={buildingsLit}/>)}
    {buildingsLit&&<>
      <pointLight position={[-6.85,2,-4.92]} color="#bd8aff" intensity={1.3} distance={3.2}/>
      <pointLight position={[6.85,2,-4.92]} color="#ff8cbc" intensity={1.3} distance={3.2}/>
      <pointLight position={[0,2,-5.2]} color="#89f5da" intensity={1.1} distance={3.2}/>
    </>}
  </group>;
}
function CameraObstacleBounds(){
  return <group name="tour-camera-obstacles">{CITY_BUILDINGS.map(building=>{
    const [w,d]=getBuildingWorldFootprint(building), [x,z]=building.position, h=building.size[1];
    return <mesh key={building.key} name={`camera-obstacle-${building.key}`} position={[x,.12+(h+.4)/2,z]} userData={{blocksTourCamera:true}}>
      <boxGeometry args={[w+.12,h+.4,d+.12]}/><meshBasicMaterial transparent opacity={0} colorWrite={false} depthWrite={false}/>
    </mesh>;
  })}</group>;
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
    {!tourMode&&CITY_BUILDINGS.map(building=>{
      const [w,d]=getBuildingWorldFootprint(building);
      return <Hotspot key={building.key} position={[building.position[0],.12+building.size[1]/2,building.position[1]]} size={[w,building.size[1]+.1,d]} id={building.section} onSelect={onSelect}/>;
    })}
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
