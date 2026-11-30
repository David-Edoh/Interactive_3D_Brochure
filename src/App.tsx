import { useEffect, useRef, useState } from 'react'
import './App.css'
import ClarityPortal from './ClarityPortal'

const stops = [0, 1]
export default function App() {
 const rail = useRef<HTMLDivElement>(null)
 const touch=useRef(0)
 const [progress,setProgress]=useState(0)
 const [quiet,setQuiet]=useState(false)
 const [compare,setCompare]=useState(false)
 const [contents,setContents]=useState(false)
 const second=progress>.35
 const phase=quiet?(second?1:0):Math.min(1,Math.max(0,(progress-.15)/.8))
 const go=(n:number)=>rail.current?.scrollTo({left:n*(rail.current.scrollWidth-rail.current.clientWidth),behavior:quiet?'instant':'smooth'})
 useEffect(()=>{const m=matchMedia('(prefers-reduced-motion: reduce)');setQuiet(m.matches);const f=()=>setQuiet(m.matches);m.addEventListener('change',f);return()=>m.removeEventListener('change',f)},[])
 useEffect(()=>{const el=rail.current;if(!el)return;let timer:ReturnType<typeof setTimeout>;const onScroll=()=>{const p=el.scrollLeft/(el.scrollWidth-el.clientWidth);setProgress(p);clearTimeout(timer);timer=setTimeout(()=>{const nearest=p>=.5?1:0; if(Math.abs(p-nearest)>.002)go(nearest)},220)};el.addEventListener('scroll',onScroll);return()=>{el.removeEventListener('scroll',onScroll);clearTimeout(timer)}},[quiet])
 return <><header><a className="brand" href="https://isidoreai.com/lead-with-isidore/en?page=1">Lead<span>with Isidore™</span></a><nav><button onClick={()=>setContents(!contents)} aria-expanded={contents}>Contents</button><span>EN</span></nav></header>
 {contents&&<aside className="contents"><button onClick={()=>{go(0);setContents(false)}}>02 — The moment</button><button onClick={()=>{go(1);setContents(false)}}>03 — From vague to decisive</button><a href="https://isidoreai.com/lead-with-isidore/en?page=1">Return to the complete brochure</a></aside>}
 <main onKeyDown={e=>{if(e.key==='ArrowRight'){e.preventDefault();go(1)}if(e.key==='ArrowLeft'){e.preventDefault();go(0)}}}>
 <section onWheel={e=>{if(Math.abs(e.deltaX)>Math.abs(e.deltaY)&&rail.current)rail.current.scrollLeft+=e.deltaX}} onTouchStart={e=>{touch.current=e.touches[0].clientX}} onTouchMove={e=>{if(rail.current){const x=e.touches[0].clientX;rail.current.scrollLeft+=(touch.current-x)*3;touch.current=x}}} className={'stage '+(second?'resolved':'')+(quiet?' quiet':'')} aria-label="Interactive comparison of two executive responses">
 <div className="architecture" aria-hidden="true"><div/><div/><div/><div/><div/></div>
 <div className="stage-head"><span>Practice with Isidore</span><span>Illustrative conversation</span></div>
 <div className="intro"><h1>{second?'A clearer position.':'From thought to clarity.'}</h1><ClarityPortal progress={progress} quiet={quiet}/></div>
 <div className="conversation">
 <div className="speaker"><span className="speaker-symbol" aria-hidden="true">i</span><div><strong>Isidore</strong></div></div>
 <blockquote className="objection">“I’m not convinced.<br/>Why launch in phases now?”</blockquote>
 <div className="answer-wrap" style={{perspective:1000}}><article className="answer" style={{transform:quiet?'none':`rotateY(${(1-progress)*-3}deg) translateZ(${progress*35}px)`}}><div className="answer-top"><span>Your answer</span><span>{second?'Second attempt':'First attempt'}</span></div><div className="answer-layers"><p aria-hidden={second} className="answer-copy first" style={{opacity:1-Math.min(1,phase*3),transform:`translateY(${-phase*20}px)`}}>“We looked at the options carefully, and I think this is the right one.”</p><p aria-hidden={!second} className="answer-copy improved" style={{opacity:Math.min(1,phase*3),transform:`translateY(${(1-phase)*22}px)`}}>{[['I recommend launching in phases.','Recommendation'],['It protects margin,','Reason'],['and it’s the only rollout we can staff this quarter.','Constraint']].map(([text,label],i)=><span key={label} style={{color:phase>(i+1)*.24?'#fff5df':'#bdcbdd'}}>{text}<small style={{opacity:Math.max(0,Math.min(1,(phase-i*.24)*4))}}>{label}</small></span>)}</p></div></article></div>
 </div>
 <div className="stage-bottom"><span/><button className="motion" onClick={()=>setQuiet(!quiet)} aria-pressed={quiet}>{quiet?'Motion reduced':'Reduce motion'}</button><span>{second?'03':'02'} / 07</span></div>
 </section>
 <div className="controls"><div className="hint">Swipe to transform</div><div className="attempts">{stops.map(n=><button key={n} className={Number(second)===n?'active':''} onClick={()=>go(n)} aria-pressed={Number(second)===n}>{n?'Second attempt':'First attempt'}</button>)}</div><button className="next" onClick={()=>second?setCompare(true):go(1)}>{second?'Compare both answers':'See the second attempt'} <span aria-hidden="true">↗</span></button></div>
 <div className="scrollrail" ref={rail} tabIndex={0} aria-label="Scroll from first attempt to second attempt"><div className="scrollspace"><div/><div/></div></div>
 <footer><span>Lead with Isidore™ | Built by CompetitivIA</span></footer>
 </main>{compare&&<div className="overlay" onKeyDown={e=>{if(e.key==='Escape')setCompare(false)}} role="dialog" aria-modal="true" aria-label="Compare both attempts"><div className="comparison"><button autoFocus className="close" onClick={()=>setCompare(false)}>Close ×</button><p className="eyebrow">The same objection. Two responses.</p><h2>What changed?</h2><div className="compare-grid"><article><h3>First attempt</h3><p>“We looked at the options carefully, and I think this is the right one.”</p></article><article><h3>Second attempt</h3><p>“I recommend launching in phases. It protects margin, and it’s the only rollout we can staff this quarter.”</p></article></div><button className="next" onClick={()=>{setCompare(false);go(0)}}>Revisit the first attempt</button></div></div>}</>
}
