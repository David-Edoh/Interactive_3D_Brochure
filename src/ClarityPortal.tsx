import {useEffect,useRef,useState} from 'react'
import * as THREE from 'three'

/** The same six glass fragments become three paired statement panels through the portal. */
export default function ClarityPortal({progress,quiet}:{progress:number;quiet:boolean}){
 const host=useRef<HTMLDivElement>(null)
 const state=useRef({progress,quiet});state.current={progress,quiet}
 const [fallback,setFallback]=useState(false)
 useEffect(()=>{
 const el=host.current;if(!el)return
 let renderer:THREE.WebGLRenderer
 try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})}catch{setFallback(true);return}
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setClearColor(0x061a35,0);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.4
 el.appendChild(renderer.domElement)
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(32,1,.1,80)
 camera.position.set(0,1.7,12);camera.lookAt(0,0,0)
 scene.add(new THREE.HemisphereLight(0xc0dfff,0x102139,3))
 const key=new THREE.DirectionalLight(0xffe0a1,5);key.position.set(1,3,5);scene.add(key)
 const blue=new THREE.DirectionalLight(0x62bfff,4);blue.position.set(-4,2,2);scene.add(blue)
 const root=new THREE.Group();scene.add(root)
 const ring=new THREE.Group();root.add(ring);ring.rotation.y=-.4
 const gold=new THREE.MeshStandardMaterial({color:0xd99c38,metalness:.85,roughness:.18})
 const glow=new THREE.MeshBasicMaterial({color:0xffebc3})
 const ringGeo=new THREE.TorusGeometry(1.55,.075,16,100)
 const rim=new THREE.Mesh(ringGeo,gold);ring.add(rim)
 const glowGeo=new THREE.TorusGeometry(1.55,.022,10,100)
 const core=new THREE.Mesh(glowGeo,glow);core.position.z=.07;ring.add(core)
 const back=new THREE.Mesh(ringGeo,gold);back.position.z=-.22;ring.add(back)
 const haloGeo=new THREE.TorusGeometry(1.55,.16,12,100)
 const haloMat=new THREE.MeshBasicMaterial({color:0xffb329,transparent:true,opacity:.07,depthWrite:false})
 const halo=new THREE.Mesh(haloGeo,haloMat);ring.add(halo)
 const light=new THREE.PointLight(0xffbb53,25,8);light.position.set(.1,0,1);scene.add(light)
 const paneGeo=new THREE.BoxGeometry(1.25,.56,.12)
 const panes:THREE.Mesh<THREE.BoxGeometry,THREE.MeshPhysicalMaterial>[]=[]
 const edges:THREE.LineSegments[]=[]
 for(let i=0;i<6;i++){
 const mat=new THREE.MeshPhysicalMaterial({color:0x779eb8,metalness:.25,roughness:.12,transparent:true,opacity:.57,clearcoat:1,side:THREE.DoubleSide})
 const pane=new THREE.Mesh(paneGeo,mat);root.add(pane);panes.push(pane)
 const edge=new THREE.LineSegments(new THREE.EdgesGeometry(paneGeo),new THREE.LineBasicMaterial({color:0xcce9ff,transparent:true,opacity:.75}));pane.add(edge);edges.push(edge)
 }
 const floorGeo=new THREE.PlaneGeometry(18,12),floorMat=new THREE.MeshStandardMaterial({color:0x092540,metalness:.65,roughness:.3,transparent:true,opacity:.6})
 const floor=new THREE.Mesh(floorGeo,floorMat);floor.rotation.x=-Math.PI/2;floor.position.y=-1.7;scene.add(floor)
 const resize=()=>{const w=el.clientWidth,h=el.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()};const observer=new ResizeObserver(resize);observer.observe(el);resize()
 let frame=0,last=-1
 const smooth=(n:number)=>{n=THREE.MathUtils.clamp(n,0,1);return n*n*(3-2*n)}
 const draw=()=>{frame=requestAnimationFrame(draw);const p=state.current.quiet?(state.current.progress>.35?1:0):state.current.progress;if(p===last)return;last=p
 ring.position.x=1.2-p*2.4;ring.rotation.y=-.4+p*.8
 panes.forEach((pane,i)=>{const row=Math.floor(i/2),side=i%2;const t=smooth((p-row*.09)/.72)
 const x0=-2.2+side*.9+(row===1?-.25:.2),y0=1.05-row*1.0+(side?-.2:.2)
 const x1=.65+side*1.27,y1=.85-row*.85
 pane.position.set(THREE.MathUtils.lerp(x0,x1,t),THREE.MathUtils.lerp(y0,y1,t),Math.sin(t*Math.PI)*-.7+(1-t)*(side*.3))
 pane.rotation.set((1-t)*(.25-row*.19),(1-t)*(side?.4:-.35),(1-t)*(side?-.2:.28))
 pane.material.color.set(0x779eb8).lerp(new THREE.Color(0xa1b6c5),t)
 ;(edges[i].material as THREE.LineBasicMaterial).color.set(0xcce9ff).lerp(new THREE.Color(0xffd17c),t)
 });renderer.render(scene,camera)
 };draw()
 const lost=(e:Event)=>{e.preventDefault();setFallback(true)};renderer.domElement.addEventListener('webglcontextlost',lost)
 return()=>{cancelAnimationFrame(frame);observer.disconnect();paneGeo.dispose();ringGeo.dispose();glowGeo.dispose();haloGeo.dispose();floorGeo.dispose();floorMat.dispose();gold.dispose();glow.dispose();haloMat.dispose();panes.forEach(p=>p.material.dispose());edges.forEach(e=>{e.geometry.dispose();(e.material as THREE.Material).dispose()});renderer.dispose();renderer.domElement.remove()}
 },[])
 const p=quiet?(progress>.35?1:0):progress
 return <div className="portal-block">
 <div ref={host} className="portal-canvas" role="img" aria-label="Glass thought fragments pass through an amber portal and align into three clear statements as you scroll."/>
 {fallback&&<div className="portal-static"><span>Fragmented thoughts</span><b>◯</b><span>Recommendation<br/>Reason<br/>Constraint</span></div>}
 <div className="portal-words before" style={{opacity:Math.max(0,1-p*2.4)}} aria-hidden={p>.4}><span>“I think…”</span><span>“The options…”</span><span>“The right one…”</span></div>
 <div className="portal-words after" style={{opacity:Math.max(0,(p-.5)*2)}} aria-hidden={p<.7}><span>Recommendation</span><span>Reason</span><span>Constraint</span></div>
 <p className="portal-instruction">{p>.7?'A clear position, ready to defend.':'Scroll to bring your thoughts into focus.'}</p>
 </div>
}
