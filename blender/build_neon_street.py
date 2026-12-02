"""Blender-native editable source generator for Mouboni Neon Street.
Run from Blender: blender -b -P blender/build_neon_street.py
Creates /output/neon_street_master.blend and /public/models/neon_street_city_blender.glb
"""
import bpy, math, os
from mathutils import Vector
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'output'; OUT.mkdir(exist_ok=True)
MODELS=ROOT/'public'/'models'; MODELS.mkdir(parents=True,exist_ok=True)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
for c in list(bpy.data.collections):
    if c.name != 'Collection': bpy.data.collections.remove(c)

def material(name,color,emission=0,metal=.15,rough=.5):
    m=bpy.data.materials.get(name) or bpy.data.materials.new(name); m.diffuse_color=(*color,1); m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF'); bs.inputs['Base Color'].default_value=(*color,1); bs.inputs['Metallic'].default_value=metal; bs.inputs['Roughness'].default_value=rough
    if emission:
      bs.inputs['Emission Color'].default_value=(*color,1); bs.inputs['Emission Strength'].default_value=emission
    return m
C={
'base':(.035,.035,.065),'concrete':(.20,.18,.25),'asphalt':(.045,.05,.07),'wall':(.16,.12,.22),'wall2':(.22,.10,.22),'redwall':(.30,.07,.08),'metal':(.08,.09,.14),'glass':(.02,.15,.20),'cyan':(.02,.95,.92),'pink':(.95,.04,.65),'yellow':(1,.72,.02),'red':(1,.07,.05),'purple':(.45,.15,1),'warm':(1,.52,.18),'white':(.9,.83,.73),'dark':(.015,.018,.03),'green':(.08,.35,.15),'blue':(.10,.55,.9)}
M={k:material(k,v,2.0 if k in ['cyan','pink','yellow','red','purple'] else (1 if k=='warm' else 0),.55 if k=='metal' else .12) for k,v in C.items()}
def move_to_collection(obj,col):
    for cc in list(obj.users_collection): cc.objects.unlink(obj)
    col.objects.link(obj)
def cube(name,loc,dim,mat,col,bev=.025):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); o=bpy.context.object; o.name=name; o.dimensions=dim; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); o.data.materials.append(M[mat]); move_to_collection(o,col)
    if bev:
      mod=o.modifiers.new('Soft manufactured edges','BEVEL'); mod.width=bev; mod.segments=2
      o.modifiers.new('Weighted corner normals','WEIGHTED_NORMAL')
    return o
def cyl(name,loc,r,depth,mat,col,verts=16):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=loc); o=bpy.context.object; o.name=name; o.data.materials.append(M[mat]); move_to_collection(o,col); return o
def sphere(name,loc,r,mat,col):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8,radius=r,location=loc); o=bpy.context.object; o.name=name; o.data.materials.append(M[mat]); move_to_collection(o,col); return o
def building(name,loc,dims,wall,accent,awning=False):
    col=bpy.data.collections.new(name); bpy.context.scene.collection.children.link(col); w,h,d=dims; x,y,z=loc
    cube(name+'_body',(x,y+h/2,z),(w,h,d),wall,col)
    cube(name+'_plinth',(x,y+.10,z),(w+.18,.20,d+.18),'metal',col)
    cube(name+'_roof_cap',(x,y+h+.09,z),(w+.22,.18,d+.22),'metal',col)
    front=z+d/2+.035; floors=max(1,int(h/.9)); cols=max(2,int(w/.48))
    for f in range(floors):
      yy=y+.48+f*.82
      for i in range(cols):
        xx=x-w/2+.28+i*(w-.56)/max(1,cols-1)
        cube(f'{name}_window_{f}_{i}',(xx,yy,front),(.27,.43,.055),'warm',col,.008)
        cube(f'{name}_frame_{f}_{i}',(xx,yy,front+.035),(.32,.49,.025),'cyan',col,.008)
    cube(name+'_door',(x,y+.55,front+.055),(.48,.98,.09),'dark',col,.012)
    for side in [-1,1]:
      xx=x+side*(w/2+.035)
      for f in range(floors):
        for j in range(2): cube(f'{name}_sidewin_{side}_{f}_{j}',(xx,y+.5+f*.82,z-d*.25+j*d*.5),(.05,.36,.30),'blue',col,.006)
    cube(name+'_rear_panel',(x,y+h*.48,-(0)+z-d/2-.035),(.8,.65,.06),'metal',col)
    for yy in [.24,h-.12]: cube(name+f'_neon_{yy}',(x,y+yy,front+.07),(w*.92,.035,.035),accent,col,.005)
    if awning:
      cube(name+'_awning',(x,y+1.08,front+.32),(w*.9,.12,.72),accent,col)
      for i in range(9): cube(f'{name}_awning_stripe_{i}',(x-w*.42+i*w*.105,y+.99,front+.32),(w*.052,.26,.74),'white' if i%2 else accent,col,.004)
    cube(name+'_signboard',(x,y+h*.72,front+.10),(w*.78,.32,.09),'dark',col)
    cube(name+'_sign_emission',(x,y+h*.72,front+.155),(w*.70,.22,.025),accent,col,.005)
    cube(name+'_ledge',(x,y+1.48,front+.22),(w*.96,.10,.35),'metal',col)
    for xx in [x-w*.42,x+w*.42]: cube(name+'_roof_rail',(xx,y+h+.22,z),(.06,.18,d*.9),'yellow',col)
    cube(name+'_hvac',(x+w*.23,y+h+.34,z-d*.18),(.62,.34,.52),'metal',col)
    for i in range(4): cube(name+f'_grille_{i}',(x+w*.23-.2+i*.13,y+h+.35,z+d*.10),(.045,.20,.025),'cyan',col,.004)
    cyl(name+'_vent',(x-w*.28,y+h+.43,z-d*.2),.10,.48,'metal',col)
    cyl(name+'_antenna',(x+w*.38,y+h+.65,z-d*.3),.025,.62,'pink',col,12)
    for xx in [x-w*.38,x+w*.38]:
      cube(name+'_planter',(xx,y+h+.23,z+d*.25),(.30,.16,.28),'metal',col)
      for k in range(3): sphere(name+'_leaf',(xx+(k-1)*.08,y+h+.39,z+d*.25),.095,'green',col)
    return col
# Foundation collection
base=bpy.data.collections.new('00_CITY_FOUNDATION'); bpy.context.scene.collection.children.link(base)
cube('City_Base',(0,-.20,0),(12,.42,9),'base',base,.10); cube('Pavement_Top',(0,.025,0),(11.75,.08,8.75),'concrete',base,.05)
cube('Horizontal_Road',(0,.085,0),(11.5,.05,2.65),'asphalt',base,.01); cube('Vertical_Road',(0,.09,0),(2.65,.06,8.5),'asphalt',base,.01)
for i in range(12): cube(f'Road_Dash_{i}',(-5.1+i*.92,.12,0),(.42,.025,.065),'yellow',base,.002)
for i in range(7): cube(f'Crosswalk_{i}',(-1.2+i*.4,.13,1.62),(.22,.025,.52),'white',base,.002)
# Individual building collections
building_cols=[]
building_cols.append(building('B1_Left_Corner_Exchange',(-4.25,.12,-2.62),(2.55,2.65,2.15),'wall2','pink',True))
building_cols.append(building('B2_Middle_Left_Office',(-1.45,.12,-2.68),(2.05,2.20,2.00),'wall','purple',True))
building_cols.append(building('B3_Right_Red_Projects',(4.20,.12,-2.60),(2.55,2.45,2.10),'redwall','red',True))
building_cols.append(building('B4_Portfolio_Billboard',(4.20,.12,2.55),(2.25,2.05,1.85),'wall','cyan',False))
building_cols.append(building('B5_Central_Hub',(-4.15,.12,2.55),(2.65,2.85,2.20),'wall2','pink',False))
building_cols.append(building('B6_Skill_Lab',(1.45,.12,2.58),(2.10,2.40,1.90),'wall','yellow',False))
# Streets & props collection
props=bpy.data.collections.new('08_STREET_PROPS'); bpy.context.scene.collection.children.link(props)
for i,(x,z) in enumerate([(-5,1.65),(-3,1.85),(3.1,1.85),(5,1.55),(-5,-.9),(5,-.9)]):
    cyl(f'StreetLamp_Pole_{i}',(x,1,z),.045,1.75,'metal',props); sphere(f'StreetLamp_Glow_{i}',(x,1.88,z),.13,'warm',props)
for i in range(8): cyl(f'Bollard_{i}',(-4.5+i*1.25,.30,1.12),.055,.55,'yellow',props)
cube('Electrical_Utility_Box',(3.25,.43,3.35),(.52,.72,.48),'yellow',props)
# central signage tower
signs=bpy.data.collections.new('09_CENTRAL_SIGN_TOWER'); bpy.context.scene.collection.children.link(signs)
cyl('Central_Sign_Pole',(-.1,2.1,1.35),.055,4.1,'metal',signs)
for i,(yy,accent,width) in enumerate([(3.55,'cyan',2.7),(2.9,'yellow',2.55),(2.25,'pink',2.45)]):
  cube(f'Sign_Board_{i}',(-.1,yy,1.42),(width,.43,.12),'dark',signs); cube(f'Sign_Glow_{i}',(-.1,yy,1.49),(width-.12,.31,.025),accent,signs,.005)
# save editable master and export complete scene
bpy.ops.wm.save_as_mainfile(filepath=str(OUT/'neon_street_master.blend'))
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=str(MODELS/'neon_street_city_blender.glb'),export_format='GLB',use_selection=False)
for col in building_cols:
    bpy.ops.object.select_all(action='DESELECT')
    for obj in col.objects: obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(MODELS/(col.name.lower()+'.glb')),export_format='GLB',use_selection=True)
print('Saved Blender master:',OUT/'neon_street_master.blend')
