import re,sys
p='src/App.jsx'; s=open(p,encoding='utf-8').read()
def rep(o,n,cnt=1):
    global s
    c=s.count(o)
    if c!=cnt: sys.exit(f"MISMATCH {c}!={cnt}: {o[:80]}")
    s=s.replace(o,n)
def rx(pat,new,cnt=1,flags=re.S):
    global s
    s,n=re.subn(pat,lambda m:new,s,flags=flags)
    if n!=cnt: sys.exit(f"RX MISMATCH {n}!={cnt}: {pat[:80]}")

# 1 ── paleta: goma de gimnasio + discos olímpicos
rx(r'const C=\{bg:.*?dim:"#1A2230"\};',
'''const C={bg:"#141B18",panel:"#1A2420",card:"#202C28",border:"#31423B",
  gold:"#F0C230",goldL:"#F7D766",green:"#3FAE6B",red:"#E0553F",
  blue:"#4C8BE8",orange:"#E88A3A",purple:"#9A7BD8",teal:"#3DB5A8",
  text:"#ECE8DC",muted:"#93A59C",dim:"#18221E"};
/* Color de disco olímpico por día: rojo 25, azul 20, amarillo 15, verde 10 */
const PLATE=[C.red,C.blue,C.gold,C.green];
const tc=t=>t.charAt(0)+t.slice(1).toLowerCase().replace(/hiit/g,"HIIT").replace(/\\bcore\\b/g,"core");
const ICONS={
 train:<><path d="M3 9v6M6 7v10M18 7v10M21 9v6M6 12h12"/></>,
 nutrition:<><path d="M6 3v7a2 2 0 0 0 4 0V3M8 3v18M17 21V3c-2.5 1.2-4 4-4 8h4"/></>,
 week:<><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></>,
 stack:<><path d="M10.5 20.5a4.95 4.95 0 0 1-7-7l9-9a4.95 4.95 0 0 1 7 7z"/><path d="M8.5 8.5l7 7"/></>,
 shop:<><path d="M4 8h16l-1.5 11a2 2 0 0 1-2 1.7H7.5a2 2 0 0 1-2-1.7z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></>,
 data:<><path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/></>,
};
function Icon({id}){return <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[id]}</svg>;}
const TABS=[["train","Entreno"],["nutrition","Nutrición"],["week","Semana"],["stack","Stack"],["shop","Compras"],["data","Datos"]];

/* Barra olímpica: cada ejercicio terminado carga un disco (centro hacia afuera, alternando lados) */
function Barbell({plates,color}){
 const n=plates.length,cx=160,W=9,G=3;
 const hs=[54,48,42,36,30,26,22,20];
 return(
  <svg viewBox="0 0 320 60" width="100%" height="60" role="img" aria-label={`${plates.filter(x=>x===2).length} de ${n} ejercicios completos`} style={{display:"block",marginTop:14}}>
   <rect x="6" y="27" width="308" height="6" rx="3" fill={C.border}/>
   <rect x="6" y="24" width="30" height="12" rx="3" fill={C.border}/><rect x="284" y="24" width="30" height="12" rx="3" fill={C.border}/>
   <rect x={cx-12} y="22" width="24" height="16" rx="3" fill={C.border}/>
   {plates.map((st,k)=>{
    const side=k%2===0?-1:1,pos=Math.floor(k/2),h=hs[Math.min(pos,hs.length-1)];
    const x=side<0?cx-16-(pos+1)*(W+G)+G:cx+16+pos*(W+G);
    return <rect key={k} x={x} y={30-h/2} width={W} height={h} rx="2.5" fill={st===2?color:st===1?`${color}55`:"none"} stroke={st===0?C.border:color} strokeWidth={st===0?1.5:1.5}/>;
   })}
  </svg>
 );
}
const plateCss=(col,filled,size=40)=>({width:size,height:size,borderRadius:"50%",background:filled?col:"transparent",border:`4px solid ${col}`,color:filled?C.bg:col,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"var(--display)",fontSize:size*0.5,fontWeight:800,flexShrink:0,lineHeight:1});''')

# 2 ── tipografía numérica
s=s.replace('fontFamily:"monospace"','fontFamily:"var(--ui-num)"')

# 3 ── temporizadores
rep('rgba(6,8,13,0.96)','rgba(20,27,24,0.97)')
rep('{isWork?"TRABAJO":"DESCANSO"}','{isWork?"Trabajo":"Descanso"}')
rep('padding:"8px 12px",fontSize:11,flexShrink:0}}>SALTAR</button>','padding:"11px 14px",fontSize:13,fontWeight:700,flexShrink:0}}>Saltar</button>')
rep('<div style={{fontFamily:"var(--ui-num)",fontSize:30,color:col,fontWeight:700,lineHeight:1}}>{fmt(timeLeft)}</div>','<div style={{fontFamily:"var(--display)",fontSize:40,color:col,fontWeight:800,lineHeight:1}}>{fmt(timeLeft)}</div>')
rep('<div style={{fontSize:42,color:col,fontFamily:"var(--ui-num)",fontWeight:700,lineHeight:1}}>{fmt(timeLeft)}</div>','<div style={{fontSize:64,color:col,fontFamily:"var(--display)",fontWeight:800,lineHeight:1}}>{fmt(timeLeft)}</div>')
rep('<div style={{fontSize:9,color:col,letterSpacing:"2px",marginBottom:4}}>{label}</div>','<div style={{fontSize:14,color:col,fontWeight:700,marginBottom:2}}>{label}</div>')
rep('padding:"8px 16px",fontSize:11}}>{action.label}</button>','padding:"12px 20px",fontSize:14,fontWeight:700}}>{action.label}</button>')

# 4 ── SetRow: discos numerados, entradas grandes
m=re.search(r' if\(done\)\{.*?\n\}\n\n/\* Exercise card',s,re.S); assert m
old=m.group(0)
wk=re.search(r'\{ph==="work"&&<TimerWidget label="[^"]*"(.*?)label:"[^"]*"\}\}/>\}',old,re.S); assert wk
work_mid=wk.group(1)
NEW_SET=''' if(done){
  return(
   <div className="pop" style={{display:"flex",alignItems:"center",gap:12,padding:"6px 0",marginBottom:2}}>
    <div style={plateCss(pc,true)}>{si+1}</div>
    <div style={{flex:1,minWidth:0}}>
     <div style={{fontFamily:"var(--display)",fontSize:26,fontWeight:800,color:C.text,lineHeight:1}}>{done.kg??"–"}<span style={{fontSize:14,color:C.muted,fontWeight:600}}> kg × </span>{done.reps??"–"}</div>
     <div style={{fontSize:12,color:C.muted,marginTop:2}}>{s.reps}, {s.load}</div>
    </div>
    <button onClick={onUndo} aria-label={`Deshacer serie ${si+1}`} style={{background:C.dim,color:C.muted,borderRadius:12,width:44,height:44,fontSize:18,flexShrink:0}}>↺</button>
   </div>
  );
 }
 const inp={height:48,background:C.dim,border:`2px solid ${C.border}`,borderRadius:12,color:C.text,textAlign:"center",fontFamily:"var(--display)",fontSize:24,fontWeight:700};
 return(
  <div style={{marginBottom:6,background:ph!=="idle"?`${pc}18`:"transparent",borderRadius:16,padding:"8px 0"}}>
   <div style={{display:"flex",alignItems:"center",gap:12}}>
    <div style={plateCss(pc,false)}>{si+1}</div>
    <div style={{flex:1,minWidth:0}}>
     <div style={{fontSize:16,color:C.text,fontWeight:700}}>{s.reps}<span style={{color:C.muted,fontWeight:500}}>, {s.tempo}</span></div>
     <div style={{fontSize:12,color:C.muted,marginTop:1,lineHeight:1.4}}>{s.load}{s.note?", "+s.note:""}</div>
    </div>
   </div>
   <div style={{display:"flex",alignItems:"center",gap:8,marginTop:8,paddingLeft:52}}>
    <input aria-label={`Kilos serie ${si+1}`} type="number" inputMode="decimal" min="0" max="1000" placeholder={prev&&prev.kg!=null?String(prev.kg):"kg"} value={kg} onChange={e=>setKg(e.target.value)} style={{...inp,width:76}}/>
    <span style={{color:C.muted,fontSize:18}}>×</span>
    <input aria-label={`Repeticiones serie ${si+1}`} type="number" inputMode="numeric" min="0" max="1000" placeholder={prev&&prev.reps!=null?String(prev.reps):"rep"} value={rp} onChange={e=>setRp(e.target.value)} style={{...inp,width:64}}/>
    <div style={{flex:1}}/>
    {ph==="idle"&&<button onClick={go} aria-label={`Iniciar serie ${si+1}`} style={{background:pc,color:C.bg,borderRadius:14,width:56,height:48,fontSize:20,fontWeight:800,flexShrink:0}}>▶</button>}
   </div>
   {prev&&<div style={{fontSize:12,color:C.teal,marginTop:6,paddingLeft:52}}>Semana {prev.wk.slice(6)}: {prev.kg??"–"} kg × {prev.reps??"–"}</div>}
   {ph==="work"&&<TimerWidget label="En trabajo" '''+work_mid+'''label:"Listo, descansar"}}/>}
   {ph==="rest"&&<TimerWidget label="Descanso" timeLeft={tL} total={tT} color={tL>rest*0.3?C.teal:C.red} action={{fn:skip,label:"Saltar descanso"}}/>}
  </div>
 );
}

/* Exercise card'''
s=s.replace(old,NEW_SET)
rep('function SetRow({s,si,total,done,onDone,onUndo,prev,exName,onTU}){','function SetRow({s,si,total,done,onDone,onUndo,prev,exName,onTU,pc}){')
rep('onUndo={()=>undo(si)} exName={cleanName} onTU={onTU}/>','onUndo={()=>undo(si)} exName={cleanName} onTU={onTU} pc={pc}/>')
rep(' const cleanName=ex.name.replace(" ★","").trim();',' const cleanName=ex.name.replace(" ★","").trim();\n const pc=PLATE[di]||C.gold;')

# 5 ── ExCard: cabecera
a=s.index(' return(\n  <div style={{borderRadius:12,marginBottom:8,border:`1.5px solid ${allDone')
b=s.index('   {/* EXPANDED */}')
HEAD=''' return(
  <div style={{borderRadius:18,marginBottom:10,background:C.card,overflow:"hidden",position:"relative"}}>
   <div style={{position:"absolute",left:0,top:0,bottom:0,width:6,background:allDone||dc>0?pc:`${pc}55`}}/>
   <div role="button" tabIndex={0} aria-expanded={open} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();setOpen(o=>!o);}}} style={{display:"flex",alignItems:"center",gap:12,padding:"12px 14px 12px 20px",cursor:"pointer",minHeight:84}} onClick={()=>setOpen(o=>!o)}>
    <div style={{width:68,height:58,borderRadius:12,overflow:"hidden",flexShrink:0,position:"relative",cursor:"zoom-in"}}
     onClick={e=>{e.stopPropagation();if(ex.img)onPreview({src:ex.img,alt:cleanName});}}>
     <ExImg src={ex.img} alt={cleanName} style={{width:"100%",height:"100%",borderRadius:12}}/>
    </div>
    <div style={{flex:1,minWidth:0}}>
     <div style={{fontSize:16,color:C.text,fontWeight:700,lineHeight:1.25}}>{cleanName}</div>
     <div style={{fontSize:13,color:C.muted,marginTop:3}}>{ex.muscle}, {total} series{ex.anchor&&<span style={{marginLeft:8,fontSize:11,color:C.bg,background:C.gold,borderRadius:6,padding:"2px 7px",fontWeight:800}}>Ancla</span>}</div>
    </div>
    <div style={{width:48,height:48,borderRadius:"50%",flexShrink:0,display:"grid",placeItems:"center",background:allDone?pc:`conic-gradient(${pc} ${pct*3.6}deg, ${C.border} 0)`}}>
     <div style={{width:38,height:38,borderRadius:"50%",background:allDone?pc:C.card,color:allDone?C.bg:C.text,display:"grid",placeItems:"center",fontFamily:"var(--display)",fontSize:allDone?22:17,fontWeight:800}}>{allDone?"✓":`${dc}/${total}`}</div>
    </div>
   </div>

'''
s=s[:a]+HEAD+s[b:]
rep('<div style={{padding:"0 14px 14px",borderTop:`1px solid ${C.border}`}}>','<div style={{padding:"4px 14px 14px 20px"}}>')
# textos de ExCard expandido
rx(r'<div style=\{\{fontSize:9,color:C\.gold,letterSpacing:"1\.5px",marginBottom:4,fontWeight:700\}\}>💡 CUE TÉCNICO</div>','<div style={{fontSize:13,color:C.gold,marginBottom:4,fontWeight:700}}>Cue técnico</div>')
rx(r'<div style=\{\{fontSize:9,color:C\.teal,letterSpacing:"1\.5px",fontWeight:700,marginBottom:8\}\}>🔄 VARIANTES — MISMO MÚSCULO, OTRO EQUIPO</div>','<div style={{fontSize:13,color:C.teal,fontWeight:700,marginBottom:8}}>Variantes: mismo músculo, otro equipo</div>')
rx(r'<div style=\{\{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8,paddingBottom:6,borderBottom:`1px solid \$\{C\.border\}`\}\}>\s*<span[^>]*>SERIES · TAP ▶ PARA CRONÓMETRO</span>\s*<span[^>]*>← kg usado</span>\s*</div>','<div style={{fontSize:13,color:C.muted,margin:"4px 0 8px"}}>Anota kilos y repeticiones. ▶ inicia el cronómetro.</div>')
open(p,'w',encoding='utf-8').write(s)
print("part1 ok")
