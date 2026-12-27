#!/usr/bin/env python3
"""Made-up phone scans of made-up rooms, in the shapes the apps export. No real scan ever goes in this repo.
   python3 make.py <out folder>   needs: pip install usd-core numpy pillow
Lengths below are in feet; the files are in meters, each turned and moved the way a phone's own starting point would."""
import sys,math,json,struct,io,shutil,tempfile
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from pxr import Gf,Sdf,Usd,UsdGeom,UsdUtils
OUT=Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/scans');OUT.mkdir(parents=True,exist_ok=True)
M=.3048
# corner list goes round the room; y runs down the plan
KITCHEN=dict(c=[(0,0),(14,0),(14,11.5),(0,11.5)],h=8.5,
  o=[('Window',0,3,3.5,2.67,7),('Door',3,2,2.67,0,6.83),('Opening',2,1,4,0,7)],
  p=[('Storage',9.25,1.04,5.5,2.08,0,3,0),('Storage',10,.54,8,1.08,4.6,7.4,0),('Refrigerator',12.6,3.6,2.8,2.5,0,5.8,90),('Stove',12.9,6.2,2.5,2.2,0,3,90),('Dishwasher',5.4,1.04,2,2.08,0,2.9,0),('Sink',9.25,1.04,2.5,1.6,2.6,3,0),('Table',4.5,7,4,2.6,0,2.5,0),('Chair',2,7,1.5,1.5,0,2.9,0)])
LROOM=dict(c=[(0,0),(18,0),(18,10),(11,10),(11,16),(0,16)],h=9,
  o=[('Window',0,2,4,2.5,7.5),('Window',1,3,3,2.5,7.5),('Door',4,1.5,3,0,6.83)],p=[('Sofa',3,8,7,3,0,2.8,90),('Fireplace',14,9.5,5,1,0,4.5,0),('Storage',9,1,3,1.5,0,6.5,0)])
def walls(R):
  c=R['c'];return [(c[i],c[(i+1)%len(c)]) for i in range(len(c))]
def boxes(R,th=0.0,out=0):
  """every labeled part: kind, wall no, center (x, y), length, thickness, z0, z1, angle (degrees, plan)"""
  L=[]
  for i,(a,b) in enumerate(walls(R)):
    l=math.dist(a,b);ang=math.degrees(math.atan2(b[1]-a[1],b[0]-a[0]));ux,uy=(b[0]-a[0])/l,(b[1]-a[1])/l;nx,ny=uy,-ux
    mx,my=(a[0]+b[0])/2+nx*th/2*out,(a[1]+b[1])/2+ny*th/2*out;L.append(('Wall',i,mx,my,l,th,0,R['h'],ang))
    for k,w,t,wd,z0,z1 in R['o']:
      if w==i:L.append((k,i,a[0]+ux*(t+wd/2)+nx*th/2*out,a[1]+uy*(t+wd/2)+ny*th/2*out,wd,th*1.05,z0,z1,ang))
  for k,x,y,w,d,z0,z1,r in R['p']:L.append((k,-1,x,y,w,d,z0,z1,r))
  return L
def world(x,y,z,yaw,off):
  """feet on the plan to meters in the phone's space (y up)"""
  a=math.radians(yaw);X=x*math.cos(a)-y*math.sin(a)+off[0];Y=x*math.sin(a)+y*math.cos(a)+off[1];return X*M,(z+off[2])*M,Y*M
F=[0,1,3,2,4,6,7,5,0,4,5,1,2,3,7,6,0,2,6,4,1,5,7,3]
def corners(l,h,d):return [(sx*l/2,sy*h/2,sz*d/2) for sx in(-1,1) for sy in(-1,1) for sz in(-1,1)]
def mesh(st,path,pts):
  m=UsdGeom.Mesh.Define(st,path);m.CreatePointsAttr([Gf.Vec3f(*p) for p in pts]);m.CreateFaceVertexCountsAttr([4]*6);m.CreateFaceVertexIndicesAttr(F);return m
def stage(p,root,upm=1.0):
  s=Usd.Stage.CreateNew(str(p));UsdGeom.SetStageUpAxis(s,UsdGeom.Tokens.y);UsdGeom.SetStageMetersPerUnit(s,upm);s.SetDefaultPrim(UsdGeom.Xform.Define(s,'/'+root).GetPrim());return s
def usdz(R,name,yaw=23,off=(-4,3,-4.6),baked=False,binary=False,k=1.0,labels=True):
  """Apple's two exports: boxes placed by a transform in files of their own (parametric), or points already in place (mesh)"""
  t=Path(tempfile.mkdtemp());g='Mesh_grp' if baked else 'Parametric_grp';s=stage(t/'Room.usda','Room');nm={};B=boxes(R,0.0 if not baked else .3,1)
  lab=(lambda n:n) if labels else (lambda n:'Geom_'+str(abs(hash(n))%99999))
  for q in('','/Arch_grp','/Object_grp'):UsdGeom.Xform.Define(s,f'/Room/{lab(g) if not labels else g}{q if labels else ""}')
  if labels:
    UsdGeom.Xform.Define(s,'/Room/Section_grp/kitchen0');e=UsdGeom.Xform.Define(s,'/Room/Section_grp/kitchen0/kitchen0_centerTop');e.AddTranslateOp().Set(Gf.Vec3d(*world(5*k,5*k,R['h'],yaw,off)))
  cnt={};per={}
  for kd,w,x,y,l,d,z0,z1,r in B:
    x,y,l,d,z0,z1=[v*k for v in(x,y,l,d,z0,z1)]
    if w>=0:
      n=per.get((w,kd),0);per[(w,kd)]=n+1;base=f'/Room/{g}/Arch_grp/Wall_{w}_grp';nn=f'Wall{w}' if kd=='Wall' else f'{kd}{n}'
    else:
      n=cnt.get(kd,0);cnt[kd]=n+1;base=f'/Room/{g}/Object_grp/{kd}_grp';nn=f'{kd}{n}'
    if not labels:base='/Room/'+lab(g);nn=lab(base+nn+str(w))
    a=math.radians(r+yaw);cx,cy,cz=world(x,y,(z0+z1)/2,yaw,off);pts=corners(l*M,(z1-z0)*M,max(d,0)*M);p=f'{base}/{nn}'
    if baked:
      q=[(cx+px*math.cos(a)-pz*math.sin(a),cy+py,cz+px*math.sin(a)+pz*math.cos(a)) for px,py,pz in pts];alone=kd=='Wall' and not any(o[1]==w for o in R['o']) or w<0 and sum(1 for o in R['p'] if o[0]==kd)==1
      mesh(s,base if alone and labels else p,q);continue
    x0=UsdGeom.Xform.Define(s,p);f=Path('assets/Parametric')/f'{Path(base).name}'/f'{nn}.usda';(t/f).parent.mkdir(parents=True,exist_ok=True);l2=stage(t/f,nn);mesh(l2,f'/{nn}/{nn}',pts);l2.Save();x0.GetPrim().GetReferences().AddReference('./'+f.as_posix())
    x0.AddTransformOp().Set(Gf.Matrix4d(math.cos(a),0,math.sin(a),0, 0,1,0,0, -math.sin(a),0,math.cos(a),0, cx,cy,cz,1))
  c=[world(px*k,py*k,0,yaw,off) for px,py in R['c']]
  if labels:
    m=UsdGeom.Mesh.Define(s,f'/Room/{g}/Floor_grp');m.CreatePointsAttr([Gf.Vec3f(*p) for p in c]);m.CreateFaceVertexCountsAttr([len(c)]);m.CreateFaceVertexIndicesAttr(list(range(len(c))))
  s.Save();root=t/'Room.usda'
  if binary:
    Usd.Stage.Open(str(root)).Export(str(t/'Flat.usdc'));root=t/'Flat.usdc'
  o=OUT/name;o.unlink(missing_ok=True);assert UsdUtils.CreateNewUsdzPackage(Sdf.AssetPath(str(root)),str(o));shutil.rmtree(t)
# ---------- glTF ----------
class Glb:
  def __init__(s):s.b=bytearray();s.j=dict(asset=dict(version='2.0',generator='made up'),scene=0,scenes=[dict(nodes=[0])],nodes=[dict(name='root',children=[])],meshes=[],accessors=[],bufferViews=[],materials=[])
  def view(s,d,**k):
    while len(s.b)%4:s.b.append(0)
    s.j['bufferViews'].append(dict(buffer=0,byteOffset=len(s.b),byteLength=len(d),**k));s.b+=d;return len(s.j['bufferViews'])-1
  def acc(s,a,t):
    a=np.asarray(a);ct={np.dtype('float32'):5126,np.dtype('uint32'):5125}[a.dtype];e=dict(bufferView=s.view(a.tobytes()),componentType=ct,count=len(a) if a.ndim>1 else a.size,type=t)
    if t=='VEC3':e['min']=a.min(0).tolist();e['max']=a.max(0).tolist()
    s.j['accessors'].append(e);return len(s.j['accessors'])-1
  def mesh(s,P,I,uv=None,mat=0,name=''):
    at=dict(POSITION=s.acc(np.asarray(P,'float32'),'VEC3'))
    if uv is not None:at['TEXCOORD_0']=s.acc(np.asarray(uv,'float32'),'VEC2')
    s.j['meshes'].append(dict(name=name,primitives=[dict(attributes=at,indices=s.acc(np.asarray(I,'uint32').ravel(),'SCALAR'),material=mat)]));return len(s.j['meshes'])-1
  def node(s,name,parent=0,**k):
    s.j['nodes'].append(dict(name=name,**k));i=len(s.j['nodes'])-1;s.j['nodes'][parent].setdefault('children',[]).append(i);return i
  def save(s,p):
    while len(s.b)%4:s.b.append(0)
    s.j['buffers']=[dict(byteLength=len(s.b))];j=json.dumps(s.j).encode();j+=b' '*(-len(j)%4);p.write_bytes(struct.pack('<4sII',b'glTF',2,20+len(j)+8+len(s.b))+struct.pack('<II',len(j),0x4E4F534A)+j+struct.pack('<II',len(s.b),0x004E4942)+bytes(s.b))
def polycam(R,name,yaw=-41,off=(2,-5,1)):
  """Polycam's labeled room, free glTF: walls 0.33 ft thick, cut where a door is, a joint at each corner"""
  g=Glb();g.j['materials']=[dict(name='wall',pbrMetallicRoughness=dict(baseColorFactor=[.8,.8,.8,1]))];top=g.node('Polycam');fl=g.node('Floor_0',top);G={}
  for k,p in(('Walls',fl),('Openings',fl),('Floors',fl),('Ceilings',fl),('Objects',fl)):G[k]=g.node(k,p)
  for k in('Doors','Windows'):G[k]=g.node(k,G['Openings'])
  for k in('Appliances','Fixtures','Furniture'):G[k]=g.node(k,G['Objects'])
  tri=[];[tri.extend([F[i],F[i+1],F[i+2],F[i],F[i+2],F[i+3]]) for i in range(0,24,4)];n={}
  def put(nm,par,x,y,l,d,z0,z1,r):
    a=math.radians(r+yaw);cx,cy,cz=world(x,y,(z0+z1)/2,yaw,off);g.node(nm,par,mesh=g.mesh([(cx+px*math.cos(a)-pz*math.sin(a),cy+py,cz+px*math.sin(a)+pz*math.cos(a)) for px,py,pz in corners(l*M,(z1-z0)*M,d*M)],tri,name=nm))
  def num(k):n[k]=n.get(k,-1)+1;return f'{k}_{n[k]}'
  T=.33
  for i,(a,b) in enumerate(walls(R)):
    l=math.dist(a,b);r=math.degrees(math.atan2(b[1]-a[1],b[0]-a[0]));ux,uy=(b[0]-a[0])/l,(b[1]-a[1])/l;nx,ny=uy,-ux;at=lambda t:(a[0]+ux*t+nx*T/2,a[1]+uy*t+ny*T/2);cut=sorted((t,t+w,z1) for k,wi,t,w,z0,z1 in R['o'] if wi==i and k!='Window');t=0
    for c0,c1,z1 in cut+[(l,l,0)]:
      if c0-t>.02:put(num('Wall'),G['Walls'],*at((t+c0)/2),c0-t,T,0,R['h'],r)
      if c1>c0:put(num('Wall'),G['Walls'],*at((c0+c1)/2),c1-c0,T,z1,R['h'],r)
      t=c1
    put(f'wall_joint_{i}',G['Walls'],a[0]+nx*T/2,a[1]+ny*T/2,T,T,0,R['h'],r)
    for k,wi,t,w,z0,z1 in R['o']:
      if wi==i:put(num(k),G['Windows' if k=='Window' else 'Doors' if k=='Door' else 'Openings'],*at(t+w/2),w,T*1.1,z0,z1,r)
  PC={'Storage':('Furniture','storage_cabinet_mid1'),'Refrigerator':('Appliances','refrigerator'),'Stove':('Appliances','stove'),'Dishwasher':('Appliances','dishwasher'),'Sink':('Fixtures','sink'),'Table':('Furniture','table_dining_rect'),'Chair':('Furniture','chair_dining'),'Sofa':('Furniture','sofa_rect'),'Fireplace':('Fixtures','fireplace')}
  for k,x,y,w,d,z0,z1,r in R['p']:
    G2,nm=PC[k];put(num(nm),G[G2],x,y,w,d,z0,z1,r)
  P=[world(x,y,0,yaw,off) for x,y in R['c']];g.node('Floor_Kitchen',G['Floors'],mesh=g.mesh(P,[v for t in range(1,len(P)-1) for v in(0,t,t+1)],name='Floor_Kitchen'));P=[world(x,y,R['h'],yaw,off) for x,y in R['c']];g.node('Ceiling_Kitchen',G['Ceilings'],mesh=g.mesh(P,[v for t in range(1,len(P)-1) for v in(0,t,t+1)],name='Ceiling'))
  g.save(OUT/name)
def photo(R,name,yaw=112,off=(9,-7,2.2),step=.22,k=1.0,noise=.02,tex=2048,flip=False,seed=3,extra=True):
  """a photo scan: one bumpy skin over everything the phone saw, one picture, holes where it saw nothing or glass"""
  rng=np.random.default_rng(seed);im=Image.new('RGB',(tex,tex),'#777');dr=ImageDraw.Draw(im);S=[];h=R['h']
  def quad(o,u,v,col,kind='',hole=None):S.append((np.array(o,float),np.array(u,float),np.array(v,float),col,kind,hole or []))
  c=R['c'];pal=['#c9b79a','#b9c4b0','#c7a9a0','#a9b6c6','#c9c19a','#bfb0c9'];X=[p[0] for p in c];Y=[p[1] for p in c]
  for i,(a,b) in enumerate(walls(R)):
    l=math.dist(a,b);H=[(t/l,(t+w)/l,z0/h,z1/h) for kk,wi,t,w,z0,z1 in R['o'] if wi==i];quad((a[0],a[1],0),(b[0]-a[0],b[1]-a[1],0),(0,0,h),pal[i%6],'wall%d'%i,H)
  quad((min(X),max(Y),0),(max(X)-min(X),0,0),(0,min(Y)-max(Y),0),'#9b6b42','floor');quad((min(X),min(Y),h),(max(X)-min(X),0,0),(0,max(Y)-min(Y),0),'#eceae4','ceil')
  cc={'Storage':'#35506b','Refrigerator':'#c4c8cc','Stove':'#3a3a3c','Dishwasher':'#b9bcc0','Sink':'#8e9499','Table':'#7a4e2e','Chair':'#5a3a24','Sofa':'#6f7782','Fireplace':'#8a4a3a'}
  for kk,x,y,w,d,z0,z1,r in R['p']:
    a=math.radians(r);U=np.array([math.cos(a),math.sin(a),0]);V=np.array([-math.sin(a),math.cos(a),0]);C=np.array([x,y,0]);q=[C-U*w/2-V*d/2,C+U*w/2-V*d/2,C+U*w/2+V*d/2,C-U*w/2+V*d/2]
    for i in range(4):
      A,B=q[i],q[(i+1)%4];quad((B[0],B[1],z0),A-B,(0,0,z1-z0),cc[kk],kk)
    quad((q[3][0],q[3][1],z1),U*w,-V*d,cc[kk],kk+'top')
    if z0>1:quad((q[0][0],q[0][1],z0),U*w,V*d,cc[kk],kk)
  if extra:
    for (x,y,r) in[(7,6,.35)]:quad((x,y,2.5),(r,0,0),(0,0,.8),'#a02818','kettle')
  n=math.ceil(math.sqrt(len(S)));cell=tex//n;P=[];T=[];I=[];base=0
  for s,(o,u,v,col,kind,holes) in enumerate(S):
    cx,cy=(s%n)*cell,(s//n)*cell;dr.rectangle([cx,cy,cx+cell-1,cy+cell-1],fill=col);rgb=tuple(int(col[i:i+2],16) for i in(1,3,5))
    if kind=='floor':
      for j in range(0,cell,max(6,cell//14)):dr.line([cx+j,cy,cx+j,cy+cell-1],fill=tuple(int(x*.7) for x in rgb),width=2)
    elif kind.startswith('wall'):dr.text((cx+cell*.42,cy+cell*.4),kind[-1],fill='#222');dr.rectangle([cx,cy+int(cell*.95),cx+cell-1,cy+cell-1],fill='#f2efe9')
    else:dr.rectangle([cx+6,cy+6,cx+cell-7,cy+cell-7],outline=tuple(int(x*.6) for x in rgb),width=3)
    lu,lv=np.linalg.norm(u),np.linalg.norm(v);a,b=max(1,round(lu/step)),max(1,round(lv/step));gu,gv=np.meshgrid(np.linspace(0,1,a+1),np.linspace(0,1,b+1));p=o+gu[...,None]*u+gv[...,None]*v;p=p+rng.normal(0,noise,p.shape);m=3/cell
    uv=np.stack([(cx+cell*(m+gu*(1-2*m)))/tex,(cy+cell*(1-m-gv*(1-2*m)))/tex],-1);P.append(p.reshape(-1,3));T.append(uv.reshape(-1,2));ii,jj=np.meshgrid(np.arange(a),np.arange(b));q0=(jj*(a+1)+ii);fu,fv=(ii+.5)/a,(jj+.5)/b;keep=np.ones_like(q0,bool)
    for h0,h1,v0,v1 in holes:keep&=~((fu>h0)&(fu<h1)&(fv>v0)&(fv<v1))
    if kind=='floor' and len(R['c'])>4:
      wx,wy=min(X)+fu*(max(X)-min(X)),max(Y)-fv*(max(Y)-min(Y));keep&=~((wx>R['c'][3][0])&(wy>R['c'][3][1]))
    if kind=='ceil' and len(R['c'])>4:
      wx,wy=min(X)+fu*(max(X)-min(X)),min(Y)+fv*(max(Y)-min(Y));keep&=~((wx>R['c'][3][0])&(wy>R['c'][3][1]))
    keep&=~((np.hypot((ii-rng.integers(0,a+1)),(jj-rng.integers(0,b+1)))<rng.uniform(0,.06)*max(a,b)));q0=q0[keep]
    I.append(np.stack([q0,q0+1,q0+a+2,q0,q0+a+2,q0+a+1],-1).reshape(-1,3)+base);base+=(a+1)*(b+1)
  P=np.concatenate(P)*k;W=np.array([world(1,0,0,yaw,(0,0,0)),world(0,1,0,yaw,(0,0,0)),world(0,0,1,yaw,(0,0,0))]);O=np.array(world(0,0,0,yaw,off));P=P@W+O;I=np.concatenate(I)[:,[0,2,1]]
  g=Glb();b=io.BytesIO();im.save(b,'JPEG',quality=88);v=g.view(b.getvalue());g.j['images']=[dict(bufferView=v,mimeType='image/jpeg')];g.j['samplers']=[{}];g.j['textures']=[dict(source=0,sampler=0)];g.j['materials']=[dict(name='scan',pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicFactor=0))]
  # turning the plan's y into the phone's z mirrors each triangle, so it is wound the other way
  g.node('mesh_0',0,mesh=g.mesh(P,I if flip else I[:,[0,2,1]],np.concatenate(T)));g.save(OUT/name);print(name,len(I),'triangles')
if __name__=='__main__':
  usdz(KITCHEN,'kitchen.usdz');usdz(KITCHEN,'kitchen-mesh.usdz',yaw=-67,baked=True,binary=True);usdz(KITCHEN,'kitchen-off.usdz',k=(168+2)/168);usdz(LROOM,'lroom.usdz',yaw=8,binary=True);usdz(KITCHEN,'nolabels.usdz',labels=False)
  polycam(KITCHEN,'kitchen-polycam.glb');polycam(LROOM,'lroom-polycam.glb')
  photo(KITCHEN,'kitchen-photo.glb');photo(LROOM,'lroom-photo.glb',yaw=-150);photo(KITCHEN,'kitchen-flip.glb',flip=True);photo(KITCHEN,'kitchen-big.glb',step=.028,noise=.008,tex=8192)
  b=(OUT/'kitchen-photo.glb').read_bytes();(OUT/'cut.glb').write_bytes(b[:len(b)//2]);b=(OUT/'kitchen.usdz').read_bytes();(OUT/'cut.usdz').write_bytes(b[:len(b)//2]);(OUT/'web.usdz').write_text('<?xml version="1.0"?><html><title>503</title></html>');(OUT/'notes.usdz').write_text('hello');(OUT/'empty.glb').write_bytes(b'')
