import {useEffect,useRef,useState} from 'react'
import * as THREE from 'three'

export default function VoiceSculpture({progress,quiet}:{progress:number;quiet:boolean}){
 const host=useRef<HTMLDivElement>(null)
 const values=useRef({progress,quiet})
 values.current={progress,quiet}
 const [failed,setFailed]=useState(false)
 const [selected,setSelected]=useState<number|null>(null)
 const selectedRef=useRef<number|null>(null)
 const reset=useRef(()=>{})
 useEffect(()=>{
  const el=host.current;if(!el)return
  let renderer:THREE.WebGLRenderer
  try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'})}catch{setFailed(true);return}
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));renderer.setClearColor(0x061a35,0)
  renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.5
  el.appendChild(renderer.domElement)
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(35,1,.1,100)
  camera.position.set(0,2.2,10);camera.lookAt(0,0,0)
  scene.add(new THREE.HemisphereLight(0xd5eaff,0x172442,3))
  const light=new THREE.DirectionalLight(0xffd98a,6);light.position.set(-3,5,4);scene.add(light)
  const rim=new THREE.DirectionalLight(0x72baff,5);rim.position.set(4,1,-2);scene.add(rim)
  const sculpture=new THREE.Group();scene.add(sculpture)
  const geometry=new THREE.CylinderGeometry(.045,.045,1,10)
  const bars:Array<THREE.Mesh<THREE.CylinderGeometry,THREE.MeshStandardMaterial>>=[]
  for(let i=0;i<96;i++){
   const mat=new THREE.MeshStandardMaterial({color:0xb5d2ee,metalness:.65,roughness:.23})
   const mesh=new THREE.Mesh(geometry,mat);mesh.userData.part=Math.floor(i/32);sculpture.add(mesh);bars.push(mesh)
  }
  const plinth=new THREE.Mesh(new THREE.CylinderGeometry(3.1,3.2,.12,80),new THREE.MeshStandardMaterial({color:0x173655,metalness:.7,roughness:.3}))
  plinth.position.y=-1.25;sculpture.add(plinth)
  const ringGeometry=new THREE.TorusGeometry(3.1,.009,6,100)
  const ring=new THREE.Mesh(ringGeometry,new THREE.MeshBasicMaterial({color:0xc19b4e}));ring.rotation.x=Math.PI/2;ring.position.y=-1.18;sculpture.add(ring)
  let angle=0,tilt=0,drag=false,lastX=0,lastY=0,startX=0,startY=0,frame=0
  reset.current=()=>{angle=0;tilt=0;selectedRef.current=null;setSelected(null)}
  const down=(e:PointerEvent)=>{drag=true;lastX=startX=e.clientX;lastY=startY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId)}
  const move=(e:PointerEvent)=>{if(!drag)return;angle+=(e.clientX-lastX)*.009;tilt=THREE.MathUtils.clamp(tilt+(e.clientY-lastY)*.004,-.35,.35);lastX=e.clientX;lastY=e.clientY}
  const up=(e:PointerEvent)=>{drag=false;if(Math.hypot(e.clientX-startX,e.clientY-startY)<6){const r=renderer.domElement.getBoundingClientRect();const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),camera);const hit=ray.intersectObjects(bars)[0];if(hit){selectedRef.current=hit.object.userData.part;setSelected(selectedRef.current)}}}
  const canvas=renderer.domElement;canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',()=>{drag=false})
  const resize=()=>{const w=el.clientWidth,h=el.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()};const observer=new ResizeObserver(resize);observer.observe(el);resize()
  const draw=()=>{frame=requestAnimationFrame(draw);const p=values.current.quiet?(values.current.progress>.35?1:0):values.current.progress
   sculpture.rotation.set(tilt,-.35+angle+p*.45,0)
   bars.forEach((bar,i)=>{const group=Math.floor(i/32),t=i/95,local=(i%32)/31;const a=t*Math.PI*5;const x0=Math.cos(a)*(1.2+t*.8),z0=Math.sin(a)*(1.2+t*.8);const x1=(group-1)*1.75+(local-.5)*1.35;const h0=.25+Math.sin(i*.67)**2*1.5;const h1=.25+Math.sin(local*Math.PI)*1.55;bar.position.set(THREE.MathUtils.lerp(x0,x1,p),THREE.MathUtils.lerp(Math.sin(a*.7)*.3,0,p),THREE.MathUtils.lerp(z0,Math.sin(local*Math.PI)*.35,p));bar.scale.y=THREE.MathUtils.lerp(h0,h1,p);bar.rotation.z=THREE.MathUtils.lerp(Math.sin(a)*.6,0,p);const base=new THREE.Color(0x96b7d9).lerp(new THREE.Color([0xffb525,0xf0d99e,0x81afcc][group]),p);bar.material.color.copy(base);bar.material.emissive.copy(base);bar.material.emissiveIntensity=selectedRef.current===group?.35:.02})
   renderer.render(scene,camera)
  };draw()
  const lost=(e:Event)=>{e.preventDefault();setFailed(true)};canvas.addEventListener('webglcontextlost',lost)
  return()=>{cancelAnimationFrame(frame);observer.disconnect();geometry.dispose();ringGeometry.dispose();bars.forEach(b=>b.material.dispose());plinth.geometry.dispose();(plinth.material as THREE.Material).dispose();(ring.material as THREE.Material).dispose();renderer.dispose();canvas.remove()}
 },[])
 const labels=['Recommendation','Reason','Constraint']
 return <div className="sculpture-block" onTouchStart={e=>e.stopPropagation()} onTouchMove={e=>e.stopPropagation()}>
 <div ref={host} className="sculpture-canvas" role="img" aria-label="Interactive three-dimensional voice sculpture: a tangled voice separates into three clear phrases. Drag to rotate."/>
 {failed&&<div className="sculpture-fallback">{labels.map(x=><span key={x}>{x}</span>)}</div>}
 <div className="sculpture-tools"><span>{failed?'Your answer, in three parts':'Drag to rotate · Tap a strand'}</span><button onClick={()=>reset.current()}>Reset view</button></div>
 <div className="sculpture-labels">{labels.map((label,i)=><button key={label} aria-pressed={selected===i} onClick={()=>{selectedRef.current=selected===i?null:i;setSelected(selectedRef.current)}}>{label}</button>)}</div>
 </div>
}
