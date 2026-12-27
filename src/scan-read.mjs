/* Shot Plot, Step 9: reads a phone scan of a room. Runs in a Worker, built into ../scan-read.js (see README.md here).
   In:  {id, op:'read', buf, name, max} · {id, op:'align', photo, room}
   Out: {id, ok, ...} or {id, err}. Everything comes back in feet, the floor at 0, x across the plan, y down the plan, z up.
   A room scan (labeled walls, doors, windows, cabinets) gives els; any scan gives mesh. Nothing here talks to a server. */
import {USDAParser} from 'three/examples/jsm/loaders/usd/USDAParser.js';
import {USDCParser} from 'three/examples/jsm/loaders/usd/USDCParser.js';
import {unzipSync} from 'three/examples/jsm/libs/fflate.module.js';
import {MeshoptDecoder} from 'meshoptimizer/decoder';
import {MeshoptSimplifier} from 'meshoptimizer/simplifier';

const FT=3.280839895;
/* ---------- 4 × 4 matrices, column order as in glTF ---------- */
const ID=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
const mul=(a,b)=>{const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;};
const at=(m,x,y,z)=>[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];
const det3=m=>m[0]*(m[5]*m[10]-m[9]*m[6])-m[4]*(m[1]*m[10]-m[9]*m[2])+m[8]*(m[1]*m[6]-m[5]*m[2]);
const trs=(t,q,s)=>{const [x,y,z,w]=q,[a,b,c]=s;return [(1-2*(y*y+z*z))*a,2*(x*y+z*w)*a,2*(x*z-y*w)*a,0,2*(x*y-z*w)*b,(1-2*(x*x+z*z))*b,2*(y*z+x*w)*b,0,2*(x*z+y*w)*c,2*(y*z-x*w)*c,(1-2*(x*x+y*y))*c,0,t[0],t[1],t[2],1];};
const axisQ=(ax,deg)=>{const a=deg*Math.PI/360,s=Math.sin(a);return [ax===0?s:0,ax===1?s:0,ax===2?s:0,Math.cos(a)];};
const rotM=(ax,deg)=>trs([0,0,0],axisQ(ax,deg),[1,1,1]);
class ScanError extends Error{constructor(code){super(code);this.code=code;}}
const txt=b=>new TextDecoder().decode(b);

/* ---------- USD: walks the tree through its references. Out: parts [{path, m, pts, tris}] and marks [{path, at}] ---------- */
function usdLayers(files){const L=new Map();const get=n=>{if(L.has(n))return L.get(n);const b=files[n];let d=null;let bin=false;if(b){try{bin=txt(b.subarray(0,8))==='PXR-USDC';d=bin?new USDCParser().parseData(b.slice().buffer):new USDAParser().parseData(txt(b).replace(/^([ \t]*(?:def|over)\b[^\n(]*)\(([^\n]*)\)[ \t]*\{[ \t]*\}[ \t]*$/gm,'$1(\n$2\n)\n{\n}').replace(/\{[ \t]*\}/g,'{\n}'));}catch(e){d=null;}}const S=d&&d.specsByPath,o=S?{S,g:p=>S instanceof Map?S.get(p):S[p]}:null;if(o){const root=(o.g('/')||{}).fields||{};o.f=root;o.bin=bin;/* children, whether the file lists them or not */o.kids=new Map();for(const p of S instanceof Map?S.keys():Object.keys(S)){if(p==='/'||/[.{]/.test(p.slice(p.lastIndexOf('/'))))continue;const i=p.lastIndexOf('/'),u=i>0?p.slice(0,i):'/';if(!o.kids.has(u))o.kids.set(u,[]);o.kids.get(u).push(p.slice(i+1));}}L.set(n,o);return o;};return get;}
const resolve=(base,rel)=>{const p=(base.includes('/')?base.slice(0,base.lastIndexOf('/')+1):'')+rel.replace(/^\.\//,'');const o=[];p.split('/').forEach(s=>{if(s==='..')o.pop();else if(s&&s!=='.')o.push(s);});return o.join('/');};
function refsOf(f){const out=[];const add=r=>{if(!r)return;if(Array.isArray(r)){r.forEach(add);return;}if(typeof r==='string'){const m=/^@([^@]*)@(?:<([^>]*)>)?/.exec(r.trim())||(/^<([^>]*)>/.exec(r.trim())?[0,'',RegExp.$1]:null);if(m)out.push({a:m[1],p:m[2]||''});else if(/\.usd[acz]?$/i.test(r))out.push({a:r,p:''});return;}if(typeof r==='object'){if('assetPath'in r||'primPath'in r){out.push({a:r.assetPath||'',p:r.primPath||''});return;}['explicitItems','prependedItems','addedItems','appendedItems','items'].forEach(k=>add(r[k]));}};add(f.references);add(f.payload);return out;}
function readUsd(files,rootName){const layer=usdLayers(files),parts=[],marks=[],R=layer(rootName);if(!R)throw new ScanError('read');const unit=+R.f.metersPerUnit>0?+R.f.metersPerUnit:.01,up=String(R.f.upAxis||'Y').toUpperCase();
  const base=mul(up==='Z'?rotM(0,-90):ID(),[unit,0,0,0,0,unit,0,0,0,0,unit,0,0,0,0,1]);let n=0;
  const val=(src,k)=>{for(const {l,p} of src){const s=l.g(p+'.'+k);if(s&&s.fields){if(s.fields.default!==undefined)return s.fields.default;const t=s.fields.timeSamples;if(t){const v=t.values||Object.values(t);if(v&&v.length)return v[0];}}}return undefined;};
  const fld=(src,k)=>{for(const {l,p} of src){const s=l.g(p);if(s&&s.fields&&s.fields[k]!==undefined)return s.fields[k];}return undefined;};
  const xf=src=>{let ord=val(src,'xformOpOrder');if(ord===undefined)ord=fld(src,'xformOpOrder');if(!ord||!ord.length)return {m:ID()};let m=ID(),reset=false;
    for(let op of ord){op=String(op).replace(/"/g,'');if(op==='!resetXformStack!'){m=ID();reset=true;continue;}const inv=op.startsWith('!invert!');if(inv)op=op.slice(8);let v=val(src,op);if(v===undefined)continue;const k=op.split(':')[1];let q=null;
      if(k==='transform'){v=Array.isArray(v)&&Array.isArray(v[0])?v.flat():Array.from(v);if(v.length===16)q=v;}
      else if(k==='translate')q=trs(Array.from(v),[0,0,0,1],[1,1,1]);else if(k==='scale'){v=typeof v==='number'?[v,v,v]:Array.from(v);q=trs([0,0,0],[0,0,0,1],v);}
      else if(k==='orient'){const a=Array.from(v);q=trs([0,0,0],op.length&&a.length===4?quat(a,src,op):[0,0,0,1],[1,1,1]);}
      else if(/^rotate[XYZ]$/.test(k))q=rotM('XYZ'.indexOf(k[6]),+v);
      else if(/^rotate[XYZ]{3}$/.test(k)){v=Array.from(v);q=ID();for(const c of k.slice(6)){const i='XYZ'.indexOf(c);q=mul(rotM(i,+v[i]),q);}}
      if(q){if(inv)q=invert(q);m=mul(m,q);}}
    return {m,reset};};
  /* the parsers hand a quaternion over with its real part last (binary) or first (text) */
  const quat=(a,src,op)=>{const text=src.some(({l,p})=>{const s=l.g(p+'.'+op);return s&&s.fields.typeName&&!l.bin;});return text?[a[1],a[2],a[3],a[0]]:a;};
  /* src: where this prim's opinions are, strongest first */
  const expand=(ln,l,p,seen)=>{const out=[{l,ln,p}],s=l.g(p),f=s&&s.fields||{};refsOf(f).forEach(r=>{const nn=r.a?resolve(ln,r.a):ln;let name=files[nn]?nn:Object.keys(files).find(k=>k.endsWith('/'+nn)||k.toLowerCase()===nn.toLowerCase());if(!name)return;const key=name+'|'+r.p;if(seen.has(key))return;const l2=layer(name);if(!l2)return;let q=r.p;if(!q){const d=String(l2.f.defaultPrim||(l2.kids.get('/')||[])[0]||'');if(!d)return;q='/'+d;}out.push(...expand(name,l2,q,new Set([...seen,key])));});return out;};
  const go=(src,m,path,depth)=>{if(depth>60||++n>60000)return;const act=fld(src,'active');if(act===false||act==='false')return;const type=String(fld(src,'typeName')||'');if(String(fld(src,'visibility')||val(src,'visibility')||'')==='invisible')return;const x=xf(src),w=x.reset?mul(base,x.m):mul(m,x.m);
    if(type==='Mesh'||val(src,'points')!==undefined){const g=usdMesh(val(src,'points'),val(src,'faceVertexCounts'),val(src,'faceVertexIndices'));if(g)parts.push({path,m:w,...g});}
    else if(type==='Cube'){const e=val(src,'extent'),s=+val(src,'size')||2,h=s/2;parts.push({path,m:w,...boxMesh(h,h,h)});}
    marks.push({path,at:[w[12],w[13],w[14]]});
    const kids=new Map();src.forEach(({l,ln,p})=>{const f=(l.g(p)||{}).fields||{};[...(f.primChildren||[]),...(l.kids.get(p)||[])].forEach(k=>{if(!kids.has(k))kids.set(k,[]);const L=kids.get(k),q=(p==='/'?'':p)+'/'+k;if(!L.some(o=>o.l===l&&o.p===q)&&l.g(q))L.push(...expand(ln,l,q,new Set()));});});
    kids.forEach((s,k)=>{if(s.length)go(s,w,path.concat(k),depth+1);});};
  const kids=[...new Set([...(R.f.primChildren||[]),...(R.kids.get('/')||[])])];kids.forEach(k=>{if(R.g('/'+k))go(expand(rootName,R,'/'+k,new Set()),base,[k],0);});return {parts,marks};}
const flat3=a=>{if(!a)return null;if(ArrayBuffer.isView(a))return a;return Array.isArray(a[0])?a.flat():a;};
function usdMesh(P,C,I){P=flat3(P);if(!P||!P.length)return null;const T=[];if(C&&I){let k=0;for(const c of C){for(let j=2;j<c;j++)T.push(I[k],I[k+j-1],I[k+j]);k+=c;}}return {pts:Float32Array.from(P),tris:Uint32Array.from(T)};}
function boxMesh(a,b,c){const p=[];for(const x of [-a,a])for(const y of [-b,b])for(const z of [-c,c])p.push(x,y,z);return {pts:Float32Array.from(p),tris:Uint32Array.from([0,1,3,0,3,2,4,6,7,4,7,5,0,4,5,0,5,1,2,3,7,2,7,6,0,2,6,0,6,4,1,5,7,1,7,3])};}
function invert(m){const o=new Array(16),a=m;const b=[];const [a00,a01,a02,a03,a10,a11,a12,a13,a20,a21,a22,a23,a30,a31,a32,a33]=a;b[0]=a00*a11-a01*a10;b[1]=a00*a12-a02*a10;b[2]=a00*a13-a03*a10;b[3]=a01*a12-a02*a11;b[4]=a01*a13-a03*a11;b[5]=a02*a13-a03*a12;b[6]=a20*a31-a21*a30;b[7]=a20*a32-a22*a30;b[8]=a20*a33-a23*a30;b[9]=a21*a32-a22*a31;b[10]=a21*a33-a23*a31;b[11]=a22*a33-a23*a32;let d=b[0]*b[11]-b[1]*b[10]+b[2]*b[9]+b[3]*b[8]-b[4]*b[7]+b[5]*b[6];if(!d)return ID();d=1/d;
  return [(a11*b[11]-a12*b[10]+a13*b[9])*d,(a02*b[10]-a01*b[11]-a03*b[9])*d,(a31*b[5]-a32*b[4]+a33*b[3])*d,(a22*b[4]-a21*b[5]-a23*b[3])*d,(a12*b[8]-a10*b[11]-a13*b[7])*d,(a00*b[11]-a02*b[8]+a03*b[7])*d,(a32*b[2]-a30*b[5]-a33*b[1])*d,(a20*b[5]-a22*b[2]+a23*b[1])*d,(a10*b[10]-a11*b[8]+a13*b[6])*d,(a01*b[8]-a00*b[10]-a03*b[6])*d,(a30*b[4]-a31*b[2]+a33*b[0])*d,(a21*b[2]-a20*b[4]-a23*b[0])*d,(a11*b[7]-a10*b[9]-a12*b[6])*d,(a00*b[9]-a01*b[7]+a02*b[6])*d,(a31*b[1]-a30*b[3]-a32*b[0])*d,(a20*b[3]-a21*b[1]+a22*b[0])*d];}

/* ---------- glTF ---------- */
const CT={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},NC={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16};
let DR=null;
async function draco(){if(DR)return DR;if(typeof DracoDecoderModule==='undefined'){try{importScripts('vendor/draco/draco_wasm_wrapper.js');}catch(e){throw new ScanError('read');}}const b=await fetch('vendor/draco/draco_decoder.wasm').then(r=>r.arrayBuffer());return DR=await DracoDecoderModule({wasmBinary:b});}
async function readGltf(j,bin,file){const bufs=await Promise.all((j.buffers||[]).map(async(b,i)=>{if(!b.uri)return bin;const m=/^data:[^,]*;base64,(.*)$/s.exec(b.uri);if(m){const s=atob(m[1]),u=new Uint8Array(s.length);for(let k=0;k<s.length;k++)u[k]=s.charCodeAt(k);return u;}const f=file(decodeURIComponent(b.uri));if(!f)throw new ScanError('parts');return f;}));
  const need=(j.extensionsRequired||[]).filter(e=>!['KHR_draco_mesh_compression','EXT_meshopt_compression','KHR_mesh_quantization','KHR_texture_transform','KHR_materials_unlit','EXT_texture_webp','KHR_materials_pbrSpecularGlossiness'].includes(e));if(need.length)throw new ScanError('read');
  const views=new Map(),view=i=>{if(views.has(i))return views.get(i);const v=j.bufferViews[i],mo=v.extensions&&v.extensions.EXT_meshopt_compression;let u,st=v.byteStride||0;if(mo){u=new Uint8Array(mo.count*mo.byteStride);const s=bufs[mo.buffer];MeshoptDecoder.decodeGltfBuffer(u,mo.count,mo.byteStride,s.subarray(mo.byteOffset||0,(mo.byteOffset||0)+mo.byteLength),mo.mode,mo.filter);st=mo.byteStride;}else{const b=bufs[v.buffer];if(!b)throw new ScanError('parts');u=b.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);}const o={u,st};views.set(i,o);return o;};
  const acc=(i,asFloat)=>{const a=j.accessors[i],n=NC[a.type],T=CT[a.componentType],z=T.BYTES_PER_ELEMENT;const O=asFloat?new Float32Array(a.count*n):new Uint32Array(a.count*n),div=a.normalized?{5120:127,5121:255,5122:32767,5123:65535}[a.componentType]:0;
    const fill=(vi,off,cnt,TT,put,nn)=>{const {u,st}=view(vi),zz=TT.BYTES_PER_ELEMENT,s=st||zz*nn,d=new DataView(u.buffer,u.byteOffset,u.byteLength),g={Int8Array:p=>d.getInt8(p),Uint8Array:p=>d.getUint8(p),Int16Array:p=>d.getInt16(p,true),Uint16Array:p=>d.getUint16(p,true),Uint32Array:p=>d.getUint32(p,true),Float32Array:p=>d.getFloat32(p,true)}[TT.name];if(off+s*(cnt-1)+zz*nn>u.byteLength)throw new ScanError('cut');for(let k=0;k<cnt;k++)for(let c=0;c<nn;c++)put(k,c,g(off+k*s+c*zz));};
    const cv=v=>div?Math.max(-1,v/div):v;if(a.bufferView!=null&&a.count)fill(a.bufferView,a.byteOffset||0,a.count,T,(k,c,v)=>{O[k*n+c]=cv(v);},n);
    if(a.sparse){const s=a.sparse,ix=[];fill(s.indices.bufferView,s.indices.byteOffset||0,s.count,CT[s.indices.componentType],(k,c,v)=>{ix[k]=v;},1);fill(s.values.bufferView,s.values.byteOffset||0,s.count,T,(k,c,v)=>{O[ix[k]*n+c]=cv(v);},n);}return O;};
  const mats=(j.materials||[]).map(m=>{const p=m.pbrMetallicRoughness||{},sg=(m.extensions||{}).KHR_materials_pbrSpecularGlossiness,t=p.baseColorTexture||sg&&sg.diffuseTexture||m.emissiveTexture,f=p.baseColorFactor||sg&&sg.diffuseFactor||[1,1,1,1];let img=-1;if(t){const x=j.textures[t.index]||{};img=x.source!=null?x.source:((x.extensions||{}).EXT_texture_webp||{}).source;if(img==null)img=-1;}const tr=t&&(t.extensions||{}).KHR_texture_transform;return {img,f:f.slice(0,3),tc:tr&&tr.texCoord!=null?tr.texCoord:t&&t.texCoord||0,tr};});
  const cache=new Map();
  const prim=async(p)=>{const mode=p.mode==null?4:p.mode;if(mode<4)return null;const dx=p.extensions&&p.extensions.KHR_draco_mesh_compression,mt=mats[p.material]||{img:-1,f:[1,1,1],tc:0};let pos,uv,col,ix,cn=0;
    if(dx){const D=await draco(),dec=new D.Decoder(),v=view(dx.bufferView).u,b=new D.DecoderBuffer();b.Init(new Int8Array(v.buffer,v.byteOffset,v.byteLength),v.byteLength);const M=new D.Mesh(),s=dec.DecodeBufferToMesh(b,M);if(!s.ok()||!M.ptr)throw new ScanError('read');const N=M.num_points(),F=M.num_faces();
      const get=id=>{if(id==null)return null;const a=dec.GetAttributeByUniqueId(M,id),n=a.num_components(),o=new D.DracoFloat32Array();dec.GetAttributeFloatForAllPoints(M,a,o);const O=new Float32Array(N*n);for(let i=0;i<O.length;i++)O[i]=o.GetValue(i);D.destroy(o);return O;};
      pos=get(dx.attributes.POSITION);uv=get(dx.attributes['TEXCOORD_'+mt.tc]);col=get(dx.attributes.COLOR_0);if(col)cn=col.length/N;ix=new Uint32Array(F*3);const q=new D.DracoInt32Array();for(let i=0;i<F;i++){dec.GetFaceFromMesh(M,i,q);ix[i*3]=q.GetValue(0);ix[i*3+1]=q.GetValue(1);ix[i*3+2]=q.GetValue(2);}D.destroy(q);D.destroy(M);D.destroy(b);D.destroy(dec);
      const pa=j.accessors[p.attributes.POSITION];if(pa&&pa.normalized){}}
    else{const A=p.attributes||{};if(A.POSITION==null)return null;pos=acc(A.POSITION,true);if(A['TEXCOORD_'+mt.tc]!=null)uv=acc(A['TEXCOORD_'+mt.tc],true);if(A.COLOR_0!=null){col=acc(A.COLOR_0,true);cn=NC[j.accessors[A.COLOR_0].type];}ix=p.indices!=null?acc(p.indices,false):Uint32Array.from({length:pos.length/3},(_,i)=>i);}
    if(mode===5||mode===6){const o=[];for(let i=2;i<ix.length;i++)mode===5?(i%2?o.push(ix[i-1],ix[i-2],ix[i]):o.push(ix[i-2],ix[i-1],ix[i])):o.push(ix[0],ix[i-1],ix[i]);ix=Uint32Array.from(o);}
    if(uv&&mt.tr){const [ox,oy]=mt.tr.offset||[0,0],[sx,sy]=mt.tr.scale||[1,1],r=mt.tr.rotation||0,c=Math.cos(r),s=Math.sin(r);uv=uv.slice();for(let i=0;i<uv.length;i+=2){const u=uv[i]*sx,v=uv[i+1]*sy;uv[i]=c*u+s*v+ox;uv[i+1]=-s*u+c*v+oy;}}
    const n=pos.length/3;for(let i=0;i<ix.length;i++)if(ix[i]>=n)throw new ScanError('cut');
    return {pts:pos,tris:ix,uv:mt.img>=0?uv:null,col,cn,img:uv?mt.img:-1,f:mt.f};};
  const parts=[],marks=[];const mesh=async i=>{if(!cache.has(i))cache.set(i,(await Promise.all((j.meshes[i].primitives||[]).map(prim))).filter(Boolean));return cache.get(i);};const seen=new Set();
  const go=async(i,m,path)=>{const nd=j.nodes[i];if(!nd||seen.has(i))return;seen.add(i);const w=mul(m,nd.matrix||trs(nd.translation||[0,0,0],nd.rotation||[0,0,0,1],nd.scale||[1,1,1])),q=path.concat(nd.name||nd.mesh!=null&&j.meshes[nd.mesh].name||'');marks.push({path:q,at:[w[12],w[13],w[14]]});if(nd.mesh!=null)for(const g of await mesh(nd.mesh))parts.push({path:q,m:w,...g});for(const c of nd.children||[])await go(c,w,q);};
  const sc=(j.scenes||[])[j.scene||0];const kids=new Set((j.nodes||[]).flatMap(n=>n.children||[]));for(const r of sc?sc.nodes||[]:(j.nodes||[]).map((_,i)=>i).filter(i=>!kids.has(i)))await go(r,ID(),[]);
  const imgs=(j.images||[]).map(im=>{try{if(im.bufferView!=null)return {b:view(im.bufferView).u.slice(),t:im.mimeType||''};const m=/^data:([^;,]*);base64,(.*)$/s.exec(im.uri||'');if(m){const s=atob(m[2]),u=new Uint8Array(s.length);for(let k=0;k<s.length;k++)u[k]=s.charCodeAt(k);return {b:u,t:m[1]};}const f=im.uri&&file(decodeURIComponent(im.uri));return f?{b:f.slice(),t:''}:null;}catch(e){return null;}});
  return {parts,marks,imgs};}

/* ---------- what each part is, by the name the scanning app gave it ----------
   Apple: Arch_grp/Wall_0_grp/{Wall0, Door0, Window0}, Object_grp/Storage_grp/Storage0, Section_grp/kitchen0. A group of one can be the mesh itself (Wall_0_grp).
   Polycam: Walls/Wall_0, Openings/Doors/Door_0, Openings/Windows/Window_0, Floors/Floor_Kitchen, Objects/Appliances/refrigerator_0 */
const BOXES=/^(arch|object|mesh|parametric|section|model)_grp$|^(walls|openings|doors|windows|floors|ceilings|objects|appliances|fixtures|furniture|storage|rooms?|scene|root)$/i;
const ARCH=/^(wall|door|window|opening)(?:[ _-]*\d+)*(_grp)?$/i,FLOOR=/^floor(?:[ _-]*\d+)*(_grp)?$/i,FROOM=/^Floor_([A-Za-z]+(?:_[A-Za-z]+)*?)(?:_\d+)?$/;
function partOf(path){const oi=path.findIndex(n=>/^(object_grp|objects)$/i.test(n));
  if(oi>=0){let hit=-1;for(let i=oi+1;i<path.length;i++){if(!path[i]||BOXES.test(path[i])&&i<path.length-1)continue;hit=i;if(!/_grp$/i.test(path[i]))break;}if(hit<0)return null;return {k:'object',n:path[hit],key:path.slice(0,hit+1).join('/')};}
  let g=null;for(let i=0;i<path.length;i++){const m=ARCH.exec(path[i]);if(m){const o={k:m[1].toLowerCase(),n:path[i],key:path.slice(0,i+1).join('/')};if(m[2]||/_grp$/i.test(path[i])){g=o;continue;}return o;}
    if(FLOOR.test(path[i])||FROOM.test(path[i])&&!/_grp$/i.test(path[i])){const r=FROOM.exec(path[i]);if(/^floor_?\d+$/i.test(path[i])&&path.slice(i+1).some(n=>BOXES.test(n)))continue;/* Polycam's own Floor_0 holds a whole storey */return {k:'floor',n:path[i],room:r&&!/^(other|grp)$/i.test(r[1])?r[1].replace(/_/g,' '):'',key:path.slice(0,i+1).join('/')};}
    if(/^ceiling/i.test(path[i])&&!BOXES.test(path[i]))return {k:'ceiling',n:path[i],key:path.slice(0,i+1).join('/')};}
  return g;}
/* the words the apps use for what stands in a room */
const CATS=[[/refrig|fridge/i,'fridge'],[/dish_?washer/i,'dishwasher'],[/washer|dryer|laundry/i,'washer'],[/stove|range|cooktop/i,'stove'],[/oven/i,'oven'],[/sink|wash_?basin/i,'sink'],[/cabinet|storage|cupboard|shelf|shelves|closet|wardrobe|counter/i,'cabinet'],[/toilet/i,'toilet'],[/bath_?tub|bathtub|tub/i,'bathtub'],[/shower/i,'shower'],[/fire_?place/i,'fireplace'],[/stair/i,'stairs'],[/television|^tv/i,'tv'],[/bed/i,'bed'],[/sofa|couch/i,'sofa'],[/table|desk/i,'table'],[/chair|stool/i,'chair']];
const catOf=n=>{const s=n.replace(/_grp$/i,'');for(const [r,c] of CATS)if(r.test(s))return c;return '';};

function hull(P){const p=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);if(p.length<3)return p;const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),half=L=>{const h=[];for(const q of L){while(h.length>1&&cr(h[h.length-2],h[h.length-1],q)<=1e-12)h.pop();h.push(q);}h.pop();return h;};return half(p).concat(half(p.reverse()));}
/* the smallest rectangle round a part's footprint: its center line, its thickness */
function rectOf(P){const H=hull(P);let best=null;const n=H.length;for(let i=0;i<Math.max(1,n);i++){const a=H[i]||[0,0],b=H[(i+1)%Math.max(1,n)]||[1,0];let l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<1e-6){if(n>1)continue;l=1;}const u=[(b[0]-a[0])/l||1,(b[1]-a[1])/l||0];let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const p of H){const s=p[0]*u[0]+p[1]*u[1],t=-p[0]*u[1]+p[1]*u[0];u0=Math.min(u0,s);u1=Math.max(u1,s);v0=Math.min(v0,t);v1=Math.max(v1,t);}const A=(u1-u0)*(v1-v0),per=(u1-u0)+(v1-v0);if(!best||A<best.A-1e-7||Math.abs(A-best.A)<=1e-7&&per<best.per-1e-7){const cu=(u0+u1)/2,cv=(v0+v1)/2,c=[cu*u[0]-cv*u[1],cu*u[1]+cv*u[0]];best=u1-u0>=v1-v0?{A,per,c,u,l:u1-u0,w:v1-v0}:{A,per,c,u:[-u[1],u[0]],l:v1-v0,w:u1-u0};}}return best;}

/* the angle the walls run at, 0 to 90 */
const domAngle=S=>{let s=0,c=0;S.forEach(([ang,w])=>{s+=w*Math.sin(4*ang);c+=w*Math.cos(4*ang);});return Math.atan2(s,c)/4;};

/* the mesh: one list of points, cut into groups by picture, made lighter until it fits */
async function buildMesh(parts,imgs,max,plain){await MeshoptSimplifier.ready;const G=new Map();let total=0;parts.forEach(p=>{if(!p.tris||!p.tris.length)return;const k=plain?'p':p.img>=0?'i'+p.img:'c'+(p.col?'v':p.f.map(v=>v.toFixed(3)).join());let g=G.get(k);if(!g)G.set(k,g={img:plain?-1:p.img>=0?p.img:-1,f:plain?null:p.f,L:[]});g.L.push(p);total+=p.tris.length/3;});
  const out=[];let left=0;for(const g of G.values()){let nv=0,ni=0;g.L.forEach(p=>{nv+=p.pts.length/3;ni+=p.tris.length;});const P=new Float32Array(nv*3),I=new Uint32Array(ni),U=g.img>=0?new Float32Array(nv*2):null,vc=!plain&&g.L.some(p=>p.col),C=vc?new Uint8Array(nv*3).fill(255):null;let v=0,t=0;
    g.L.forEach(p=>{const n=p.pts.length/3,m=p.m,neg=det3(m)<0;for(let i=0;i<n;i++){const q=at(m,p.pts[i*3],p.pts[i*3+1],p.pts[i*3+2]);P[(v+i)*3]=q[0]*FT;P[(v+i)*3+1]=q[2]*FT;P[(v+i)*3+2]=q[1]*FT;}if(U&&p.uv)U.set(p.uv,v*2);if(C&&p.col)for(let i=0;i<n;i++)for(let c=0;c<3;c++)C[(v+i)*3+c]=Math.max(0,Math.min(255,Math.round(p.col[i*p.cn+c]*(p.f?p.f[c]:1)*255)));
      /* the plan's y runs down the page where the scan's z does, so the turn of each triangle flips once */
      for(let i=0;i<p.tris.length;i+=3){I[t++]=p.tris[i]+v;I[t++]=p.tris[i+(neg?1:2)]+v;I[t++]=p.tris[i+(neg?2:1)]+v;}v+=n;});
    let ix=I;if(total>max){const want=Math.max(36,Math.floor(ni/3*max/total)*3);const at2=U||(C?Float32Array.from(C,x=>x/255):null),st=U?2:3;
      const r=at2?MeshoptSimplifier.simplifyWithAttributes(I,P,3,at2,st,U?[.6,.6]:[.2,.2,.2],null,want,.05,G.size>1?['LockBorder']:[]):MeshoptSimplifier.simplify(I,P,3,want,.05,G.size>1?['LockBorder']:[]);ix=r[0];if(ix.length>want*1.35){const s=MeshoptSimplifier.simplifySloppy?MeshoptSimplifier.simplifySloppy(I,P,3,null,want,.05):null;if(s&&s[0].length&&s[0].length>want*.3)ix=s[0];}}
    /* only the points still in use */
    const mp=new Int32Array(nv).fill(-1);let m=0;for(let i=0;i<ix.length;i++)if(mp[ix[i]]<0)mp[ix[i]]=m++;const P2=new Float32Array(m*3),U2=U&&new Float32Array(m*2),C2=C&&new Uint8Array(m*3),I2=new Uint32Array(ix.length);for(let i=0;i<nv;i++){const q=mp[i];if(q<0)continue;for(let c=0;c<3;c++)P2[q*3+c]=P[i*3+c];if(U2){U2[q*2]=U[i*2];U2[q*2+1]=U[i*2+1];}if(C2)for(let c=0;c<3;c++)C2[q*3+c]=C[i*3+c];}for(let i=0;i<ix.length;i++)I2[i]=mp[ix[i]];
    left+=I2.length/3;out.push({pos:P2,uv:U2,col:C2,ix:I2,img:g.img,f:g.f});}
  return {G:out,was:Math.round(total),tris:Math.round(left)};}
const eachTri=(M,f)=>M.G.forEach(g=>{const P=g.pos,I=g.ix;for(let i=0;i<I.length;i+=3){const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3,ux=P[b]-P[a],uy=P[b+1]-P[a+1],uz=P[b+2]-P[a+2],vx=P[c]-P[a],vy=P[c+1]-P[a+1],vz=P[c+2]-P[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=Math.hypot(nx,ny,nz);if(l<1e-9)continue;f([(P[a]+P[b]+P[c])/3,(P[a+1]+P[b+1]+P[c+1])/3,(P[a+2]+P[b+2]+P[c+2])/3],[nx/l,ny/l,nz/l],l/2,g,i);}});
/* floor and ceiling: the biggest level surfaces low down and high up */
function levels(M){const B=new Map();let lo=1e9,hi=-1e9;M.G.forEach(g=>{for(let i=2;i<g.pos.length;i+=3){lo=Math.min(lo,g.pos[i]);hi=Math.max(hi,g.pos[i]);}});eachTri(M,(c,n,A)=>{if(Math.abs(n[2])>.9){const k=Math.round(c[2]*8);B.set(k,(B.get(k)||0)+A);}});const top=(a,b)=>{let best=null,m=0;B.forEach((A,k)=>{const z=k/8;if(z<a||z>b)return;const s=A+(B.get(k-1)||0)+(B.get(k+1)||0);if(s>m){m=s;best=k;}});if(best==null)return null;let s=0,w=0;for(let k=best-1;k<=best+1;k++){const A=B.get(k)||0;s+=A*k/8;w+=A;}return {z:s/w,A:m};};const f=top(lo-.1,lo+(hi-lo)*.35),c=top(Math.max((f?f.z:lo)+6,lo+(hi-lo)*.6),hi+.1);return {floor:f?f.z:lo,ceil:c&&f&&c.A>f.A*.15?c.z:null};}
const turnMesh=(M,a,dx,dy,dz)=>{const c=Math.cos(a),s=Math.sin(a);M.G.forEach(g=>{const P=g.pos;for(let i=0;i<P.length;i+=3){const x=P[i],y=P[i+1];P[i]=x*c-y*s+dx;P[i+1]=x*s+y*c+dy;P[i+2]+=dz;}});};
/* the skin faces into the room. A file wound the other way is turned, so the view can look in through the near walls */
function faceIn(M){const b=box(M),cx=(b[0]+b[3])/2,cy=(b[1]+b[4])/2;let v=0;eachTri(M,(c,n,A)=>{if(Math.abs(n[2])<.4&&Math.min(c[0]-b[0],b[3]-c[0],c[1]-b[1],b[4]-c[1])<1)v+=A*Math.sign((cx-c[0])*n[0]+(cy-c[1])*n[1]);else if(n[2]&&Math.abs(n[2])>.9&&c[2]<b[2]+.6)v+=A*n[2];});
  /* the plan's y runs down the page, so a triangle that faces in reads as facing out here */if(v<0)M.G.forEach(g=>{const I=g.ix;for(let i=0;i<I.length;i+=3){const t=I[i+1];I[i+1]=I[i+2];I[i+2]=t;}});}
/* ceiling triangles go to the end of each group, so the ceiling can be lifted off */
function splitCeil(M,ch){M.G.forEach(g=>{const P=g.pos,I=g.ix,a=[],b=[];for(let i=0;i<I.length;i+=3){const p=I[i]*3,q=I[i+1]*3,r=I[i+2]*3,z=Math.min(P[p+2],P[q+2],P[r+2]);let up=0;if(ch!=null&&z>ch-.75){const ux=P[q]-P[p],uy=P[q+1]-P[p+1],uz=P[q+2]-P[p+2],vx=P[r]-P[p],vy=P[r+1]-P[p+1],vz=P[r+2]-P[p+2],nz=ux*vy-uy*vx,l=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,nz);up=l?Math.abs(nz)/l:1;}(up>.6||ch!=null&&z>ch-.12?b:a).push(I[i],I[i+1],I[i+2]);}g.ix=Uint32Array.from(a.concat(b));g.cut=a.length;});}
const box=M=>{const b=[1e9,1e9,1e9,-1e9,-1e9,-1e9];M.G.forEach(g=>{for(let i=0;i<g.pos.length;i++){const k=i%3;if(g.pos[i]<b[k])b[k]=g.pos[i];if(g.pos[i]>b[k+3])b[k+3]=g.pos[i];}});return b;};

/* half-foot squares, each with a bit for every half foot of height something stands at */
function standing(M,ch){const b=box(M),nx=Math.max(1,Math.ceil((b[3]-b[0])*2)+1),ny=Math.max(1,Math.ceil((b[4]-b[1])*2)+1);if(nx*ny>4e6)return null;const o=new Uint32Array(nx*ny),top=(ch||16)-.6;M.G.forEach(g=>{const P=g.pos,I=g.ix;for(let i=0;i<I.length;i+=3){const a=I[i]*3,c=I[i+1]*3,d=I[i+2]*3;const m=Math.max(Math.hypot(P[a]-P[c],P[a+1]-P[c+1],P[a+2]-P[c+2]),Math.hypot(P[a]-P[d],P[a+1]-P[d+1],P[a+2]-P[d+2]),Math.hypot(P[d]-P[c],P[d+1]-P[c+1],P[d+2]-P[c+2])),n=Math.min(60,Math.max(1,Math.ceil(m/.4)));for(let u=0;u<=n;u++)for(let v=0;v<=n-u;v++){const w=n-u-v,z=(P[a+2]*u+P[c+2]*v+P[d+2]*w)/n;if(z<.4||z>top)continue;const x=Math.round(((P[a]*u+P[c]*v+P[d]*w)/n-b[0])*2),y=Math.round(((P[a+1]*u+P[c+1]*v+P[d+1]*w)/n-b[1])*2);o[y*nx+x]|=1<<Math.min(31,Math.floor(z*2));}}});return {x:b[0],y:b[1],nx,ny,o};}

function elements(S){const by=new Map();S.parts.forEach(p=>{const q=partOf(p.path);if(!q)return;let e=by.get(q.key);if(!e)by.set(q.key,e=Object.assign({P:[],lo:1e9,hi:-1e9},q));for(let i=0;i<p.pts.length;i+=3){const v=at(p.m,p.pts[i],p.pts[i+1],p.pts[i+2]);e.P.push([v[0]*FT,v[2]*FT]);e.lo=Math.min(e.lo,v[1]*FT);e.hi=Math.max(e.hi,v[1]*FT);}});
  const out=[];by.forEach(e=>{if(!e.P.length)return;const r=rectOf(e.P);if(!r)return;const h=r.l/2;const o={k:e.k,n:e.n,a:[r.c[0]-r.u[0]*h,r.c[1]-r.u[1]*h],b:[r.c[0]+r.u[0]*h,r.c[1]+r.u[1]*h],w:r.w,lo:e.lo,hi:e.hi};if(e.k==='object'){o.cat=catOf(e.n);if(!o.cat){const g=e.key.split('/').slice(-3).reverse().map(catOf).find(Boolean);if(g)o.cat=g;}}if(e.k==='floor'){o.room=e.room||'';o.poly=hull(e.P);}out.push(o);});
  const rooms=[];S.marks.forEach(m=>{const i=m.path.indexOf('Section_grp');if(i<0||m.path.length<i+2)return;const n=/^([a-zA-Z]+?)\d*$/.exec(m.path[i+1]);if(!n||/^unidentified$/i.test(n[1]))return;const w=n[1].replace(/([a-z])([A-Z])/g,'$1 $2').toLowerCase(),q=rooms.find(r=>r.id===m.path[i+1]);if(!q)rooms.push({id:m.path[i+1],n:w,at:[m.at[0]*FT,m.at[2]*FT]});else if(/center/i.test(m.path[m.path.length-1]))q.at=[m.at[0]*FT,m.at[2]*FT];});
  return {els:out,rooms};}

async function read(d){const u=new Uint8Array(d.buf),h=txt(u.subarray(0,16));let S,labeled;if(!u.length)throw new ScanError('empty');
  if(h.startsWith('glTF')){const dv=new DataView(d.buf);if(dv.getUint32(4,true)<2)throw new ScanError('read');if(dv.getUint32(8,true)>u.length)throw new ScanError('cut');let o=12,j=null,bin=null;while(o+8<=u.length){const l=dv.getUint32(o,true),t=dv.getUint32(o+4,true),b=u.subarray(o+8,o+8+l);if(t===0x4E4F534A)j=JSON.parse(txt(b));else if(t===0x004E4942&&!bin)bin=b;o+=8+l;}if(!j)throw new ScanError('read');S=await readGltf(j,bin,()=>null);}
  else if(h.startsWith('PK')){let z;try{z=unzipSync(u);}catch(e){throw new ScanError('cut');}const N=Object.keys(z).filter(n=>!/^__MACOSX|\/$/.test(n)),usd=N.find(n=>/\.usd[ac]?$/i.test(n)),gl=N.find(n=>/\.gl(tf|b)$/i.test(n));
    if(usd){const F={};N.forEach(n=>F[n]=z[n]);S=readUsd(F,usd);}else if(gl){if(/glb$/i.test(gl)){const b=z[gl];return read({...d,buf:b.slice().buffer});}const dir=gl.includes('/')?gl.slice(0,gl.lastIndexOf('/')+1):'';S=await readGltf(JSON.parse(txt(z[gl])),null,n=>z[dir+n]||z[n]);}else throw new ScanError('kind');}
  else if(h.startsWith('PXR-USDC')||h.startsWith('#usda'))S=readUsd({'r.usd':u},'r.usd');
  else if(/^\s*\{/.test(h)){let j;try{j=JSON.parse(txt(u));}catch(e){throw new ScanError('read');}if(!j.asset||!j.nodes)throw new ScanError('kind');S=await readGltf(j,null,()=>null);}
  else if(/^\s*(<!DOCTYPE|<\?xml|<html)/i.test(h))throw new ScanError('web');
  else throw new ScanError('kind');
  const usd=!S.imgs;let {els,rooms}=elements(S);els=els.filter(e=>e.k!=='wall'||e.w<2.6);const W=els.filter(e=>e.k==='wall');labeled=W.length>0;
  if(!S.parts.some(p=>p.tris&&p.tris.length))throw new ScanError('empty');if(usd&&!labeled)throw new ScanError('labels');
  const M=await buildMesh(S.parts,S.imgs||[],d.max||4e5,labeled);let ang,floor,ceil;
  if(labeled){ang=domAngle(W.map(e=>[Math.atan2(e.b[1]-e.a[1],e.b[0]-e.a[0]),Math.hypot(e.b[0]-e.a[0],e.b[1]-e.a[1])]));const lows=W.map(e=>e.lo).sort((a,b)=>a-b);floor=lows[Math.floor(lows.length/4)];const F=els.filter(e=>e.k==='floor');if(F.length)floor=Math.min(...F.map(f=>Math.abs(f.hi-floor)<.8?f.hi:floor));ceil=Math.max(...W.map(e=>e.hi))-floor;}
  else{const L=[];eachTri(M,(c,n,A)=>{if(Math.abs(n[2])<.2)L.push([Math.atan2(n[1],n[0]),A]);});ang=L.length?domAngle(L):0;const z=levels(M);floor=z.floor;ceil=z.ceil!=null?z.ceil-floor:null;}
  turnMesh(M,-ang,0,0,-floor);if(!labeled)faceIn(M);const c=Math.cos(-ang),s=Math.sin(-ang),mv=p=>[p[0]*c-p[1]*s,p[0]*s+p[1]*c];els.forEach(e=>{e.a=mv(e.a);e.b=mv(e.b);if(e.poly)e.poly=e.poly.map(mv);e.lo-=floor;e.hi-=floor;});rooms.forEach(r=>{r.at=mv(r.at);});
  els.filter(e=>e.k==='floor'&&e.room).forEach(f=>{const P=f.poly,q=[P.reduce((t,p)=>t+p[0],0)/P.length,P.reduce((t,p)=>t+p[1],0)/P.length];rooms.push({n:f.room.toLowerCase(),at:q});});
  /* starts near nothing: the corner of the room is 0, 0 */
  const b=box(M),x0=labeled?Math.min(...W.flatMap(e=>[e.a[0],e.b[0]])):b[0],y0=labeled?Math.min(...W.flatMap(e=>[e.a[1],e.b[1]])):b[1];turnMesh(M,0,-x0,-y0,0);els.forEach(e=>{[e.a,e.b].concat(e.poly||[]).forEach(p=>{p[0]-=x0;p[1]-=y0;});});rooms.forEach(r=>{r.at[0]-=x0;r.at[1]-=y0;});
  splitCeil(M,ceil);const occ=labeled?null:standing(M,ceil);const used=new Set(M.G.map(g=>g.img).filter(i=>i>=0));return {kind:labeled?'room':'photo',els:labeled?els.filter(e=>e.k!=='ceiling'):null,rooms,ceil,mesh:M,occ,box:box(M),imgs:(S.imgs||[]).map((m,i)=>used.has(i)?m:null)};}

/* ---------- lines the photo scan up with the walls ----------
   walls: [[ax,ay,bx,by]] in feet · objs: [{a,b,w,lo,hi}] · open: doors and windows on the walls. Out: {r (radians), x, y, fit 0 to 1} : photo point turned by r, then moved */
function align({mesh,walls,objs,open}){const V=[];/* upright surfaces between knee and head height */const T=[];eachTri(mesh,(c,n,A)=>{if(Math.abs(n[2])<.35&&c[2]>.5&&c[2]<7.2)V.push([c[0],c[1],Math.min(A,2),Math.atan2(n[1],n[0])]);else if(n[2]!==0&&Math.abs(n[2])>.8&&c[2]>1&&c[2]<7)T.push([c[0],c[1],c[2],Math.min(A,2)]);});if(!V.length||!walls.length)return {r:0,x:0,y:0,fit:0};
  const Q=.25,sum=V.reduce((s,v)=>s+v[2],0),S=[];walls.forEach(([ax,ay,bx,by])=>{const L=Math.hypot(bx-ax,by-ay),n=Math.max(2,Math.round(L/.5));for(let i=0;i<=n;i++){const x=ax+(bx-ax)*i/n,y=ay+(by-ay)*i/n;const op=open.some(o=>Math.hypot(o[0]-x,o[1]-y)<o[2]/2);S.push([x,y,op?.3:1]);}});const wn=S.reduce((s,q)=>s+q[2],0);
  const wa=domAngle(walls.map(([ax,ay,bx,by])=>[Math.atan2(by-ay,bx-ax),Math.hypot(bx-ax,by-ay)]));
  const wb=[Math.min(...walls.flatMap(w=>[w[0],w[2]])),Math.min(...walls.flatMap(w=>[w[1],w[3]])),Math.max(...walls.flatMap(w=>[w[0],w[2]])),Math.max(...walls.flatMap(w=>[w[1],w[3]]))];
  const grid=(r)=>{const c=Math.cos(r),s=Math.sin(r),g=new Map(),hx=new Map(),hy=new Map();V.forEach(v=>{const x=v[0]*c-v[1]*s,y=v[0]*s+v[1]*c,i=Math.round(x/Q),j=Math.round(y/Q),k=i*65536+j;g.set(k,(g.get(k)||0)+v[2]);const a=v[3]+r,nx=Math.abs(Math.cos(a)),ny=Math.abs(Math.sin(a));if(nx>.9)hx.set(i,(hx.get(i)||0)+v[2]);if(ny>.9)hy.set(j,(hy.get(j)||0)+v[2]);});return {g,hx,hy,c,s};};
  /* upright area along each wall, capped so one tall cupboard can't outvote a room */
  const score=(G,x,y)=>{let t=0;for(const q of S){const i=Math.round((q[0]-x)/Q),j=Math.round((q[1]-y)/Q);let m=0;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const v=G.g.get((i+a)*65536+j+b);if(v)m=Math.max(m,v*(a||b?.6:1));}t+=q[2]*Math.min(1,m/.35);}return t/wn;};
  /* what stands in the room: a surface near its top, inside its footprint */
  const things=(G,x,y)=>{if(!objs.length||!T.length)return 0;const g=G.t||(G.t=(()=>{const m=new Map();T.forEach(v=>{const X=v[0]*G.c-v[1]*G.s,Y=v[0]*G.s+v[1]*G.c,k=Math.round(X/.5)*65536+Math.round(Y/.5);(m.get(k)||m.set(k,[]).get(k)).push(v[2]);});return m;})());let hit=0,n=0;objs.forEach(o=>{const L=Math.hypot(o.b[0]-o.a[0],o.b[1]-o.a[1])||.01,u=[(o.b[0]-o.a[0])/L,(o.b[1]-o.a[1])/L],c=[(o.a[0]+o.b[0])/2,(o.a[1]+o.b[1])/2];for(let i=-1;i<=1;i++)for(let k=-1;k<=1;k++){const p=[c[0]+u[0]*i*L*.3-u[1]*k*o.w*.3,c[1]+u[1]*i*L*.3+u[0]*k*o.w*.3];n++;const z=g.get(Math.round((p[0]-x)/.5)*65536+Math.round((p[1]-y)/.5));if(z&&z.some(v=>Math.abs(v-o.hi)<.5))hit++;}});return hit/n;};
  const peaks=h=>[...h.entries()].sort((a,b)=>b[1]-a[1]).slice(0,14).map(e=>e[0]*Q);const lines=(ax)=>{const L=new Map();walls.forEach(([ax0,ay0,bx,by])=>{const al=Math.abs(ax?by-ay0:bx-ax0),ac=Math.abs(ax?bx-ax0:by-ay0);if(al>ac*3){const k=ax?(ay0+by)/2:(ax0+bx)/2;/* a wall that runs along one axis stands at one place on the other */L.set(ax?(ax0+bx)/2:(ay0+by)/2,al);}});return [...L.entries()].sort((a,b)=>b[1]-a[1]).slice(0,8).map(e=>e[0]);};
  const LX=lines(1),LY=lines(0),C=[];
  for(let q=0;q<4;q++){const r=wa+q*Math.PI/2,G=grid(r);const xs=new Set(),ys=new Set();const px=peaks(G.hx),py=peaks(G.hy);LX.forEach(l=>px.forEach(p=>xs.add(Math.round((l-p)/Q)*Q)));LY.forEach(l=>py.forEach(p=>ys.add(Math.round((l-p)/Q)*Q)));if(!xs.size)xs.add(0);if(!ys.size)ys.add(0);
    /* each axis alone first, then the best of both together */
    let L=[];for(const x of xs)for(const y of ys)L.push([x,y]);if(L.length>2600){const f=(P,H,W)=>[...P].map(v=>[v,W.reduce((t,l)=>t+(H.get(Math.round((l-v)/Q))||0),0)]).sort((a,b)=>b[1]-a[1]).slice(0,40).map(e=>e[0]);const X=f(xs,G.hx,LX),Y=f(ys,G.hy,LY);L=[];X.forEach(x=>Y.forEach(y=>L.push([x,y])));}
    L.map(([x,y])=>({r,x,y,s:score(G,x,y),G})).sort((a,b)=>b.s-a.s).slice(0,6).forEach(o=>{o.t=things(G,o.x,o.y);C.push(o);});}
  /* a room that looks the same turned round is told apart by what stands in it */
  C.sort((a,b)=>(b.s+b.t*.6)-(a.s+a.t*.6));let best=C[0];const second=C.find(c=>Math.abs(Math.sin((c.r-best.r)/2))>.1);
  /* then finer: a little turn, a little slide, to the middle of each wall */
  const near=(r,x,y)=>{const c=Math.cos(r),s=Math.sin(r);let e=0,n=0;for(let k=0;k<V.length;k+=Math.max(1,Math.floor(V.length/9000))){const v=V[k],X=v[0]*c-v[1]*s+x,Y=v[0]*s+v[1]*c+y;let d=.5;for(const [ax,ay,bx,by] of walls){const L=Math.hypot(bx-ax,by-ay)||1,ux=(bx-ax)/L,uy=(by-ay)/L,t=(X-ax)*ux+(Y-ay)*uy;if(t<-.3||t>L+.3)continue;const q=Math.abs(-(X-ax)*uy+(Y-ay)*ux);if(q<d)d=q;}e+=v[2]*(1-Math.min(1,(d/.5)*(d/.5)));n+=v[2];}return e/n;};
  let cur={r:best.r,x:best.x,y:best.y},v=near(cur.r,cur.x,cur.y);const cx=(wb[0]+wb[2])/2,cy=(wb[1]+wb[3])/2;for(let st=.25,sr=.02;st>.01;st/=2,sr/=2)for(let k=0;k<6;k++){let moved=false;for(const [dr,dx,dy] of [[0,st,0],[0,-st,0],[0,0,st],[0,0,-st],[sr,0,0],[-sr,0,0]]){/* turned about the middle of the room */const c=Math.cos(dr),s=Math.sin(dr),nx=(cur.x-cx)*c-(cur.y-cy)*s+cx+dx,ny=(cur.x-cx)*s+(cur.y-cy)*c+cy+dy,w=near(cur.r+dr,nx,ny);if(w>v+1e-5){v=w;cur={r:cur.r+dr,x:nx,y:ny};moved=true;}}if(!moved)break;}
  return {...cur,fit:Math.round(best.s*100)/100,sure:!second||best.s+best.t*.6-(second.s+second.t*.6)>.04};}

const moveList=o=>{const L=[];if(o.mesh)o.mesh.G.forEach(g=>['pos','uv','col','ix'].forEach(k=>g[k]&&L.push(g[k].buffer)));(o.imgs||[]).forEach(i=>i&&L.push(i.b.buffer));return [...new Set(L)];};
self.onmessage=async e=>{const d=e.data;try{const o=d.op==='align'?align(d):await read(d);self.postMessage(Object.assign({id:d.id,ok:1},o),moveList(o));}catch(x){self.postMessage({id:d.id,err:x&&x.code||(x instanceof RangeError||/memory|allocation/i.test(String(x&&x.message))?'big':'read'),why:String(x&&x.message||x)});}};
