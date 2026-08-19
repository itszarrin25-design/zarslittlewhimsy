export default function WhimsyAmbient(){
 const sparkles=Array.from({length:14},(_,i)=>i);
 return <div className="ambient" aria-hidden="true">
  {sparkles.map(i=><i key={i} className={`twinkle twinkle-${i+1}`}>✦</i>)}
  <i className="firefly f1"/><i className="firefly f2"/><i className="firefly f3"/>
  <span className="drift-leaf leaf-one">❧</span><span className="drift-leaf leaf-two">❧</span>
  <span className="tiny-butterfly">⋈</span>
 </div>
}
