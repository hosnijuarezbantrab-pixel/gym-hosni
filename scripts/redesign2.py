import re,sys
p='src/App.jsx'; s=open(p,encoding='utf-8').read()
def rep(o,n,cnt=1):
    global s
    c=s.count(o)
    if c!=cnt: sys.exit(f"MISMATCH {c}!={cnt}: {o[:80]}")
    s=s.replace(o,n)

# datos para reutilizar textos largos
al=re.search(r'paddingRight:16\}\}>(.*?)</div>\s*</div>\)\}',s,re.S); assert al
alert_inner=al.group(1).replace('"#D4963F"','C.gold')
nh=re.search(r'Terminas en el core a las .*?(?=</div>\s*</div>\s*\)\})',s,re.S); assert nh
nohiit=nh.group(0)

# plates por ejercicio + color del día
rep(' const totalSets=useMemo(',''' const dc=PLATE[di];
 const plates=useMemo(()=>{const out=[];day.blocks.forEach((b,bi)=>b.exercises.forEach((e,ei)=>{const n=[...gDone].filter(k=>k.startsWith(`${di}-${bi}-${ei}-`)).length;out.push(n===0?0:n>=e.sets.length?2:1);}));return out;},[gDone,di]);
 const totalSets=useMemo(''')

# ── HEADER + NAV + inicio de contenido
a=s.index('   {/* ── HEADER ── */}')
b=s.index('   {/* ── CONTENT')
HEADER='''   {/* ── CABECERA ── */}
   <header style={{padding:"calc(env(safe-area-inset-top) + 18px) 16px 8px"}}>
    <div style={{display:"flex",alignItems:"flex-end",justifyContent:"space-between",gap:12}}>
     <div style={{minWidth:0}}>
      <h1 style={{fontFamily:"var(--display)",fontSize:52,fontWeight:800,lineHeight:.92,color:C.text,letterSpacing:"-.5px"}}>{tc(day.name)}</h1>
      <div style={{fontSize:14,color:C.muted,marginTop:6,lineHeight:1.4}}>{day.dia}, {day.sub}</div>
     </div>
     <div style={{textAlign:"right",flexShrink:0}}>
      <div style={{fontFamily:"var(--display)",fontSize:44,fontWeight:800,color:dc,lineHeight:.92}}>{doneSets}<span style={{fontSize:24,color:C.muted}}>/{totalSets}</span></div>
      <div style={{fontSize:12,color:C.muted,marginTop:4}}>series hechas</div>
     </div>
    </div>
    <Barbell plates={plates} color={dc}/>
    <div style={{display:"flex",gap:6,marginTop:12,touchAction:"pan-x"}} onTouchStart={e=>e.stopPropagation()} onTouchMove={e=>e.stopPropagation()} onTouchEnd={e=>e.stopPropagation()}>
     {DAYS.map((d,i)=>{
      const n=[...gDone].filter(k=>k.startsWith(`${i}-`)).length;
      const t=d.blocks.reduce((x,b)=>x+b.exercises.reduce((y,e)=>y+e.sets.length,0),0);
      const pr=t>0?Math.min(100,(n/t)*100):0,col=PLATE[i],on=di===i;
      return(
       <button key={i} onClick={()=>{setDi(i);setTab("train");}} aria-pressed={on} aria-label={`${d.name}, ${d.dia}`} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:6,padding:"8px 0 8px",background:on?`${col}22`:"transparent",borderRadius:18,minHeight:84}}>
        <div style={{width:50,height:50,borderRadius:"50%",background:`conic-gradient(${col} ${pr*3.6}deg, ${col}44 0)`,display:"grid",placeItems:"center"}}>
         <div style={{width:40,height:40,borderRadius:"50%",background:on?col:C.bg,color:on?C.bg:col,display:"grid",placeItems:"center",fontFamily:"var(--display)",fontSize:20,fontWeight:800}}>{d.dia.slice(0,3)}</div>
        </div>
        <div style={{fontSize:13,color:on?C.text:C.muted,fontWeight:on?700:500}}>{tc(d.name)}</div>
       </button>
      );
     })}
    </div>
    {showAlert&&(
     <div role="note" style={{marginTop:12,background:`${C.green}16`,borderRadius:16,padding:"12px 48px 12px 16px",position:"relative"}}>
      <button onClick={()=>setShowAlert(false)} aria-label="Cerrar aviso" style={{position:"absolute",top:0,right:0,width:48,height:48,background:"none",color:C.muted,fontSize:18}}>✕</button>
      <div style={{fontSize:13,color:C.muted,lineHeight:1.6}}><b style={{color:C.text}}>Ajustado el 15 de octubre.</b> '''+alert_inner+'''</div>
     </div>
    )}
   </header>
   <div style={{position:"sticky",top:0,zIndex:60,background:`${C.bg}f0`,backdropFilter:"blur(10px)",WebkitBackdropFilter:"blur(10px)",borderBottom:`1px solid ${C.border}`,padding:"calc(env(safe-area-inset-top)*0 + 8px) 16px",display:"flex",alignItems:"center",gap:10}}>
    <div style={{width:14,height:14,borderRadius:"50%",border:`4px solid ${dc}`,flexShrink:0}}/>
    <div style={{fontFamily:"var(--display)",fontSize:22,fontWeight:800,lineHeight:1}}>{tc(day.name)}</div>
    <div style={{flex:1,height:6,background:C.border,borderRadius:3,overflow:"hidden"}}><div style={{width:`${pct}%`,height:"100%",background:dc,borderRadius:3,transition:"width .4s"}}/></div>
    <div style={{fontFamily:"var(--display)",fontSize:18,fontWeight:700,color:C.muted,lineHeight:1}}>{doneSets}/{totalSets}</div>
   </div>

   <nav aria-label="Secciones" style={{position:"fixed",bottom:0,left:0,right:0,zIndex:90,background:`${C.panel}f8`,borderTop:`1px solid ${C.border}`,display:"flex",paddingBottom:"env(safe-area-inset-bottom)",touchAction:"none"}}
    onTouchStart={e=>e.stopPropagation()} onTouchMove={e=>e.stopPropagation()} onTouchEnd={e=>e.stopPropagation()}>
    {TABS.map(([id,label])=>{const on=tab===id;return(
     <button key={id} onClick={()=>setTab(id)} aria-current={on?"page":undefined} style={{flex:1,minHeight:64,background:"none",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:3,color:on?C.text:C.muted}}>
      <span style={{width:54,height:32,borderRadius:16,display:"grid",placeItems:"center",background:on?dc:"transparent",color:on?C.bg:"inherit",transition:"background .2s"}}><Icon id={id}/></span>
      <span style={{fontSize:11,fontWeight:on?800:500}}>{label}</span>
     </button>
    );})}
   </nav>

'''
s=s[:a]+HEADER+s[b:]
rep('<div id="content-scroll" style={{paddingBottom:80,','<div id="content-scroll" style={{paddingBottom:100,')

# ── pestaña ENTRENO
a=s.index('   {/* TRAINING */}')
b=s.index('   {/* NUTRITION */}')
TRAIN='''   {/* TRAINING */}
   {tab==="train"&&(
    <div key={`train-${di}`} className="fade" style={{padding:"16px 16px 8px"}}>
     <section style={{background:C.card,borderRadius:18,padding:"14px 16px",marginBottom:22}}>
      <h2 style={{fontSize:16,fontWeight:800,color:C.text,marginBottom:8}}>Antes de entrenar</h2>
      <div style={{fontSize:14,color:C.text,lineHeight:1.6}}><b style={{color:dc,fontFamily:"var(--display)",fontSize:18,marginRight:8}}>04:00</b>{day.preWorkout}</div>
      <div style={{fontSize:14,color:C.text,lineHeight:1.6}}><b style={{color:dc,fontFamily:"var(--display)",fontSize:18,marginRight:8}}>04:25</b>Llegada: straps, wrist wraps, foam roller</div>
      <div style={{fontSize:12,color:C.muted,marginTop:8}}>Toca una imagen para verla completa.</div>
     </section>

     {day.blocks.map((block,bi)=>(
      <section key={`${di}-${bi}`} style={{marginBottom:24}}>
       <div style={{display:"flex",alignItems:"baseline",gap:10,marginBottom:10}}>
        <h2 style={{fontFamily:"var(--display)",fontSize:26,fontWeight:800,color:block.color,lineHeight:1.05}}>{tc(block.name)}</h2>
        <div style={{flex:1}}/>
        <div style={{fontFamily:"var(--ui-num)",fontSize:13,color:C.muted,flexShrink:0}}>{block.time} a {block.end}</div>
       </div>
       {block.exercises.map((ex,ei)=>(
        <ExCard key={`${di}-${bi}-${ei}`} ex={ex} xk={`${bi}-${ei}`} di={di} onSetDone={onSetDone} onSetUndo={onSetUndo} onTU={onTU} onPreview={setModal}/>
       ))}
      </section>
     ))}

     {day.hiit?(
     <section style={{background:`${C.red}18`,borderRadius:18,padding:"14px 16px",marginBottom:16}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",marginBottom:4}}>
       <h2 style={{fontFamily:"var(--display)",fontSize:26,fontWeight:800,color:C.red}}>HIIT final</h2>
       <div style={{fontFamily:"var(--ui-num)",fontSize:13,color:C.muted}}>{day.hiitTime} a {day.endTime}</div>
      </div>
      <div style={{fontSize:15,color:C.text,fontWeight:600}}>{day.hiit}</div>
     </section>
     ):(
     <section style={{background:`${C.teal}18`,borderRadius:18,padding:"14px 16px",marginBottom:16}}>
      <h2 style={{fontFamily:"var(--display)",fontSize:26,fontWeight:800,color:C.teal}}>Hoy no hay HIIT</h2>
      <div style={{fontSize:14,color:C.text,marginTop:6,lineHeight:1.65}}>'''+nohiit+'''</div>
     </section>
     )}

     {pct===100&&(
      <section style={{background:`${dc}22`,border:`3px solid ${dc}`,borderRadius:22,padding:"22px 18px",textAlign:"center",animation:"scaleIn .4s cubic-bezier(0.34,1.56,0.64,1)"}}>
       <h2 style={{fontFamily:"var(--display)",fontSize:36,fontWeight:800,color:dc,lineHeight:1}}>Barra cargada</h2>
       <div style={{fontSize:14,color:C.text,marginTop:8}}>{totalSets} series completas. Toma el shake ahora.</div>
      </section>
     )}
    </div>
   )}

'''
s=s[:a]+TRAIN+s[b:]

# ── Compras / Datos: etiquetas en minúscula y números de marcador
rep('<div style={{fontSize:9,color:C.gold,letterSpacing:"2px",fontWeight:700,marginBottom:8}}>🛒 LISTA DE COMPRAS · ELIGE LOS DÍAS</div>','<div style={{fontSize:16,color:C.text,fontWeight:800,marginBottom:10}}>Lista de compras: elige los días</div>')
rep('<div style={{fontSize:9,color:C.muted,letterSpacing:"1px"}}>COMPRA (PAQUETES)</div>','<div style={{fontSize:13,color:C.muted}}>Compra (paquetes)</div>')
rep('<div style={{fontSize:9,color:C.muted,letterSpacing:"1px"}}>LO QUE CONSUMES</div>','<div style={{fontSize:13,color:C.muted}}>Lo que consumes</div>')
rep('<div style={{fontSize:22,color:C.goldL,fontWeight:800,fontFamily:"var(--ui-num)"}}>{fmtQ(R.totalBuy)}</div>','<div style={{fontSize:36,color:C.goldL,fontWeight:800,fontFamily:"var(--display)",lineHeight:1.1}}>{fmtQ(R.totalBuy)}</div>')
rep('<div style={{fontSize:22,color:C.text,fontWeight:800,fontFamily:"var(--ui-num)"}}>{fmtQ(R.totalUse)}</div>','<div style={{fontSize:36,color:C.text,fontWeight:800,fontFamily:"var(--display)",lineHeight:1.1}}>{fmtQ(R.totalUse)}</div>')
rep('<div style={{fontSize:10,color:C.gold,letterSpacing:"1.5px",fontWeight:700,marginBottom:6}}>{cat.toUpperCase()}</div>','<div style={{fontFamily:"var(--display)",fontSize:24,color:C.goldL,fontWeight:800,marginBottom:6}}>{cat}</div>')
rep('<div style={{fontSize:10,color:C.gold,letterSpacing:"1.5px",fontWeight:700,margin:"18px 0 6px"}}>COMIDAS DE LOS DÍAS ELEGIDOS</div>','<div style={{fontFamily:"var(--display)",fontSize:26,color:C.goldL,fontWeight:800,margin:"22px 0 8px"}}>Comidas de los días elegidos</div>')
rep('{VER_LABEL[l.ver].toUpperCase()}','{VER_LABEL[l.ver]}')
rep('const bdg=v=>({fontSize:8,letterSpacing:".5px",fontWeight:700,','const bdg=v=>({fontSize:11,fontWeight:700,')
rep('<div style={{fontSize:9,color:C.gold,letterSpacing:"2px",fontWeight:700,marginBottom:8}}>💾 TUS DATOS (SOLO EN ESTE DISPOSITIVO)</div>','<div style={{fontSize:16,color:C.text,fontWeight:800,marginBottom:8}}>Tus datos viven solo en este dispositivo</div>')
open(p,'w',encoding='utf-8').write(s)
print("part2 ok")
