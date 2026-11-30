import { useEffect, useRef } from 'react'

type Point = [number, number, number]
// Stylized continent outlines, sampled into a spherical dot field.
const land = [
 [[-17,36],[10,37],[34,30],[44,12],[51,11],[42,-12],[31,-35],[18,-35],[10,-18],[-2,4],[-17,15]],
 [[-10,36],[-10,58],[5,72],[30,70],[40,55],[60,60],[90,76],[150,70],[179,58],[155,42],[130,34],[120,20],[107,1],[98,6],[80,28],[73,8],[61,24],[43,12],[34,30],[20,40]],
 [[-168,70],[-130,73],[-110,80],[-62,55],[-53,47],[-80,25],[-87,16],[-78,8],[-100,18],[-117,32],[-130,51],[-166,60]],
 [[-81,12],[-62,10],[-49,-2],[-35,-8],[-42,-24],[-55,-39],[-68,-55],[-75,-43],[-72,-17],[-81,-4]],
 [[112,-11],[135,-11],[145,-17],[154,-28],[145,-39],[130,-34],[114,-35]],
 [[-54,59],[-42,61],[-20,79],[-45,84],[-62,76]],
 [[46,-13],[51,-16],[47,-26],[43,-23]],
 [[129,31],[141,45],[145,43],[140,33]],
 [[96,5],[119,-3],[132,-7],[111,-8]],
 [[166,-34],[178,-38],[169,-47],[164,-45]],
]
function inside(x: number, y: number, polygon: number[][]) {
 let result = false
 for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
  const [xi, yi] = polygon[i], [xj, yj] = polygon[j]
  if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) result = !result
 }
 return result
}
function sphere(lon: number, lat: number): Point {
 const a = lon * Math.PI / 180, b = lat * Math.PI / 180
 return [Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)]
}
const dots: Point[] = []
for (let lat = -68; lat < 84; lat += 1.8) {
 const step = 1.8 / Math.cos(lat * Math.PI / 180)
 for (let lon = -180; lon < 180; lon += step) {
  if (land.some(polygon => inside(lon, lat, polygon))) dots.push(sphere(lon, lat))
 }
}
const nodes = Array.from({ length: 85 }, (_, i) => {
 const y = 1 - 2 * (i + .5) / 85, a = i * 2.399963
 return [Math.sqrt(1-y*y)*Math.sin(a), y, Math.sqrt(1-y*y)*Math.cos(a)] as Point
})
const links: [number, number][] = []
nodes.forEach((a, i) => nodes.forEach((b, j) => {
 const distance = Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
 if (j > i && distance < .47) links.push([i,j])
}))

export default function GlobeBackground({ paused }: { paused: boolean }) {
 const canvas = useRef<HTMLCanvasElement>(null)
 const frozen = useRef(paused)
 frozen.current = paused
 useEffect(() => {
  const el = canvas.current, ctx = el?.getContext('2d')
  if (!el || !ctx) return
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let w = 0, h = 0, frame = 0, time = 0, last = 0, dirty = true, visible = true
  const resize = () => {
   w = el.clientWidth; h = el.clientHeight
   const dpr = Math.min(devicePixelRatio, 1.5)
   el.width = Math.round(w*dpr); el.height = Math.round(h*dpr)
   ctx.setTransform(dpr,0,0,dpr,0,0); dirty = true
  }
  const observer = new ResizeObserver(resize); observer.observe(el); resize()
  const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; last = 0 })
  intersection.observe(el)
  const draw = (now: number) => {
   frame = requestAnimationFrame(draw)
   if (document.hidden || !visible) { last = 0; return }
   if (last && now-last < 33) return
   const dt = last ? Math.min((now-last)/1000,.1) : 0; last = now
   const still = frozen.current || reduced.matches
   if (still && !dirty) return
   if (!still) time += dt
   dirty = false
   ctx.clearRect(0,0,w,h)
   const mobile = w < 800
   const radius = mobile ? Math.min(w*.86,410) : Math.min(h*.76,w*.43)
   const cx = mobile ? w*.21 : w*.18, cy = mobile ? Math.min(h*.32,380) : h*.51
   // One full turn takes just over five minutes.
   const angle = -.38 + time*.02, c = Math.cos(angle), s = Math.sin(angle)
   const project = (p: Point) => {
    const x = p[0]*c+p[2]*s, z = p[2]*c-p[0]*s
    const y = p[1]*.985+x*.173, xx = x*.985-p[1]*.173
    return {x:cx+xx*radius,y:cy-y*radius,z}
   }
   for (const p of dots) {
    const q = project(p)
    if (q.z < 0) continue
    ctx.fillStyle = `rgba(153,190,220,${.12+.35*q.z})`
    ctx.beginPath(); ctx.arc(q.x,q.y,(mobile?.9:1.25)*(.55+q.z*.45),0,Math.PI*2); ctx.fill()
   }
   const drifting = nodes.map((p,i): Point => {
    const a = Math.sin(time*.12+i*1.7)*.022, c = Math.cos(a), s = Math.sin(a)
    return [p[0]*c-p[1]*s,p[0]*s+p[1]*c,p[2]]
   })
   for (let k = 0; k < links.length; k++) {
    const [i,j] = links[k], a = drifting[i], b = drifting[j]
    const along = (t: number): Point => {
     const p = a.map((n,d)=>n*(1-t)+b[d]*t) as Point
     const length = Math.hypot(...p)
     return p.map(n=>n/length*1.015) as Point
    }
    ctx.beginPath(); let connected = false
    for (let n = 0; n <= 12; n++) {
     const q = project(along(n/12))
     if (q.z < .02) { connected = false; continue }
     if (connected) ctx.lineTo(q.x,q.y); else ctx.moveTo(q.x,q.y)
     connected = true
    }
    ctx.strokeStyle='rgba(142,184,215,.19)';ctx.lineWidth=.65;ctx.stroke()
    const q = project(along((time*.035+k*.137)%1))
    if (q.z > .02 && k%3===0) {
     ctx.fillStyle=`rgba(194,219,236,${q.z*.5})`
     ctx.beginPath();ctx.arc(q.x,q.y,1.7,0,Math.PI*2);ctx.fill()
    }
   }
   drifting.forEach(p=>{
    const q=project(p);if(q.z<.02)return
    ctx.fillStyle=`rgba(164,199,224,${.18+q.z*.35})`
    ctx.beginPath();ctx.arc(q.x,q.y,2+q.z*1.8,0,Math.PI*2);ctx.fill()
   })
  }
  frame=requestAnimationFrame(draw)
  return()=>{cancelAnimationFrame(frame);observer.disconnect();intersection.disconnect()}
 },[])
 return <canvas ref={canvas} className="globe-background" aria-hidden="true" />
}
