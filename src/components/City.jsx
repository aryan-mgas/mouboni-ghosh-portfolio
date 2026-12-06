import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, OrbitControls, Sparkles, Text, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import TourRider from './TourRider.jsx';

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
  const blocks=[
    {at:[-4.25,.12,-2.62],size:[2.55,2.65,2.15],glow:'#ff55d6'},
    {at:[-1.45,.12,-2.68],size:[2.05,2.20,2],glow:'#ae79ff'},
    {at:[4.20,.12,-2.60],size:[2.55,2.45,2.10],glow:'#ff6259'},
    {at:[4.20,.12,2.55],size:[2.25,2.05,1.85],glow:'#48edff'},
    {at:[-4.15,.12,2.55],size:[2.65,2.85,2.20],glow:'#ff58cf'},
    {at:[1.45,.12,2.58],size:[2.10,2.40,1.90],glow:'#ffe06a'}
  ];
  return <group>{blocks.map(({at,size,glow},index)=>{
    const [w,h,d]=size, front=d/2+.105, floors=Math.max(1,Math.floor(h/.9));
    return <group key={index} position={at}>
      {[-1,1].map(side=><React.Fragment key={side}>
        <mesh position={[side*(w/2-.055),h/2,front-.012]} castShadow><boxGeometry args={[.11,h-.18,.085]}/><meshStandardMaterial color="#444052" metalness={.68} roughness={.34}/></mesh>
        <mesh position={[side*(w/2-.055),h/2,front+.035]}><boxGeometry args={[.025,h-.32,.025]}/><meshStandardMaterial color={glow} emissive={glow} emissiveIntensity={buildingsLit?1.35:0} toneMapped={false}/></mesh>
      </React.Fragment>)}
      {Array.from({length:floors},(_,floor)=><mesh key={floor} position={[0,.82+floor*.82,front-.002]} castShadow><boxGeometry args={[w-.24,.045,.13]}/><meshStandardMaterial color="#292737" metalness={.55} roughness={.38}/></mesh>)}
      <mesh position={[0,h-.09,0]} castShadow><boxGeometry args={[w+.10,.12,d+.10]}/><meshStandardMaterial color="#5b5266" metalness={.55} roughness={.4}/></mesh>
    </group>;
  })}</group>;
}
function BuildingBoards(){
  const board=(position,children,color='#f8efff',size=.13,rotation=[0,0,0])=><Text position={position} rotation={rotation} fontSize={size} color={color} anchorX="center" anchorY="middle" outlineWidth={.006} outlineColor="#120c1b" maxWidth={1.8}>{children}</Text>;
  return <>
    {board([-4.25,1.93,-1.40],'ABOUT ME','#ffe56a',.18)}
    {board([-4.25,1.68,-1.40],'EXCHANGE · CAFE','#ff8be4',.09)}
    {board([-1.45,1.75,-1.58],'GEN AI ENGINEER','#a8f8ff',.12)}
    {board([-1.45,1.51,-1.58],'GENPACT','#ffe56a',.11)}
    {board([4.20,1.90,-1.42],'PROJECTS','#ffe56a',.17)}
    {board([4.20,1.66,-1.42],'CAMPVERSE · MEDICAREXPERT','#ffb6e9',.075)}
    {board([4.45,3.35,-1.12],'MOUBONI GHOSH','#fff3ff',.15)}
    {board([4.45,3.08,-1.12],'PORTFOLIO / 2026','#67f5ef',.10)}
    {board([1.45,1.95,3.68],'SKILLS LAB','#ffe56a',.17,[0,Math.PI,0])}
    {board([1.45,1.70,3.68],'PYTHON · AWS · SQL','#a8f8ff',.09,[0,Math.PI,0])}
    {board([-4.15,1.95,3.68],'LEARNING HUB','#ff8be4',.16,[0,Math.PI,0])}
    {board([-4.15,1.70,3.68],'BCA · 8 CGPA','#ffe56a',.11,[0,Math.PI,0])}
  </>;
}
function Scene({onSelect,buildingsLit,tourMode,onExit,tourInput}){
  return <>
    <color attach="background" args={['#070610']} />
    <fog attach="fog" args={['#070610',19,36]} />
    <ambientLight intensity={.68}/>
    <directionalLight position={[7,12,8]} intensity={1.65} castShadow shadow-mapSize={[2048,2048]}/>
    <pointLight position={[-5,4,3]} color="#e03bff" intensity={11} distance={14}/>
    <pointLight position={[5,4,-3]} color="#20dff2" intensity={10} distance={14}/>
    {buildingsLit && <group name="building-illumination"><pointLight position={[-4.25,2,-2.62]} color="#ff77df" intensity={2.8} distance={4.4}/><pointLight position={[-1.45,2,-2.68]} color="#a879ff" intensity={2.3} distance={3.8}/><pointLight position={[4.2,2,-2.6]} color="#ff6259" intensity={2.8} distance={4.5}/><pointLight position={[4.2,1.8,2.55]} color="#48edff" intensity={2.1} distance={3.8}/><pointLight position={[-4.15,2.1,2.55]} color="#ff58cf" intensity={2.6} distance={4.4}/><pointLight position={[1.45,1.9,2.58]} color="#ffe06a" intensity={2.1} distance={3.8}/></group>}
    <Suspense fallback={null}><CityModel buildingsLit={buildingsLit}/></Suspense>
    <ArchitecturalAccents buildingsLit={buildingsLit}/>
    <BuildingBoards/>
    {/* Clickable interaction volumes sit over the independently modelled GLB buildings. */}
    {!tourMode && <>
      <Hotspot position={[-4.25,1.55,-2.62]} size={[2.8,3.2,2.5]} id="about" onSelect={onSelect}/>
      <Hotspot position={[-1.45,1.35,-2.68]} size={[2.3,2.8,2.3]} id="experience" onSelect={onSelect}/>
      <Hotspot position={[4.20,1.45,-2.60]} size={[2.8,3.0,2.5]} id="projects" onSelect={onSelect}/>
      <Hotspot position={[4.20,1.20,2.55]} size={[2.5,2.8,2.1]} id="education" onSelect={onSelect}/>
      <Hotspot position={[-4.15,1.65,2.55]} size={[2.9,3.3,2.4]} id="contact" onSelect={onSelect}/>
      <Hotspot position={[1.45,1.45,2.58]} size={[2.4,2.9,2.2]} id="skills" onSelect={onSelect}/>
    </>}
    <Text position={[-.1,3.95,1.53]} fontSize={.20} color="#27f4ed" anchorX="center" outlineWidth={.008} outlineColor="#27f4ed">NEON STREET</Text>
    <Text position={[-.1,3.30,1.53]} fontSize={.15} color="#ffd83d" anchorX="center">MOUBONI GHOSH</Text>
    <Sparkles count={70} scale={[11,4,8]} size={1.3} speed={.22} opacity={.45} color="#8b73ff" />
    <ContactShadows position={[0,-.02,0]} opacity={.45} scale={16} blur={2.5} far={8}/>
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
      controls.current.object.position.set(8.5,6.4,10.5);
      controls.current.update();
    };
    window.addEventListener('focus-neon-city',focus);
    return ()=>window.removeEventListener('focus-neon-city',focus);
  },[]);
  return <Canvas shadows dpr={[1,1.6]} camera={{position:[10,8,12],fov:37}} gl={{antialias:true,alpha:false,powerPreference:'high-performance'}}>
    <Scene onSelect={onSelect} buildingsLit={buildingsLit} tourMode={tourMode} onExit={onExit} tourInput={tourInput}/>
    <OrbitControls ref={controls} makeDefault enabled={!tourMode} enableDamping dampingFactor={.06} rotateSpeed={.65} minDistance={7} maxDistance={23} minPolarAngle={.16} maxPolarAngle={Math.PI*.49} target={[0,1,0]} />
  </Canvas>;
}
useGLTF.preload('/models/neon_street_city.glb');
