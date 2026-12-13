import re,sys
p='src/App.jsx'; s=open(p,encoding='utf-8').read()
def rep(o,n,cnt=1):
    global s
    c=s.count(o)
    if c!=cnt: sys.exit(f"MISMATCH {c}!={cnt}: {o[:80]}")
    s=s.replace(o,n)

# colores semanales = discos
rep('{d:"LUN",split:"UPPER A",carb:"ESTÁNDAR",k:2200,tipo:"gym",color:C.blue','{d:"LUN",split:"UPPER A",carb:"ESTÁNDAR",k:2200,tipo:"gym",color:C.red')
rep('{d:"MAR",split:"LOWER A",carb:"ALTO",k:2200,tipo:"gym",color:C.orange','{d:"MAR",split:"LOWER A",carb:"ALTO",k:2200,tipo:"gym",color:C.blue')
rep('{d:"JUE",split:"UPPER B",carb:"ESTÁNDAR",k:2200,tipo:"gym",color:C.purple','{d:"JUE",split:"UPPER B",carb:"ESTÁNDAR",k:2200,tipo:"gym",color:C.gold')

# ── MealCard
a=s.index('function MealCard({m,dayId}){'); b=s.index('/* ═══════════ APP ═══════════ */')
MEAL='''function MealCard({m,dayId}){
 const [open,setOpen]=useState(false);
 const [sel,setSel]=useState(0);
 const cat=getMealCat(m.n);
 const opts=cat?MEAL_OPTS[cat]:null;
 const recipe=opts?opts[sel]:null;
 const bc=m.zc?C.red:m.n.includes("Pre")?C.gold:m.n.includes("Shake")||m.n.includes("MAX ★")?C.green:C.blue;
 const nm=m.n.replace(/\\s*★/g,"").trim();
 const tgl=()=>opts&&setOpen(o=>!o);
 const h3={fontSize:15,fontWeight:800,color:C.text,marginBottom:8};
 return(
  <div style={{background:C.card,borderRadius:18,marginBottom:10,overflow:"hidden",position:"relative"}}>
   <div style={{position:"absolute",left:0,top:0,bottom:0,width:6,background:bc}}/>
   <div role={opts?"button":undefined} tabIndex={opts?0:undefined} aria-expanded={opts?open:undefined} onKeyDown={e=>{if(opts&&(e.key==="Enter"||e.key===" ")){e.preventDefault();tgl();}}} onClick={tgl} style={{display:"flex",gap:12,padding:"14px 16px 14px 22px",cursor:opts?"pointer":"default",minHeight:76}}>
    <div style={{flex:1,minWidth:0}}>
     <div style={{fontFamily:"var(--display)",fontSize:24,fontWeight:800,color:bc,lineHeight:1}}>{m.t}</div>
     <div style={{fontSize:16,color:C.text,fontWeight:700,marginTop:4,lineHeight:1.25}}>{nm}</div>
     <div style={{fontSize:13,color:C.muted,marginTop:4,lineHeight:1.5}}>{m.d}</div>
     {opts&&<div style={{marginTop:8,fontSize:13,color:bc,fontWeight:700}}>{open?"Cerrar recetas":`${opts.length} recetas para elegir`}</div>}
    </div>
    <div style={{textAlign:"right",flexShrink:0}}>
     <div style={{fontFamily:"var(--display)",fontSize:36,fontWeight:800,color:C.goldL,lineHeight:.95}}>{m.k}</div>
     <div style={{fontSize:12,color:C.muted}}>kcal</div>
    </div>
   </div>

   {open&&opts&&recipe&&(
    <div style={{padding:"4px 16px 16px 22px"}}>
     <div style={h3}>Elige una opción</div>
     <div style={{display:"flex",gap:8,overflowX:"auto",paddingBottom:10,marginBottom:10,touchAction:"pan-x"}} onTouchStart={e=>e.stopPropagation()} onTouchMove={e=>e.stopPropagation()} onTouchEnd={e=>e.stopPropagation()}>
      {opts.map((op,oi)=>(
       <button key={oi} onClick={()=>setSel(oi)} aria-pressed={sel===oi} aria-label={`Opción ${oi+1}: ${op.n}`} style={{flex:"0 0 auto",width:84,background:sel===oi?`${bc}22`:"transparent",borderRadius:16,padding:"8px 4px",display:"flex",flexDirection:"column",alignItems:"center",gap:4}}>
        <div style={plateCss(bc,sel===oi,38)}>{oi+1}</div>
        <div style={{fontSize:12,color:sel===oi?C.text:C.muted,lineHeight:1.25,textAlign:"center"}}>{op.n.split(" ").slice(0,3).join(" ")}</div>
        <div style={{fontFamily:"var(--display)",fontSize:18,fontWeight:800,color:sel===oi?C.goldL:C.muted}}>Q{op.cq}</div>
       </button>
      ))}
     </div>

     <div style={{background:C.dim,borderRadius:14,padding:"12px 14px",marginBottom:10}}>
      <div style={{fontSize:16,color:C.text,fontWeight:800,marginBottom:4}}>{recipe.n}</div>
      <div style={{display:"flex",gap:16,alignItems:"baseline",flexWrap:"wrap"}}>
       <span style={{fontSize:13,color:C.muted}}>Tiempo: {recipe.t}</span>
       <span style={{fontFamily:"var(--display)",fontSize:24,color:C.goldL,fontWeight:800}}>Q{recipe.cq}</span>
      </div>
     </div>

     <div style={{background:C.dim,borderRadius:14,padding:"12px 14px",marginBottom:10}}>
      <div style={h3}>Ingredientes y precios</div>
      {recipe.is.map((ing,ii)=>(
       <div key={ii} style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",padding:"7px 0",borderBottom:ii<recipe.is.length-1?`1px solid ${C.border}`:"none",gap:10}}>
        <div style={{display:"flex",gap:10,flex:1,minWidth:0}}>
         <div style={{fontSize:13,color:bc,minWidth:54,flexShrink:0,fontWeight:700}}>{ing.q}</div>
         <div style={{fontSize:14,color:C.text,flex:1,minWidth:0}}>{ing.i}</div>
        </div>
        <div style={{flexShrink:0,textAlign:"right"}}>
         <div style={{fontFamily:"var(--display)",fontSize:18,color:C.goldL,fontWeight:700,lineHeight:1.1}}>{ing.p>0?"Q"+ing.p.toFixed(2):"–"}</div>
         <div style={{fontSize:11,color:C.muted}}>{ing.r}</div>
        </div>
       </div>
      ))}
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",marginTop:10,paddingTop:10,borderTop:`1px solid ${C.border}`}}>
       <span style={{fontSize:13,color:C.muted}}>{recipe.t}</span>
       <span style={{fontFamily:"var(--display)",fontSize:26,color:C.goldL,fontWeight:800}}>Total Q{recipe.cq}</span>
      </div>
     </div>

     <div style={{marginBottom:10}}>
      <div style={h3}>Preparación</div>
      {recipe.ps.map((paso,pi)=>(
       <div key={pi} style={{display:"flex",gap:12,marginBottom:10,alignItems:"flex-start"}}>
        <div style={plateCss(bc,true,30)}>{pi+1}</div>
        <div style={{fontSize:14,color:C.text,lineHeight:1.6,paddingTop:3}}>{paso}</div>
       </div>
      ))}
     </div>

     {recipe.tip&&(
      <div style={{background:`${C.gold}14`,borderLeft:`3px solid ${C.gold}`,padding:"10px 14px",borderRadius:"0 12px 12px 0"}}>
       <div style={{fontSize:13,color:C.gold,fontWeight:800,marginBottom:4}}>Tip</div>
       <div style={{fontSize:14,color:C.text,lineHeight:1.65,fontStyle:"italic"}}>{recipe.tip}</div>
      </div>
     )}
    </div>
   )}
  </div>
 );
}


'''
s=s[:a]+MEAL+s[b:]

# ── pestañas Nutrición, Semana, Stack
a=s.index('   {/* NUTRITION */}'); b=s.index('   </div>\n\n  </div>\n );\n}\n\nexport default App;')
TABS_JSX='''   {/* NUTRITION */}
   {tab==="nutrition"&&(
    <div key={`nutrition-${di}`} className="fade" style={{padding:"16px"}}>
     <h2 style={{fontFamily:"var(--display)",fontSize:36,fontWeight:800,lineHeight:1,color:C.text}}>{day.dia}: carbos {day.carbType.toLowerCase()}</h2>
     <div style={{display:"flex",gap:8,margin:"14px 0 20px"}}>
      {[["Proteína",`${day.pro} g`,C.teal],["Carbos",`${day.carbs} g`,C.blue],["Grasa",`${day.fat} g`,C.gold],["Energía",`${day.kcal}`,C.goldL]].map(([l,v,c])=>(
       <div key={l} style={{flex:1,background:C.card,borderRadius:16,padding:"12px 4px",textAlign:"center"}}>
        <div style={{fontFamily:"var(--display)",fontSize:28,color:c,fontWeight:800,lineHeight:1}}>{v}</div>
        <div style={{fontSize:12,color:C.muted,marginTop:4}}>{l}</div>
       </div>
      ))}
     </div>
     {day.meals.map((m,i)=>(
      <MealCard key={`${di}-${i}`} m={m} dayId={di}/>
     ))}
     <section style={{background:`${C.red}18`,borderRadius:18,padding:"16px",marginTop:14}}>
      <h2 style={{fontFamily:"var(--display)",fontSize:26,fontWeight:800,color:C.red,lineHeight:1.05}}>Cena sin carbohidratos, los 7 días</h2>
      <div style={{fontSize:14,color:C.text,lineHeight:1.65,marginTop:6}}>Sin arroz, tortilla, camote, pan ni fruta. Con la insulina al mínimo, el cuerpo quema grasa durante 7 u 8 horas de la noche.</div>
     </section>
    </div>
   )}

   {/* WEEK */}
   {tab==="week"&&(
    <div className="fade" style={{padding:"16px"}}>
     <h2 style={{fontFamily:"var(--display)",fontSize:40,fontWeight:800,lineHeight:1,color:C.text}}>Semana tipo</h2>
     <div style={{fontSize:14,color:C.muted,margin:"6px 0 16px",lineHeight:1.55}}>4 días de gym, 2 de cardio suave y 1 de descanso. Tres días con pocos carbohidratos, unas 14,400 kcal por semana, y HIIT solo después de Upper.</div>
     {WEEKLY.map((d,i)=>{
      const cc=d.carb==="ALTO"?C.green:d.carb==="BAJO"?C.orange:C.blue;
      return(
      <div key={i} style={{display:"flex",alignItems:"center",gap:14,background:C.card,borderRadius:18,padding:"12px 16px 12px 12px",marginBottom:8}}>
       <div style={{...plateCss(d.color,d.tipo==="gym",52),fontSize:22}}>{d.d.charAt(0)+d.d.slice(1).toLowerCase()}</div>
       <div style={{flex:1,minWidth:0}}>
        <div style={{fontSize:16,color:C.text,fontWeight:700}}>{d.split.charAt(0)+d.split.slice(1).toLowerCase().replace("liss","cardio suave").replace(/\\b([ab])$/,m=>m.toUpperCase())}</div>
        <div style={{display:"flex",gap:6,marginTop:5,flexWrap:"wrap"}}>
         <span style={{fontSize:12,padding:"2px 9px",borderRadius:20,color:cc,background:`${cc}20`,fontWeight:700}}>Carbos {d.carb.toLowerCase()}</span>
         {d.tipo==="liss"&&<span style={{fontSize:12,padding:"2px 9px",borderRadius:20,color:C.teal,background:`${C.teal}20`,fontWeight:700}}>L-carnitina 3 g</span>}
        </div>
       </div>
       <div style={{textAlign:"right",flexShrink:0}}>
        <div style={{fontFamily:"var(--display)",fontSize:28,color:C.goldL,fontWeight:800,lineHeight:1}}>{d.k}</div>
        <div style={{fontSize:12,color:C.muted}}>{d.h==="—"?"kcal":`kcal, ${d.h}`}</div>
       </div>
      </div>);
     })}

     <h2 style={{fontFamily:"var(--display)",fontSize:30,fontWeight:800,color:C.green,margin:"24px 0 8px"}}>Volumen semanal</h2>
     <div style={{background:C.card,borderRadius:18,padding:"6px 16px"}}>
      {[
       ["Pecho","10 sets, 2×/sem (lun y jue)"],["Espalda","12 sets, 2×/sem (agarre ancho y neutro)"],
       ["Cuádriceps","13 sets, 1×/sem. Solo martes",1],["Isquiotibiales","6 sets (+4 de deadlift), 2×/sem"],
       ["Glúteo","4 directas más el trabajo indirecto de squat y RDL"],["Deltoide lateral","7 sets, 2×/sem"],
       ["Deltoide posterior","5 sets, 2×/sem"],["Bíceps","5 sets (+3 de rehab), 2×/sem"],
       ["Tríceps","6 sets, 2×/sem"],["Gemelos","10 sets (5 + 5)"],
       ["Core","12 sets, antes eran 21 (sin redundancias)"],
      ].map(([m,v,w])=>(
       <div key={m} style={{display:"flex",gap:12,alignItems:"flex-start",padding:"10px 0",borderBottom:`1px solid ${C.border}`}}>
        <span style={{width:10,height:10,borderRadius:"50%",background:w?C.orange:C.green,marginTop:6,flexShrink:0}} aria-label={w?"Atención":"Bien"}/>
        <span style={{fontSize:14,color:C.text,fontWeight:700,width:116,flexShrink:0}}>{m}</span>
        <span style={{fontSize:14,color:C.muted,lineHeight:1.45}}>{v}</span>
       </div>
      ))}
     </div>

     <h2 style={{fontFamily:"var(--display)",fontSize:30,fontWeight:800,color:C.orange,margin:"24px 0 8px"}}>Proyección desde el 15 de octubre</h2>
     <div style={{background:C.card,borderRadius:18,padding:"6px 16px"}}>
      {[
       ["15 Oct","80.6 kg, 23.2% de grasa, abdomen 92 cm, músculo 58.8 kg"],
       ["15 Nov","~79.5 kg, ≤21.5%, abdomen ≤89 cm, músculo ≥59.9 kg"],
       ["15 Dic","~78 kg, ~20%, abdomen ~87 cm"],
       ["Ene 2027","~76 kg, ~18%, abdomen ~84 cm. Meta"],
      ].map(([f,v])=>(
       <div key={f} style={{display:"flex",gap:14,alignItems:"baseline",padding:"10px 0",borderBottom:`1px solid ${C.border}`}}>
        <span style={{fontFamily:"var(--display)",fontSize:22,fontWeight:800,color:C.goldL,width:84,flexShrink:0}}>{f}</span>
        <span style={{fontSize:14,color:C.text,lineHeight:1.45}}>{v}</span>
       </div>
      ))}
     </div>
    </div>
   )}

   {/* STACK */}
   {tab==="stack"&&(
    <div className="fade" style={{padding:"16px"}}>
     <h2 style={{fontFamily:"var(--display)",fontSize:40,fontWeight:800,lineHeight:1,color:C.text}}>Stack del día</h2>
     <div style={{fontSize:14,color:C.muted,margin:"6px 0 18px"}}>En el orden en que lo tomas, de la mañana a la noche.</div>
     <div style={{position:"relative",paddingLeft:30}}>
      <div style={{position:"absolute",left:9,top:8,bottom:8,width:4,background:C.border,borderRadius:2}}/>
      {STACK.map((s,i)=>(
       <div key={i} style={{position:"relative",marginBottom:12}}>
        <div style={{position:"absolute",left:-30,top:14,width:22,height:22,borderRadius:"50%",border:`4px solid ${PLATE[i%4]}`,background:C.bg}}/>
        <div style={{background:C.card,borderRadius:18,padding:"12px 16px"}}>
         <div style={{fontSize:13,color:C.gold,fontWeight:800}}>{s.t}</div>
         <div style={{fontSize:16,color:C.text,fontWeight:700,marginTop:3,lineHeight:1.3}}>{s.s}</div>
         <div style={{fontSize:14,color:C.muted,marginTop:4,lineHeight:1.55}}>{s.n}</div>
        </div>
       </div>
      ))}
     </div>
    </div>
   )}

'''
s=s[:a]+TABS_JSX+s[b:]

# ── Compras y Datos: mismo lenguaje (región acotada)
a=s.index('function DataTab(){'); b=s.index('function App(){')
R=s[a:b]
R=R.replace('border:`1px solid ${C.border}`,borderRadius:12','borderRadius:18')
R=R.replace('border:`1px solid ${C.gold}55`,borderRadius:12','borderRadius:18')
R=R.replace('border:`1px solid ${C.border}`,borderRadius:10','borderRadius:16')
R=R.replace('border:`1px solid ${C.orange}33`,borderRadius:10','borderRadius:16')
R=R.replace('borderRadius:10,padding:"13px 14px",fontSize:13,fontWeight:700,width:"100%",marginBottom:8','borderRadius:14,padding:"15px 14px",fontSize:16,fontWeight:800,width:"100%",marginBottom:8,minHeight:52')
R=R.replace('borderRadius:10,padding:"13px",fontSize:13,fontWeight:700,width:"100%",marginBottom:8','borderRadius:14,padding:"15px",fontSize:16,fontWeight:800,width:"100%",marginBottom:8,minHeight:52')
R=R.replace('"⬇ Descargar Excel (.xlsx)"','"Descargar Excel (.xlsx)"').replace('"⬇ Descargar PDF"','"Descargar PDF"')
R=R.replace('⬇ Exportar respaldo (.json)','Exportar respaldo (.json)').replace('⬆ Importar respaldo','Importar respaldo').replace('"✓ Almacenamiento protegido":"🔒 Proteger almacenamiento"','"Almacenamiento protegido":"Proteger almacenamiento"').replace('"Toca otra vez para BORRAR TODO":"🗑 Borrar todos los datos"','"Toca otra vez para borrar todo":"Borrar todos los datos"')
R=R.replace('const chip=on=>({flex:"0 0 auto",background:on?`${C.gold}25`:C.dim,border:`1.5px solid ${on?C.gold:C.border}`,color:on?C.goldL:C.muted,borderRadius:20,padding:"9px 14px",fontSize:12,fontWeight:700});','const chip=on=>({flex:1,minHeight:50,background:on?C.gold:"transparent",border:`3px solid ${on?C.gold:C.border}`,color:on?C.bg:C.text,borderRadius:25,fontFamily:"var(--display)",fontSize:19,fontWeight:800});')
R=R.replace('<div style={{display:"flex",gap:6,flexWrap:"wrap"}}>\n     {PLAN_DAYS','<div style={{display:"flex",gap:5}}>\n     {PLAN_DAYS')
R=R.replace('<div style={{fontSize:13,color:C.goldL,fontFamily:"var(--ui-num)",fontWeight:700,flexShrink:0}}>{fmtQ(l.costBuy)}</div>','<div style={{fontSize:26,color:C.goldL,fontFamily:"var(--display)",fontWeight:800,flexShrink:0,lineHeight:1}}>{fmtQ(l.costBuy)}</div>')
R=R.replace('<div style={{fontSize:13,color:C.text,fontWeight:600}}>{l.nombre}</div>','<div style={{fontSize:16,color:C.text,fontWeight:700}}>{l.nombre}</div>')
R=R.replace('fontSize:11,color:C.muted,marginTop:3,lineHeight:1.5}}>Necesitas','fontSize:13,color:C.muted,marginTop:3,lineHeight:1.5}}>Necesitas')
R=R.replace('<span style={{fontSize:10,color:C.muted}}>{l.tienda}','<span style={{fontSize:12,color:C.muted}}>{l.tienda}')
R=R.replace('fontSize:10,color:C.teal}}>ver en tienda','fontSize:12,color:C.teal,fontWeight:700}}>ver en tienda')
R=R.replace('{l.nota&&<div style={{fontSize:10,','{l.nota&&<div style={{fontSize:12,')
R=R.replace('fontSize:11,color:C.muted,lineHeight:1.6,background:`${C.orange}12`','fontSize:13,color:C.muted,lineHeight:1.6,background:`${C.orange}16`')
s=s[:a]+R+s[b:]
open(p,'w',encoding='utf-8').write(s)
print("part3 ok")
