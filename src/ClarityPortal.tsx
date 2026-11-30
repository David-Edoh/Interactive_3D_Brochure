import {useEffect,useRef,useState} from 'react'
import * as THREE from 'three'
import {CSS3DRenderer,CSS3DObject} from 'three/addons/renderers/CSS3DRenderer.js'

export default function ClarityPortal({progress,quiet}:{progress:number;quiet:boolean}){
 const host=useRef<HTMLDivElement>(null),state=useRef({progress,quiet});state.current={progress,quiet}
 const [fallback,setFallback]=useState(false)
 useEffect(()=>{
 const el=host.current;if(!el)return
 let renderer:THREE.WebGLRenderer
 try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'})}catch{setFallback(true);return}
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setClearColor(0x000000,0);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05
 el.appendChild(renderer.domElement)
 const css=new CSS3DRenderer();css.domElement.className='glass-text-layer';el.appendChild(css.domElement)
 const scene=new THREE.Scene(),textScene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(31,1,.1,60)
 scene.background=null;
 camera.position.set(0,1.35,11.5);camera.lookAt(0,0,0)
 // Dark studio with bright softboxes: reflected light gives the clear glass
 // readable highlights without adding any visible canvas background.
 const pmrem=new THREE.PMREMGenerator(renderer),room=new THREE.Scene()
 room.background=new THREE.Color(0x030b19)
 const softboxes=[
 {position:[.5,0,6],size:[.35,8],color:0xffffff,intensity:18},
 {position:[-3,2,5],size:[1.1,7],color:0xc2eaff,intensity:9},
 {position:[4,1,3],size:[.55,6],color:0xffcc77,intensity:12},
 {position:[0,4,2],size:[7,.5],color:0xffffff,intensity:7},
 ]
 const studioLights=softboxes.map(({position,size,color,intensity})=>{
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(size[0],size[1]),new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(intensity),side:THREE.DoubleSide}))
 mesh.position.set(position[0],position[1],position[2]);mesh.lookAt(0,0,0);room.add(mesh);return mesh
 })
 const environment=pmrem.fromScene(room,.015);scene.environment=environment.texture
 scene.add(new THREE.HemisphereLight(0xcce8ff,0x152538,1.1))
 const key=new THREE.DirectionalLight(0xffe4b8,4);key.position.set(3,4,5);scene.add(key)
 const blue=new THREE.DirectionalLight(0x9bd4ff,3);blue.position.set(5,2,.4);scene.add(blue)
 const ring=new THREE.Group();scene.add(ring)
 // A translucent energy membrane sits inside the physical gold rim.
 const portalGeo=new THREE.CircleGeometry(1.55,96)
 const portalMat=new THREE.ShaderMaterial({
  uniforms:{uTime:{value:0}},
  transparent:true,depthWrite:false,side:THREE.DoubleSide,
  vertexShader:`varying vec2 vUv;
   void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`precision highp float;
   varying vec2 vUv;uniform float uTime;
   void main(){
    vec2 p=(vUv-.5)*2.0;
    float r=length(p),a=atan(p.y,p.x),t=uTime*.24;
    float edge=1.0-smoothstep(.97,1.0,r);
    float warp=sin(a*3.0-r*8.0+t)*.12+sin(a*5.0+r*11.0-t*.7)*.06;
    float spiral=.5+.5*sin(r*24.0-a*3.0+t*2.0+warp*6.0);
    float filaments=pow(spiral,9.0)*smoothstep(.12,.6,r);
    float ripple=pow(.5+.5*sin(r*47.0-t*2.5+warp*5.0),14.0);
    float rim=exp(-pow((r-.955)*34.0,2.0));
    float haze=(.5+.5*sin(a*2.0+r*9.0-t))*.16;
    vec3 color=mix(vec3(.008,.025,.10),vec3(.015,.18,.48),smoothstep(.05,.88,r));
    color+=vec3(.035,.42,.85)*(filaments*.65+ripple*.13+haze);
    color+=vec3(.25,.8,1.0)*rim*.85;
    float alpha=(.62+filaments*.18+rim*.18)*edge;
    gl_FragColor=vec4(color,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 })
 const portal=new THREE.Mesh(portalGeo,portalMat);portal.position.z=-.09;ring.add(portal)
 const portalLight=new THREE.PointLight(0x249dff,2.5,4);portalLight.position.z=.25;ring.add(portalLight)
 const gold=new THREE.MeshStandardMaterial({color:0xeab86d,metalness:1,roughness:.32,envMapIntensity:.35})
 const ringGeo=new THREE.TorusGeometry(1.62,.065,16,120)
 const rim=new THREE.Mesh(ringGeo,gold);ring.add(rim)
 const back=rim.clone();back.position.z=-.21;ring.add(back)
 const bandGeo=new THREE.CylinderGeometry(1.62,1.62,.21,100,1,true)
 const band=new THREE.Mesh(bandGeo,gold);band.rotation.x=Math.PI/2;band.position.z=-.105;ring.add(band)
 const glowGeo=new THREE.TorusGeometry(1.62,.025,12,120),glowMat=new THREE.MeshBasicMaterial({color:new THREE.Color(1.3,.65,.08)});const glow=new THREE.Mesh(glowGeo,glowMat);glow.position.z=.045;ring.add(glow)
 const auraGeo=new THREE.TorusGeometry(1.62,.11,12,100),auraMat=new THREE.MeshBasicMaterial({color:0xffb841,transparent:true,opacity:.06,depthWrite:false});ring.add(new THREE.Mesh(auraGeo,auraMat))
 // Layered transparent glow keeps the canvas alpha intact, including at its edges.
 const halos=Array.from({length:12},(_,i)=>{
 const geometry=new THREE.TorusGeometry(1.62,.035+i*.016,12,120)
 const material=new THREE.MeshBasicMaterial({color:0xffb52b,transparent:true,opacity:.018*(1-i/14),blending:THREE.AdditiveBlending,depthWrite:false})
 const mesh=new THREE.Mesh(geometry,material);mesh.position.z=.04;ring.add(mesh);return mesh
 })
 const lamp=new THREE.PointLight(0xffbc57,8,7);lamp.position.set(-3,2,.3);scene.add(lamp)
 // Both meshes have matching bevel topology. Their actual vertices interpolate from fractured to finished glass.
 const polygon=(points:number[][],depth=.18)=>{const shape=new THREE.Shape();points.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();return new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:.045,bevelSize:.035,bevelSegments:3,steps:1,curveSegments:1})}
 const targetPoints=[[-1.48,-.32],[0,-.32],[1.48,-.32],[1.48,.32],[0,.32],[-1.48,.32]]
 const shardPoints=[[-1.48,-.17],[-.5,-.45],[1.45,-.18],[1.12,.31],[-.48,.48],[-1.35,.2]]
 const fragments=Array.from({length:3},(_,i)=>{
 const g=polygon(shardPoints.map(([x,y])=>[x,y*(1+i*.06)])),target=polygon(targetPoints,1.1)
 const start=Float32Array.from(g.attributes.position.array),end=Float32Array.from(target.attributes.position.array);target.dispose()
 const mat=new THREE.MeshPhysicalMaterial({color:0x17344b,metalness:0,roughness:.055,transparent:true,opacity:.58,transmission:.35,thickness:.28,ior:1.65,specularIntensity:.35,attenuationColor:new THREE.Color(0x8ec6e8),attenuationDistance:5,clearcoat:.2,clearcoatRoughness:.06,envMapIntensity:.6})
 const mesh=new THREE.Mesh(g,mat);scene.add(mesh)
 const edge=new THREE.LineSegments(new THREE.EdgesGeometry(g,24),new THREE.LineBasicMaterial({color:0xb8e6ff,transparent:true,opacity:.21}));mesh.add(edge)
 const label=document.createElement('div');label.className='glass-label';const text=new CSS3DObject(label);text.scale.setScalar(.004);textScene.add(text)
 return {mesh,edge,label,text,start,end}
 })
 const chips:THREE.Mesh[]=[]
 for(let i=0;i<7;i++){const geometry=polygon([[-.15,-.05],[.07,-.12],[.21,.04],[.03,.16]]);const chip=new THREE.Mesh(geometry,fragments[0].mesh.material);scene.add(chip);chips.push(chip)}
 const bounds=fragments.map(()=>new THREE.Box3())
 let frame=0,last=-1,lastQuiet=false,portalTick=performance.now()
 const started=performance.now(),reducedMotion=window.matchMedia("(prefers-reduced-motion: reduce)")
 const resize=()=>{const w=el.clientWidth,h=el.clientHeight;renderer.setSize(w,h);css.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();last=-1};const observer=new ResizeObserver(resize);observer.observe(el);resize()
 const smooth=(n:number)=>{n=THREE.MathUtils.clamp(n,0,1);return n*n*(3-2*n)}
 const before=['I think…','The options…','The right one…'],after=['Recommendation','Reason','Constraint']
 const draw=()=>{
 frame=requestAnimationFrame(draw)
 const quiet=state.current.quiet||reducedMotion.matches
 const now=performance.now(),portalDelta=Math.min((now-portalTick)/1000,.05);portalTick=now
 if(!quiet&&!document.hidden)portalMat.uniforms.uTime.value+=portalDelta
 const p=quiet?(state.current.progress>.35?1:0):state.current.progress
 const changed=last!==p
 if(quiet&&!changed&&lastQuiet===quiet)return
 last=p;lastQuiet=quiet
 const seconds=(performance.now()-started)/1000
 const motion=quiet?0:1
 const orderlyBob=Math.sin(seconds*.85)*.10*motion
 ring.position.set(1.5-p*3,0,-.35);ring.rotation.y=-1.03+p*.12
 fragments.forEach(({mesh,edge,label,start,end},i)=>{const t=smooth((p-i*.07)/.78);const shape=smooth((t-.3)/.45)
 if(changed){const attr=mesh.geometry.attributes.position;for(let j=0;j<attr.array.length;j++)attr.array[j]=THREE.MathUtils.lerp(start[j],end[j],shape);attr.needsUpdate=true;mesh.geometry.computeVertexNormals();mesh.geometry.computeBoundingBox();mesh.material.thickness=THREE.MathUtils.lerp(.28,1.2,shape);edge.geometry.dispose();edge.geometry=new THREE.EdgesGeometry(mesh.geometry,24)}
 mesh.position.set(THREE.MathUtils.lerp(-1.3+(i===1?-.25:.15),.95,t),.95-i*.91,Math.sin(t*Math.PI)*-.65-t*.9)
 mesh.rotation.set(THREE.MathUtils.lerp(.06-i*.04,0,t),THREE.MathUtils.lerp(i%2?.18:-.2,0,t),(1-t)*[.12,-.14,.08][i])
 // Independent, slow trajectories converge into one aligned floating stack.
 const loose=(1-t)*motion,phase=i*2.37
 mesh.position.x+=loose*(Math.sin(seconds*(.53+i*.09)+phase)*.075+Math.sin(seconds*.31+phase)*.025)
 mesh.position.y+=loose*Math.sin(seconds*(.72+i*.11)+phase)*.065+t*orderlyBob
 mesh.position.z+=loose*Math.sin(seconds*.48+phase)*.07
 mesh.rotation.x+=loose*Math.sin(seconds*.57+phase)*.025
 mesh.rotation.y+=loose*Math.sin(seconds*.43+phase)*.035
 mesh.rotation.z+=loose*Math.sin(seconds*.61+phase)*.025
 mesh.updateMatrixWorld()
 label.textContent=t>.55?after[i]:before[i];label.style.opacity=String(1-Math.sin(t*Math.PI)**12*.9)
 })
 // Keep a real world-space gap between moving solids, including their bevels.
 // Recenter the resolved stack so separation does not drift the composition.
 fragments.forEach(({mesh},i)=>{
 bounds[i].setFromObject(mesh,true)
 if(i>0){
 const overlap=bounds[i].max.y+.14-bounds[i-1].min.y
 if(overlap>0){mesh.position.y-=overlap;mesh.updateMatrixWorld();bounds[i].translate(new THREE.Vector3(0,-overlap,0))}
 }
 })
 const centerOffset=.04+smooth(p)*orderlyBob-(bounds[0].max.y+bounds[2].min.y)/2
 fragments.forEach(({mesh,text},i)=>{
 mesh.position.y+=centerOffset;bounds[i].translate(new THREE.Vector3(0,centerOffset,0))
 mesh.updateMatrixWorld();text.position.copy(mesh.localToWorld(new THREE.Vector3(0,0,(mesh.geometry.boundingBox?.max.z??.225)+.02)));text.quaternion.copy(mesh.quaternion)
 })
 // Small debris stays in separate lanes above and below the thought panels.
 chips.forEach((chip,i)=>{
 const top=i<4,index=top?i:i-4
 chip.position.set(-2.65+index*.72,top?bounds[0].max.y+.42:bounds[2].min.y-.42,-.1)
 chip.position.y+=motion*Math.sin(seconds*(.65+i*.06)+i*1.7)*.045
 chip.position.x+=motion*Math.sin(seconds*.45+i*2.1)*.035
 chip.rotation.set(i*.4+motion*Math.sin(seconds*.4+i)*.08,i*.7,i*.9+motion*Math.sin(seconds*.5+i)*.09)
 chip.scale.setScalar(Math.max(.001,1-smooth(p*1.7)))
 })

 renderer.render(scene,camera);css.render(textScene,camera)
 };draw()
 const lost=(e:Event)=>{e.preventDefault();setFallback(true)};renderer.domElement.addEventListener('webglcontextlost',lost)
 return()=>{cancelAnimationFrame(frame);observer.disconnect();fragments.forEach(f=>{f.edge.geometry.dispose();f.edge.material.dispose();f.mesh.geometry.dispose();f.mesh.material.dispose()});chips.forEach(c=>c.geometry.dispose());halos.forEach(h=>{h.geometry.dispose();h.material.dispose()});portalGeo.dispose();portalMat.dispose();ringGeo.dispose();bandGeo.dispose();glowGeo.dispose();auraGeo.dispose();gold.dispose();glowMat.dispose();auraMat.dispose();environment.dispose();studioLights.forEach(light=>{light.geometry.dispose();light.material.dispose()});pmrem.dispose();renderer.dispose();renderer.domElement.remove();css.domElement.remove()}
 },[])
 return <div className="portal-block"><div ref={host} className="portal-canvas" aria-label="Beveled glass fragments become three polished panels through a swirling blue energy portal with a gold rim."/>{fallback&&<div className="portal-static"><span>Fragmented thoughts</span><b>◯</b><span>Recommendation<br/>Reason<br/>Constraint</span></div>}</div>
}
