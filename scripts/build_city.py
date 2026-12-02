"""Procedurally build Neon Street city GLBs with trimesh.
Run: python scripts/build_city.py
Also see blender/build_neon_street.py for editable Blender-native generation.
"""
from pathlib import Path
import trimesh, numpy as np
from trimesh.visual.material import PBRMaterial

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'public'/'models'; OUT.mkdir(parents=True,exist_ok=True)
COL={
 'base':'#171725','concrete':'#494355','asphalt':'#171820','wall':'#30283d','wall2':'#3b263d','redwall':'#4a2024',
 'metal':'#252536','glass':'#102b3a','cyan':'#27f4ed','pink':'#ff3fd2','yellow':'#ffd83d','red':'#ff4b45','purple':'#a66bff',
 'warm':'#ffc16b','white':'#f3e8dc','dark':'#090b14','green':'#39875a','blue':'#47bce5'
}
def mat(c,em=0,metal=0.15,rough=.55):
    c=COL.get(c,c); rgba=trimesh.visual.color.hex_to_rgba(c)
    return PBRMaterial(name=f'{c}_{em}',baseColorFactor=rgba, metallicFactor=metal, roughnessFactor=rough,
                       emissiveFactor=np.clip(np.array(rgba[:3])/255*min(em,1.0),0,1).tolist())
def box(scene,name,loc,size,color,em=0,metal=.15,rough=.55):
    m=trimesh.creation.box(extents=size); m.apply_translation(loc); m.visual.material=mat(color,em,metal,rough); m.metadata['name']=name; scene.add_geometry(m,node_name=name,geom_name=name)
def cyl(scene,name,loc,radius,height,color,em=0,sections=12):
    m=trimesh.creation.cylinder(radius=radius,height=height,sections=sections); m.apply_translation(loc); m.visual.material=mat(color,em,.65,.35); m.metadata['name']=name; scene.add_geometry(m,node_name=name,geom_name=name)
def sphere(scene,name,loc,radius,color,em=0):
    m=trimesh.creation.icosphere(subdivisions=1,radius=radius); m.apply_translation(loc); m.visual.material=mat(color,em,.2,.4); scene.add_geometry(m,node_name=name,geom_name=name)
def linebox(scene,name,a,b,thick,color,em=0):
    a=np.array(a); b=np.array(b); d=b-a; mid=(a+b)/2
    m=trimesh.creation.box(extents=[thick, np.linalg.norm(d), thick]);
    # default long axis y; rotate y to direction
    m.apply_transform(trimesh.geometry.align_vectors([0,1,0],d))
    m.apply_translation(mid); m.visual.material=mat(color,em,.65,.35); m.metadata['name']=name; scene.add_geometry(m,node_name=name,geom_name=name)
def building(name, dims=(2.5,2.6,2.1), wall='wall', accent='pink', awning=False, rooftop='office'):
    s=trimesh.Scene(); w,h,d=dims; y0=h/2
    box(s,name+'_main_mass',(0,y0,0),(w,h,d),wall)
    # layered plinth and roof cap
    box(s,name+'_foundation',(0,.10,0),(w+.18,.20,d+.18),'metal')
    box(s,name+'_roof_cap',(0,h+.09,0),(w+.22,.18,d+.22),'metal')
    # front facade panels and windows (front = +Z)
    front=d/2+.035
    floors=max(1,int(h/.9))
    cols=max(2,int(w/.48))
    for floor in range(floors):
      yy=.48+floor*.82
      for i in range(cols):
        xx=-w/2+.28+i*(w-.56)/max(1,cols-1)
        box(s,f'{name}_window_{floor}_{i}',(xx,yy,front),(.27,.43,.055),'warm',1.1,0,.3)
        box(s,f'{name}_window_frame_{floor}_{i}',(xx,yy,front+.035),(.32,.49,.025),'cyan',.28,.5,.35)
    # entrance and side/back windows
    box(s,name+'_door',(0,.55,front+.055),(.48,.98,.09),'dark',.1,.4)
    for side in [-1,1]:
      x=side*(w/2+.035)
      for f in range(floors):
        for j in range(2): box(s,f'{name}_sidewin_{side}_{f}_{j}',(x,.5+f*.82,-d*.25+j*d*.5),(.05,.36,.30),'blue',.8,.1,.35)
    # back utility panels
    box(s,name+'_rear_service_panel',(0,h*.48,-front),(.8,.65,.06),'metal')
    for i in range(3): box(s,f'{name}_rear_vent_{i}',(-.65+i*.65,h*.76,-front-.04),(.28,.18,.08),'dark')
    # awning with striped fascia
    if awning:
      box(s,name+'_awning_canopy',(0,1.08,front+.32),(w*.9,.12,.72),accent,.15)
      for i in range(9):
        xx=-w*.42+i*w*.105
        box(s,f'{name}_awning_stripe_{i}',(xx,.99,front+.32),(w*.052,.26,.74),'white' if i%2 else accent,.15)
    # neon perimeter strips
    for yy in [.24,h-.12]: box(s,name+f'_neon_front_{yy}',(0,yy,front+.07),(w*.92,.035,.035),accent,2.4)
    # rooftop parapet, HVAC, pipes, aerials
    for x in [-w*.42,w*.42]:
      box(s,name+'_roof_rail_'+str(x),(x,h+.22,0),(.06,.18,d*.9),'yellow',.5)
    box(s,name+'_hvac',(w*.23,h+.34,-d*.18),(.62,.34,.52),'metal')
    for i in range(4): box(s,f'{name}_hvac_grille_{i}',(w*.23-.2+i*.13,h+.35,d*.10),(.045,.20,.025),'cyan',.45)
    cyl(s,name+'_roof_vent',( -w*.28,h+.43,-d*.2),.10,.48,'metal')
    cyl(s,name+'_antenna',(w*.38,h+.65,-d*.3),.025,.62,'pink',1.8)
    # sign fascia
    box(s,name+'_signboard',(0,h*.72,front+.10),(w*.78,.32,.09),'dark')
    box(s,name+'_sign_glow',(0,h*.72,front+.155),(w*.70,.22,.025),accent,1.8)
    # balcony/side ledge
    box(s,name+'_front_ledge',(0,1.48,front+.22),(w*.96,.10,.35),'metal')
    # decorative planters
    for x in [-w*.38,w*.38]:
      box(s,name+'_planter',(x,h+.23,d*.25),(.30,.16,.28),'metal')
      for k in range(3): sphere(s,f'{name}_leaf_{x}_{k}',(x+(k-1)*.08,h+.39,d*.25),.095,'green')
    return s

# six unique assets based on reference sheet
specs=[
 ('B1_left_corner_exchange',(2.55,2.65,2.15),'wall2','pink',True,'cafe'),
 ('B2_middle_left_office',(2.05,2.20,2.00),'wall','purple',True,'office'),
 ('B3_right_red_projects',(2.55,2.45,2.10),'redwall','red',True,'shop'),
 ('B4_portfolio_billboard',(2.25,2.05,1.85),'wall','cyan',False,'billboard'),
 ('B5_central_hub',(2.65,2.85,2.20),'wall2','pink',False,'hub'),
 ('B6_skill_lab',(2.10,2.40,1.90),'wall','yellow',False,'lab'),
]
assets={}
for n,d,w,a,awn,r in specs:
    sc=building(n,d,w,a,awn,r); assets[n]=sc; sc.export(OUT/f'{n}.glb')

city=trimesh.Scene()
def add_scene(src,offset,node):
    for name,g in src.geometry.items():
      cp=g.copy(); cp.apply_translation(offset); city.add_geometry(cp,node_name=f'{node}_{name}',geom_name=f'{node}_{name}')
# base platform and roads
box(city,'city_base',(0,-.20,0),(12,.42,9),'base')
box(city,'pavement_top',(0,.025,0),(11.75,.08,8.75),'concrete')
box(city,'horizontal_road',(0,.085,0),(11.5,.05,2.65),'asphalt')
box(city,'vertical_road',(0,.09,0),(2.65,.06,8.5),'asphalt')
# road dashed lines
for i in range(12): box(city,f'road_dash_{i}',(-5.1+i*.92,.12,0),(.42,.025,.065),'yellow')
for i in range(7): box(city,f'crosswalk_h_{i}',(-1.2+i*.4,.13,1.62),(.22,.025,.52),'white')
for i in range(7): box(city,f'crosswalk_v_{i}',(1.62,.13,-1.2+i*.4),(.52,.025,.22),'white')
# building placement around crossing
placements=[(-4.25,.12,-2.62),( -1.45,.12,-2.68),(4.20,.12,-2.60),(4.20,.12,2.55),(-4.15,.12,2.55),(1.45,.12,2.58)]
for (n,*_),pos in zip(specs,placements): add_scene(assets[n],np.array(pos),n)
# street lamp poles and lamps
for i,(x,z) in enumerate([(-5,1.65),(-3.0,1.85),(3.1,1.85),(5,1.55),(-5,-.9),(5,-.9)]):
    cyl(city,f'lamp_pole_{i}',(x,.95,z),.045,1.75,'metal')
    sphere(city,f'lamp_head_{i}',(x,1.88,z),.13,'warm',2.6)
# sign tower with separate boards
cyl(city,'central_sign_tower_pole',(-.10,2.1,1.35),.055,4.1,'metal')
for i,(y,label,accent,width) in enumerate([(3.55,'Neon Street','cyan',2.7),(2.90,'MOUBONI GHOSH','yellow',2.55),(2.25,'ABOUT • PROJECTS','pink',2.45)]):
    box(city,f'tower_sign_{i}',(-.10,y,1.42),(width,.43,.12),'dark')
    box(city,f'tower_sign_glow_{i}',(-.10,y,1.49),(width-.12,.31,.025),accent,2.5)
# bicycles (stylized wheel rings + frames)
for bi,x in enumerate([-1.35,-.75,-.15]):
    for wi,z in enumerate([2.85,3.50]):
      tor=trimesh.creation.torus(major_radius=.22,minor_radius=.025,major_sections=16,minor_sections=6); tor.apply_transform(trimesh.transformations.rotation_matrix(np.pi/2,[1,0,0])); tor.apply_translation((x+(-.32 if wi==0 else .32),.27,z)); tor.visual.material=mat('metal'); city.add_geometry(tor,node_name=f'bike_{bi}_wheel_{wi}')
    linebox(city,f'bike_{bi}_frame1',(x-.32,.27,2.85),(x,.50,3.17),.045,'yellow')
    linebox(city,f'bike_{bi}_frame2',(x,.50,3.17),(x+.32,.27,3.50),.045,'yellow')
# railing segments, bollards, utility cabinet, planters
for i in range(8):
    x=-4.5+i*1.25
    cyl(city,f'bollard_{i}',(x,.30,1.12),.055,.55,'yellow')
for z in [1.0,4.0]:
  for i in range(5): box(city,f'railing_{z}_{i}',(-4.6+i*.42,.48,z),(.06,.75,.06),'yellow')
box(city,'electric_utility_box',(3.25,.43,3.35),(.52,.72,.48),'yellow')
box(city,'utility_bolt',(3.25,.44,3.60),(.18,.22,.025),'dark')
# rooftop billboard frame on B4 area
box(city,'portfolio_billboard_frame',(4.45,3.35,-1.25),(2.0,1.25,.18),'metal')
box(city,'portfolio_billboard_screen',(4.45,3.35,-1.145),(1.82,1.06,.025),'purple',1.8)
# metadata
city.metadata={'project':'Mouboni Neon Street Portfolio','units':'meters','note':'Procedural modular 3D reconstruction; editable source generation script included.'}
city.export(OUT/'neon_street_city.glb')
print('Exported',len(assets),'individual buildings and complete city to',OUT)
