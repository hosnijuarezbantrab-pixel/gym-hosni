import re,sys
S='/tmp/claude-0/s/307434345204/scratchpad/orig.jsx'
js=open(S,encoding='utf-8').read()
def rep(old,new,count=1,regex=False):
    global js
    if regex:
        js,n=re.subn(old,new,js,flags=re.S)
    else:
        n=js.count(old); js=js.replace(old,new)
    if n!=count: sys.exit(f"MISMATCH ({n}!={count}): {old[:70]}")

rep('const {useState,useEffect,useRef,useCallback,useMemo}=React;',
 'import {useState,useEffect,useRef,useCallback,useMemo} from "react";\nimport {weekKey,getSet,saveSet,removeSet,prevSet,weekDone,stats,exportJSON,importJSON,clearAll,askPersist,storageOk} from "./storage.js";')
rep('const G="https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises";\n','')
# imágenes locales: `${G}/Name/0.jpg` -> "/img/Name.jpg"
js,n=re.subn(r'`\$\{G\}/([^`/]+)/0\.jpg`',r'"/img/\1.jpg"',js); print("imgs",n)
rep('ReactDOM.createRoot(document.getElementById("root")).render(<App/>);','export default App;')

# ---- SetRow
rep('function SetRow({s,si,total,done,onDone,exName,onTU}){','function SetRow({s,si,total,done,onDone,onUndo,prev,exName,onTU}){')
rep(' const [kg,setKg]=useState("");\n',' const [kg,setKg]=useState("");\n const [rp,setRp]=useState("");\n const kgR=useRef("");const rpR=useRef("");\n kgR.current=kg;rpR.current=rp;\n')
rep('onDone&&onDone(kg);};','onDone&&onDone(kgR.current,rpR.current);};')
rep('<div style={{fontFamily:"monospace",fontSize:12,color:C.goldL}}>{done||"—"}<span style={{fontSize:9,color:C.muted}}>kg</span></div>',
 '<div style={{fontFamily:"monospace",fontSize:12,color:C.goldL}}>{done.kg??"—"}<span style={{fontSize:9,color:C.muted}}>kg</span>{done.reps!=null&&<span style={{fontSize:11,color:C.text}}> ×{done.reps}</span>}</div>\n    <button onClick={onUndo} aria-label="Deshacer set" style={{background:C.dim,color:C.muted,borderRadius:8,width:30,height:30,fontSize:14,flexShrink:0}}>↺</button>')
rep(r'<input type="number" placeholder="kg" value=\{kg\} onChange=\{e=>setKg\(e\.target\.value\)\}\s*style=\{\{width:50,(.*?)\}\}/>',
 r'<input type="number" inputMode="decimal" min="0" max="1000" placeholder={prev&&prev.kg!=null?String(prev.kg):"kg"} value={kg} onChange={e=>setKg(e.target.value)}\n     style={{width:50,\1}}/>\n    <input type="number" inputMode="numeric" min="0" max="1000" placeholder={prev&&prev.reps!=null?String(prev.reps):"rep"} value={rp} onChange={e=>setRp(e.target.value)}\n     style={{width:42,\1}}/>',regex=True)
rep('<div style={{fontSize:10,color:C.muted,marginTop:1}}>{s.load}{s.note?" · "+s.note:""}</div>',
 '<div style={{fontSize:10,color:C.muted,marginTop:1}}>{s.load}{s.note?" · "+s.note:""}</div>\n     {prev&&<div style={{fontSize:10,color:C.teal,marginTop:2}}>↩ {prev.wk.slice(5)}: {prev.kg??"—"}kg × {prev.reps??"—"}</div>}')

# ---- ExCard
rep('function ExCard({ex,xk,onSetDone,onTU,onPreview}){','function ExCard({ex,xk,di,onSetDone,onSetUndo,onTU,onPreview}){')
rep(' const [done,setDone]=useState({});\n',
 ' const [done,setDone]=useState(()=>{const o={};const w=weekKey();ex.sets.forEach((_,si)=>{const r=getSet(w,di,xk,si);if(r)o[si]={kg:r.kg,reps:r.reps};});return o;});\n const [prevs,setPrevs]=useState([]);\n useEffect(()=>{if(open){const w=weekKey();setPrevs(ex.sets.map((_,si)=>prevSet(w,di,xk,si)));}},[open,di,xk]);\n')
rep(r' const mark=useCallback\(\(si,kg\)=>\{.*?\},\[done,xk,onSetDone\]\);',
 ''' const mark=useCallback((si,kg,reps)=>{
  if(!(si in done)){
   const k=kg===""||kg==null?null:Number(kg);
   const r=reps===""||reps==null?null:Number(reps);
   const sk=Number.isFinite(k)?k:null, sr=Number.isFinite(r)?r:null;
   saveSet(weekKey(),di,xk,si,sk,sr);
   setDone(p=>({...p,[si]:{kg:sk,reps:sr}}));
   onSetDone&&onSetDone(`${xk}-${si}`);
  }
 },[done,xk,di,onSetDone]);
 const undo=useCallback(si=>{
  removeSet(weekKey(),di,xk,si);
  setDone(p=>{const n={...p};delete n[si];return n;});
  onSetUndo&&onSetUndo(`${xk}-${si}`);
 },[xk,di,onSetUndo]);''',regex=True)
rep('<SetRow key={`${xk}-${si}`} s={set} si={si} total={total} done={si in done?done[si]:false}\n       onDone={kg=>mark(si,kg)} exName={cleanName} onTU={onTU}/>',
    '<SetRow key={`${xk}-${si}-${si in done?1:0}`} s={set} si={si} total={total} done={si in done?done[si]:false} prev={prevs[si]||null}\n       onDone={(kg,rp)=>mark(si,kg,rp)} onUndo={()=>undo(si)} exName={cleanName} onTU={onTU}/>')

# ---- App
rep('const [gDone,setGDone]=useState(new Set());','const [gDone,setGDone]=useState(()=>weekDone(weekKey()));')
rep(' const onTU=useCallback(info=>setFTimer(info),[]);',
 ' const onSetUndo=useCallback(k=>{setGDone(p=>{const n=new Set(p);n.delete(`${di}-${k}`);return n;});},[di]);\n const onTU=useCallback(info=>setFTimer(info),[]);')
rep('<ExCard key={`${di}-${bi}-${ei}`} ex={ex} xk={`${bi}-${ei}`} onSetDone={onSetDone}','<ExCard key={`${di}-${bi}-${ei}`} ex={ex} xk={`${bi}-${ei}`} di={di} onSetDone={onSetDone} onSetUndo={onSetUndo}')
rep('UPPER/LOWER v4.0','UPPER/LOWER v5.0')
rep('["stack","💊","STACK"]]','["stack","💊","STACK"],["data","💾","DATOS"]]')
rep('   {/* TRAINING */}','   {tab==="data"&&<DataTab/>}\n\n   {/* TRAINING */}')

DATA='''
/* Datos: respaldo, importación y estado del almacenamiento */
function DataTab(){
 const [msg,setMsg]=useState(null);
 const [st,setSt]=useState(stats());
 const [persist,setPersist]=useState(null);
 const [armed,setArmed]=useState(false);
 const fileRef=useRef(null);
 useEffect(()=>{try{navigator.storage?.persisted?.().then(setPersist);}catch{}},[]);
 const btn=(bg)=>({background:bg,color:"#fff",borderRadius:10,padding:"13px 14px",fontSize:13,fontWeight:700,width:"100%",marginBottom:8});
 const doExport=async()=>{
  const txt=exportJSON();
  const name=`gym-hosni-${new Date().toISOString().slice(0,10)}.json`;
  const file=new File([txt],name,{type:"application/json"});
  try{
   if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:name});setMsg({ok:true,t:"Respaldo compartido"});return;}
  }catch(e){if(e&&e.name==="AbortError")return;}
  const url=URL.createObjectURL(file);const a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2000);setMsg({ok:true,t:"Respaldo descargado: "+name});
 };
 const doImport=async e=>{
  const f=e.target.files&&e.target.files[0];e.target.value="";if(!f)return;
  try{const r=importJSON(await f.text());setSt(stats());setMsg({ok:true,t:`Importados ${r.ok} sets${r.skipped?` · ${r.skipped} descartados`:""}. Recargando…`});setTimeout(()=>location.reload(),900);}
  catch(err){setMsg({ok:false,t:err.message||"Error al importar"});}
 };
 const doPersist=async()=>{const p=await askPersist();setPersist(p);setMsg({ok:p,t:p?"Almacenamiento protegido":"El navegador no lo concedió (instala la app en la pantalla de inicio e inténtalo de nuevo)"});};
 const doClear=()=>{if(!armed){setArmed(true);setTimeout(()=>setArmed(false),4000);return;}clearAll();setSt(stats());setArmed(false);setMsg({ok:true,t:"Datos borrados. Recargando…"});setTimeout(()=>location.reload(),700);};
 return(
  <div className="fade" style={{padding:"14px"}}>
   <div style={{background:C.card,border:`1px solid ${C.border}`,borderRadius:12,padding:"14px",marginBottom:12}}>
    <div style={{fontSize:9,color:C.gold,letterSpacing:"2px",fontWeight:700,marginBottom:8}}>💾 TUS DATOS (SOLO EN ESTE DISPOSITIVO)</div>
    <div style={{fontSize:13,color:C.text,lineHeight:1.7}}>{st.sets} sets guardados · {st.weeks} semana(s)<br/>Semana actual: {weekKey()}</div>
    <div style={{fontSize:11,color:C.muted,marginTop:6,lineHeight:1.5}}>Safari y la app instalada guardan datos por separado, y el sistema puede borrarlos si no usas la app. Exporta un respaldo cada semana.</div>
    {!storageOk()&&<div style={{fontSize:11,color:C.red,marginTop:6}}>⚠ El almacenamiento está bloqueado: los datos solo duran mientras la app esté abierta.</div>}
   </div>
   <button onClick={doExport} style={btn(C.blue)}>⬇ Exportar respaldo (.json)</button>
   <button onClick={()=>fileRef.current&&fileRef.current.click()} style={btn(C.teal)}>⬆ Importar respaldo</button>
   <input ref={fileRef} type="file" accept="application/json,.json" onChange={doImport} style={{display:"none"}}/>
   <button onClick={doPersist} style={btn(persist?C.green:C.purple)}>{persist?"✓ Almacenamiento protegido":"🔒 Proteger almacenamiento"}</button>
   <button onClick={doClear} style={btn(armed?C.red:C.dim)}>{armed?"Toca otra vez para BORRAR TODO":"🗑 Borrar todos los datos"}</button>
   {msg&&<div style={{marginTop:8,fontSize:12,color:msg.ok?C.green:C.red,lineHeight:1.5}}>{msg.t}</div>}
  </div>
 );
}

function App(){'''
rep('\nfunction App(){',DATA)
open('/home/claude/gym-pwa/src/App.jsx','w',encoding='utf-8').write(js)
print("written",len(js))
