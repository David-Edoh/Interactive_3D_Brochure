import {useEffect,useRef,useState} from 'react'
import * as THREE from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {CSS3DRenderer,CSS3DObject} from 'three/addons/renderers/CSS3DRenderer.js'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js'
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js'
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js'
import {Reflector} from 'three/addons/objects/Reflector.js'

export default function ClarityPortal({progress,quiet}:{progress:number;quiet:boolean}){
 const host=useRef<HTMLDivElement>(null),state=useRef({progress,quiet});state.current={progress,quiet}
 const [fallback,setFallback]=useState(false)
 useEffect(()=>{
 const el=host.current;if(!el)return
 let renderer:THREE.WebGLRenderer
 try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})}catch{setFallback(true);return}
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setClearColor(0x061a35,0);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05
 el.appendChild(renderer.domElement)
 const css=new CSS3DRenderer();css.domElement.className='glass-text-layer';el.appendChild(css.domElement)
 const scene=new THREE.Scene(),textScene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(31,1,.1,60)
 scene.background=new THREE.Color(0x061a35);
 camera.position.set(0,1.35,11.5);camera.lookAt(0,0,0)
 const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment(),environment=pmrem.fromScene(room,.03);scene.environment=environment.texture
 const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));const bloom=new UnrealBloomPass(new THREE.Vector2(512,512),.55,.25,2.5);composer.addPass(bloom);composer.addPass(new OutputPass())
 scene.add(new THREE.HemisphereLight(0xcce8ff,0x152538,1.1))
 const key=new THREE.DirectionalLight(0xffe4b8,4);key.position.set(3,4,5);scene.add(key)
 const blue=new THREE.DirectionalLight(0x9bd4ff,3);blue.position.set(-4,2,3);scene.add(blue)
 const ring=new THREE.Group();scene.add(ring)
 const gold=new THREE.MeshStandardMaterial({color:0xeab86d,metalness:1,roughness:.18,envMapIntensity:1.5})
 const ringGeo=new THREE.TorusGeometry(1.62,.065,16,120)
 const rim=new THREE.Mesh(ringGeo,gold);ring.add(rim)
 const back=rim.clone();back.position.z=-.21;ring.add(back)
 const bandGeo=new THREE.CylinderGeometry(1.62,1.62,.21,100,1,true)
 const band=new THREE.Mesh(bandGeo,gold);band.rotation.x=Math.PI/2;band.position.z=-.105;ring.add(band)
 const glowGeo=new THREE.TorusGeometry(1.62,.025,12,120),glowMat=new THREE.MeshBasicMaterial({color:new THREE.Color(5,2.8,.45)});const glow=new THREE.Mesh(glowGeo,glowMat);glow.position.z=.045;ring.add(glow)
 const auraGeo=new THREE.TorusGeometry(1.62,.11,12,100),auraMat=new THREE.MeshBasicMaterial({color:0xffb841,transparent:true,opacity:.06,depthWrite:false});ring.add(new THREE.Mesh(auraGeo,auraMat))
 const lamp=new THREE.PointLight(0xffbc57,8,7);lamp.position.set(1,0,1.5);scene.add(lamp)
 // Both meshes have matching bevel topology. Their actual vertices interpolate from fractured to finished glass.
 const polygon=(points:number[][])=>{const shape=new THREE.Shape();points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();return new THREE.ExtrudeGeometry(shape,{depth:.18,bevelEnabled:true,bevelThickness:.045,bevelSize:.035,bevelSegments:3,steps:1,curveSegments:1})}
 const targetPoints=[[-1.48,-.32],[0,-.32],[1.48,-.32],[1.48,.32],[0,.32],[-1.48,.32]]
 const shardPoints=[[-1.48,-.17],[-.5,-.45],[1.45,-.18],[1.12,.31],[-.48,.48],[-1.35,.2]]
 const fragments=Array.from({length:3},(_,i)=>{
 const g=polygon(shardPoints.map(([x,y])=>[x,y*(1+i*.06)])),target=polygon(targetPoints)
 const start=Float32Array.from(g.attributes.position.array),end=Float32Array.from(target.attributes.position.array);target.dispose()
 const mat=new THREE.MeshPhysicalMaterial({color:0xe5f4ff,metalness:0,roughness:.025,transparent:true,opacity:.64,transmission:1,thickness:.28,ior:1.5,attenuationColor:new THREE.Color(0x5b9bbd),attenuationDistance:3.5,clearcoat:1,clearcoatRoughness:.025,envMapIntensity:.9})
 const mesh=new THREE.Mesh(g,mat);scene.add(mesh)
 const label=document.createElement('div');label.className='glass-label';const text=new CSS3DObject(label);text.scale.setScalar(.004);textScene.add(text)
 return {mesh,label,text,start,end}
 })
 const chips:THREE.Mesh[]=[]
 for(let i=0;i<7;i++){const geometry=polygon([[-.15,-.05],[.07,-.12],[.21,.04],[.03,.16]]);const chip=new THREE.Mesh(geometry,fragments[0].mesh.material);scene.add(chip);chips.push(chip)}
 const floorGeo=new THREE.PlaneGeometry(15,10),floor=new Reflector(floorGeo,{textureWidth:512,textureHeight:512,color:0x071421,clipBias:.003});floor.rotation.x=-Math.PI/2;floor.position.y=-1.95;(floor.material as THREE.Material).transparent=true;(floor.material as THREE.Material).opacity=.24;scene.add(floor)
 let frame=0,last=-1
 const resize=()=>{const w=el.clientWidth,h=el.clientHeight;renderer.setSize(w,h);composer.setSize(w,h);css.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();last=-1};const observer=new ResizeObserver(resize);observer.observe(el);resize()
 const smooth=(n:number)=>{n=THREE.MathUtils.clamp(n,0,1);return n*n*(3-2*n)}
 const before=['I think…','The options…','The right one…'],after=['Recommendation','Reason','Constraint']
 const draw=()=>{frame=requestAnimationFrame(draw);const p=state.current.quiet?(state.current.progress>.35?1:0):state.current.progress;if(last===p)return;last=p
 ring.position.set(1.5-p*3,0,-.35);ring.rotation.y=-.45+p*.85
 fragments.forEach(({mesh,label,text,start,end},i)=>{const t=smooth((p-i*.07)/.78);const shape=smooth((t-.3)/.45)
 const attr=mesh.geometry.attributes.position;for(let j=0;j<attr.array.length;j++)attr.array[j]=THREE.MathUtils.lerp(start[j],end[j],shape);attr.needsUpdate=true;mesh.geometry.computeVertexNormals()
 mesh.position.set(THREE.MathUtils.lerp(-1.3+(i===1?-.25:.15),1.15,t),.95-i*.91,Math.sin(t*Math.PI)*-.65)
 mesh.rotation.set((1-t)*(.06-i*.04),THREE.MathUtils.lerp(i%2?.18:-.2,-.09,t),(1-t)*[.12,-.14,.08][i])
 mesh.updateMatrixWorld();text.position.copy(mesh.localToWorld(new THREE.Vector3(0,0,.245)));text.quaternion.copy(mesh.quaternion)
 label.textContent=t>.55?after[i]:before[i];label.style.opacity=String(1-Math.sin(t*Math.PI)**12*.9)
 })
 chips.forEach((chip,i)=>{chip.position.set(-2.6+(i%3)*1.5+p*3,1.65-Math.floor(i/3)*1.65,-.1);chip.rotation.set(i*.4,i*.7,i*.9);chip.scale.setScalar(Math.max(.001,1-smooth(p*1.7)))})
 composer.render();css.render(textScene,camera)
 };draw()
 const lost=(e:Event)=>{e.preventDefault();setFallback(true)};renderer.domElement.addEventListener('webglcontextlost',lost)
 return()=>{cancelAnimationFrame(frame);observer.disconnect();fragments.forEach(f=>{f.mesh.geometry.dispose();f.mesh.material.dispose()});chips.forEach(c=>c.geometry.dispose());floor.dispose();floorGeo.dispose();ringGeo.dispose();bandGeo.dispose();glowGeo.dispose();auraGeo.dispose();gold.dispose();glowMat.dispose();auraMat.dispose();composer.dispose();bloom.dispose();environment.dispose();room.dispose();pmrem.dispose();renderer.dispose();renderer.domElement.remove();css.domElement.remove()}
 },[])
 return <div className="portal-block"><div ref={host} className="portal-canvas" aria-label="Beveled glass fragments become three polished panels through an amber portal."/>{fallback&&<div className="portal-static"><span>Fragmented thoughts</span><b>◯</b><span>Recommendation<br/>Reason<br/>Constraint</span></div>}</div>
}
