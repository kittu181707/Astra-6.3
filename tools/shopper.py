"""Offline joint fitting for the CC0 MakeHuman source assets.
Run from the source art directory. Only the posed, clothed meshes ship.
"""
from pathlib import Path as P
from collections import defaultdict
import numpy as np, json, os

def obj(name):
 v=[];t=[];g='';fs=defaultdict(list)
 for line in P(name+'.obj').read_text(encoding='utf-8-sig').splitlines():
  a=line.strip().split()
  if not a:continue
  if a[0]=='v':v.append([float(x) for x in a[1:4]])
  if a[0]=='vt':t.append([float(x) for x in a[1:3]])
  if a[0]=='g':g=a[1]
  if a[0]=='f':
   f=[(int(i.split('/')[0])-1,int(i.split('/')[1])-1) for i in a[1:]]
   for j in range(1,len(f)-1):fs[g].append([f[0],f[j],f[j+1]])
 return np.array(v),np.array(t),{k:np.array(v) for k,v in fs.items()}
v,uv,groups=obj('base')
for key,gain in [('caucasian-female-young',1)]:
 for r in P(key+'.target').read_text().splitlines():
  if r.startswith('#') or not r.strip():continue
  a=r.split();v[int(a[0])]+=np.asarray(a[1:],float)*gain
def point(s):
 return v[np.unique(groups['joint-'+s][:,:,0])].mean(axis=0)
def fit(name):
 raw,t,f=obj(name)
 scales=np.ones(3)
 data=P(name+'.mhclo').read_text().splitlines()
 for i,row in enumerate(data):
  a=row.split()
  if not a:continue
  if a[0] in ['x_scale','y_scale','z_scale']:
   k='xyz'.index(a[0][0]);scales[k]=abs(v[int(a[1]),k]-v[int(a[2]),k])/float(a[3])
  if a[0]=='verts':break
 bind=[]
 for line in data[i+1:]:
  a=line.strip().split()
  if not a:continue
  if a[0] in ['vertexboneweights_file','material']:continue
  if not a[0].isnumeric():break
  bind.append([float(j) for j in a] if len(a)>1 else [int(a[0])]*3+[1,0,0,0,0,0])
 bind=np.array(bind);assert len(raw)==len(bind),(name,len(raw),len(bind))
 src=bind[:,:3].astype(int);fac=bind[:,3:6,None]
 local=(v[src]*fac).sum(1)+bind[:,6:9]*scales
 return local,t,np.concatenate(list(f.values())),src,fac

cloth=fit('male_casualsuit05')
shoe=fit('shoes05')
hair=fit('ponytail01')

import gzip,sys
from scipy.spatial.transform import Rotation
from scipy.spatial import cKDTree
S=.108
origin=point('l-upper-leg')*np.array([0,1,1])
def metre(x):return (x-origin)*S
def unit(d):return d/np.linalg.norm(d)
def turn(a,b):
 a,b=unit(a),unit(b)
 x,y,z=np.cross(a,b)
 k=np.array([[0,-z,y],[z,0,-x],[-y,x,0]])
 return np.eye(3)+k+k@k/(1+a@b)
def rx(d):return Rotation.from_euler('x',d,degrees=True).as_matrix()
def solve(start,end,L1,L2,bend):
 delta=end-start
 D=np.linalg.norm(delta)
 direction=delta/D
 along=(L1**2+D**2-L2**2)/(2*D)
 assert 0<along<L1 and L1+L2>D,(L1,L2,D)
 across=unit(bend-direction*(bend@direction))
 return start+direction*along+across*(L1**2-along**2)**.5

# 15 joint reduction of the deform rig. Fit a continuous garment with blended weights,
# keeping the shoe soles parallel to the step and the grips wrapped around the bar.
weights=np.zeros((len(v),15))
for k,b in json.load(open('default_weights.mhw'))['weights'].items():
 side=6 if k.endswith('.L') else 0
 j=2
 if k.startswith(('root','pelvis','spine05','spine04')):j=0
 elif k.startswith(('spine','clavicle','shoulder','breast','neck')):j=1
 elif k.startswith('upperleg'):j=3+side
 elif k.startswith('lowerleg'):j=4+side
 elif k.startswith(('foot','toe')):j=5+side
 elif k.startswith('upperarm'):j=6+side
 elif k.startswith('lowerarm'):j=7+side
 elif k.startswith(('wrist','metacarpal','finger')):j=8+side
 for ix,w in b:weights[ix,j]+=w
weights/=np.maximum(weights.sum(1,keepdims=True),1e-6)
joint=np.repeat(np.eye(3)[None,:,:],15,axis=0)
tr=np.zeros((15,3))
hipCenter=np.array([0,.994,-1.154])
joint[0]=rx(10);joint[1]=rx(32)
tr[0]=hipCenter;tr[1]=hipCenter
neck=metre(point('neck'))
joint[2]=rx(6)
tr[2]=hipCenter+joint[1]@neck-joint[2]@neck
for name,j,side in [('r-',3,-1),('l-',9,1)]:
 hip,knee,ankle,shoulder,elbow,wrist,palm=[metre(point(name+n)) for n in ('upper-leg','knee','ankle','shoulder','elbow','hand','finger-3-1')]
 H=hipCenter+joint[0]@hip
 A=np.array([side*.177,.191+(point(name+'ankle')[1]-shoe[0][:,1].min())*S,-1.03+side*.041])
 K=solve(H,A,np.linalg.norm(knee-hip),np.linalg.norm(ankle-knee),np.array([side*.30,0,1.]))
 joint[j]=turn(knee-hip,K-H)
 joint[j+1]=turn(ankle-knee,A-K)
 tr[j]=H-joint[j]@hip;tr[j+1]=K-joint[j+1]@knee;tr[j+2]=A-ankle
 B=hipCenter+joint[1]@shoulder
 W=np.array([side*.286,1.132,-.69])
 E=solve(B,W,np.linalg.norm(elbow-shoulder),np.linalg.norm(wrist-elbow),np.array([side*.52,-.8,-1.]))
 joint[j+3]=turn(elbow-shoulder,E-B)
 joint[j+4]=turn(joint[j+3]@(wrist-elbow),W-E)@joint[j+3]
 tr[j+3]=B-joint[j+3]@shoulder;tr[j+4]=E-joint[j+4]@elbow
 joint[j+5]=turn(joint[j+4]@(palm-wrist),np.array([0,-.015,.089]))@joint[j+4]
 tr[j+5]=W-joint[j+5]@wrist
 print(name,"shoulder elbow wrist", B.round(3), E.round(3), W,"foot",A.round(3))

def deform(x,w):
 # Rotate the asset forward axis from +Z to -Z.
 a=np.einsum('ij,jab,ib->ia',w,joint,metre(x))+w@tr
 return a*np.array([-1,1,-1])

def fitted(item):
 x,t,fs,src,fac=item
 w=(weights[src]*fac).sum(1)
 fix=w.sum(1)<.4
 if np.any(fix):
  w[fix]=weights[cKDTree(v[:13380]).query(x[fix])[1]]
 w=w/np.maximum(w.sum(1,keepdims=True),1.e-6)
 return deform(x,w)
pieces=[]
def output(kind,p,t,fs):
 f=fs[:,:,0]
 normals=np.zeros_like(p)
 facen=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]])
 for j in range(3):np.add.at(normals,f[:,j],facen)
 normals/=np.maximum(np.linalg.norm(normals,axis=1,keepdims=True),1e-6)
 pts,ix=np.unique(fs.reshape(-1,2),axis=0,return_inverse=True)
 vs,ts=pts.T
 tex=t[ts].copy();tex[:,1]=1.-tex[:,1]
 a=np.hstack((p[vs],normals[vs],tex))
 assert np.isfinite(a).all()
 print(kind,len(vs),len(f),'bounds',p[vs].min(0).round(3),p[vs].max(0).round(3))
 pieces.append([kind,a.round(5).tolist(),ix.flatten().tolist()])
# Separate material groups only after fitting the garment.
x,t,fs,_,_=cloth
q=fitted(cloth)
denim=(t[fs[:,:,1]].mean(1)[:,0]<.612)&(t[fs[:,:,1]].mean(1)[:,1]<.445)
output("denim",q,t,fs[denim])
output("coat",q,t,fs[~denim])
x,t,fs,_,_=shoe
sh=metre(x)
for side,j in [(-1,5),(1,11)]:
 ok=x[:,0]*side>0
 sh[ok]+=tr[j]
output("runners",sh*np.array([-1,1,-1]),t,fs)
x,t,fs,_,_=hair
output("ponytail",(metre(x)@joint[2].T+tr[2])*np.array([-1,1,-1]),t,fs)
faces=groups['body']
center=v[faces[:,:,0]].mean(1)
p=deform(v,weights)
head=(center[:,1]>point('neck')[1]-.37)&(abs(center[:,0])<1.18)
output("face",p,uv,faces[head])
# Work gloves. Curl the last knuckles down and back, knuckles on top of the handle.
hand=(center[:,1]<2.12)&(abs(center[:,0])>3.94)
d=np.maximum(0.,-.61-p[:,2])
p[:,1]-=np.minimum(.078,d*.77)
p[:,2]+=np.maximum(0.,d-.026)*1.56
output("gloves",p,uv,faces[hand])
file=P(__file__).resolve().parent.parent/'art'/'rider.json.gz'
file.parent.mkdir(parents=True,exist_ok=True)
file.write_bytes(gzip.compress(json.dumps(pieces,separators=(',',':')).encode(),compresslevel=9,mtime=0))
