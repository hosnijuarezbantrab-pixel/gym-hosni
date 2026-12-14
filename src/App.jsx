
import {useState,useEffect,useRef,useCallback,useMemo} from "react";
import {PLAN_DAYS,CAT_ORDER,VER_LABEL,GENERATED,consolidate,mealDetail,fmtQ,fmtQty} from "./shop.js";
import {Anim,tempoText,ytUrl} from "./anim.jsx";
import {fromLb,fmtLb} from "./units.js";
import {buildRows,pickRows,toCsv,toMarkdown,toCompact,toPdf,fileOf} from "./progress.js";
import {weekKey,getSet,saveSet,removeSet,prevSet,weekDone,stats,exportJSON,importJSON,clearAll,askPersist,storageOk} from "./storage.js";

const C={bg:"#141B18",panel:"#1A2420",card:"#202C28",border:"#31423B",
  gold:"#F0C230",goldL:"#F7D766",green:"#3FAE6B",red:"#E0553F",
  blue:"#4C8BE8",orange:"#E88A3A",purple:"#9A7BD8",teal:"#3DB5A8",
  text:"#ECE8DC",muted:"#93A59C",dim:"#18221E"};
/* Color de disco olímpico por día: rojo 25, azul 20, amarillo 15, verde 10 */
const PLATE=[C.red,C.blue,C.gold,C.green];
const dn=t=>t.split(" ").map(w=>w.charAt(0)+w.slice(1).toLowerCase()).join(" ");
const tc=t=>t.charAt(0)+t.slice(1).toLowerCase().replace(/hiit/g,"HIIT").replace(/\bcore\b/g,"core");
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
const plateCss=(col,filled,size=40)=>({width:size,height:size,borderRadius:"50%",background:filled?col:"transparent",border:`4px solid ${col}`,color:filled?C.bg:col,display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"var(--display)",fontSize:size*0.5,fontWeight:800,flexShrink:0,lineHeight:1});

/* ── IMAGES — 34/34 verified 200 OK ── */


/* ── UTILS ── */
const fmt=s=>`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
function calcWork(reps,tempo){
  const r=parseInt(reps)||10;
  if(!tempo||tempo==='—'||tempo==='Explosivo')return Math.max(20,r*2);
  const n=tempo.split('-').map(Number).filter(x=>!isNaN(x));
  return r*(n.reduce((a,b)=>a+b,0)||5);
}
function beep(f=880,d=0.12){try{const c=new(window.AudioContext||window.webkitAudioContext)(),o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.frequency.value=f;g.gain.value=0.2;o.start();o.stop(c.currentTime+d);}catch(e){}}
function vib(p){try{navigator.vibrate&&navigator.vibrate(p);}catch(e){}}

/* ── mk() — handles BOTH arg patterns ── */
const s=(reps,tempo,rest,load,note="")=>({reps,tempo,rest,load,note});
const mk=(name,img,note,a,b=false,c="",v=[])=>{
  const isNew=Array.isArray(a);
  const sets=isNew?a:b;
  const anchor=isNew?b:false;
  const muscle=isNew?c:a;
  const vars=isNew?v:(Array.isArray(c)?c:v);
  return {name,img,note,sets,anchor,muscle,v:vars};
};

/* ── DATA 4 DÍAS UPPER / LOWER ── */
const DAYS=[
/* ═══ DAY A — UPPER PUSH ═══ */
{id:0,name:"UPPER A",dia:"Lunes",sub:"Pecho + Empuje + Jalón vertical",color:C.blue,icon:"💪",
 carbType:"ESTÁNDAR",kcal:2200,pro:220,carbs:150,fat:72,endTime:"05:41",hiitTime:"05:31",
 preWorkout:"The Curse! + L-Citrulline 6-8g · 250ml",
 hiit:"Assault Bike · 5 × 60s ON / 60s OFF · RPE 9/10",
 blocks:[
  {name:"ACTIVACIÓN",color:C.muted,time:"04:30",end:"04:36",exercises:[
   mk("Band Pull-Aparts",null,"Banda en muñecas · escápulas juntas · antídoto al empuje","Escápula",[s("15","—",20,"Banda"),s("15","—",20,"Banda")]),
   mk("Shoulder CARs",null,"Rotación lenta y controlada por todo el rango · lubricación pre-press","Glenohumeral",[s("5/lado","—",15,"Libre"),s("5/lado","—",15,"Libre")]),
   mk("Rotación Externa Banda",null,"Codo pegado al costado · 90° fijo · activa el manguito pre-press","Manguito",[s("12/lado","—",20,"Banda ligera"),s("12/lado","—",20,"Banda ligera")]),
  ]},
  {name:"PECHO SUPERIOR — ANCLA",color:C.blue,time:"04:36",end:"04:50",exercises:[
   mk("Smith Incline Press ★",null,"ANCLA · banco máx 35° · wrist wraps · empuja el techo con el talón de la palma · codos 45° del torso · META: +5 lb o +1 rep vs semana anterior",[s("12","2-0-1",90,"Calentamiento 50%"),s("8","3-1-1",90,"Fuerza 80%"),s("10","3-1-1",90,"Hipertrofia 75%"),s("12","3-1-1",90,"Volumen 70%")],true,"Pecho Clavicular",[{n:"Press Inclinado Mancuernas",e:"🏋️",img:null,t:"Mayor rango de movimiento · activa estabilizadores del hombro · idéntico resultado al Smith"},{n:"Cable Fly Low-to-High + Press",e:"📡",img:null,t:"Cable crossover cambia el ángulo de ataque · mayor tensión constante en pecho clavicular"}]),
   mk("Cable Fly Low-to-High",null,"Rope en muñecas · de los bolsillos hasta aplaudir frente a la cara · 2s ISO en el cruce",[s("15","3-1-2",60,"Moderada"),s("15","3-1-2",60,"Moderada"),s("12","3-1-2",45,"Fallo + Hold 2s")],false,"Pecho Clavicular",[{n:"Apertura Inclinada Mancuernas",e:"🏋️",img:null,t:"Sin cables · mayor estiramiento en la fase excéntrica · excelente si no hay polea"},{n:"Apertura Plana Mancuernas",e:"🏋️",img:null,t:"Opción clásica en banco plano · mismo aislamiento del pecho · más fácil de controlar"}]),
  ]},
  {name:"ESPALDA VERTICAL — FUERZA",color:C.green,time:"04:50",end:"04:59",exercises:[
   mk("Lat Pulldown Agarre Ancho + Straps",null,"JALÓN DE FUERZA · agarre pronado 1.5× el ancho de hombros · straps antes de cerrar los dedos · codos hacia los bolsillos · pecho a la barra sin balancear · excéntrica 3s · el jueves se hace el volumen con agarre neutro: NO es duplicado",[s("8","3-1-1",90,"80% pesado"),s("10","3-1-1",90,"75%"),s("10","3-1-1",75,"75% + 3 parciales")],false,"Dorsal Ancho (fuerza)",[{n:"Dominadas con Asistencia (Assisted Pull-Up)",e:"🏋️",img:null,t:"El jalón más completo para el dorsal · máquina asistida o banda · si no hay polea"},{n:"Jalón Supino Agarre Invertido",e:"📡",img:null,t:"Mismo cable · palmas hacia ti · más bíceps y dorsal inferior"}]),
  ]},
  {name:"DELTOIDES 3D",color:C.purple,time:"04:59",end:"05:19",exercises:[
   mk("Smith Shoulder Press + Drop",null,"Drop en set 3: fallo → -40% → fallo · trapecios NO suben durante todo el movimiento",[s("10","3-1-1",90,"Alta"),s("12","3-1-1",90,"Alta"),s("12+drop","3-1-1",90,"Drop -40%","Drop al fallo inmediato")],false,"Deltoides Anterior",[{n:"Press de Hombros Mancuernas",e:"🏋️",img:null,t:"Cada brazo trabaja independiente · corrige desbalances · rango más natural del hombro"},{n:"Arnold Press con Mancuernas",e:"🏋️",img:null,t:"Rotación del antebrazo cubre las 3 cabezas del deltoides en 1 solo movimiento"}]),
   mk("Cable Lateral → DB Lateral SS",null,"SUPERSET sin descanso · cable lateral (15/lado) → DB lateral palm-cup (20) inmediato",[s("15/lado","2-0-1",45,"Superset"),s("15/lado","2-0-1",45,"Superset"),s("15/lado","2-0-1",45,"Superset"),s("15/lado","2-0-1",45,"Superset + fallo")],false,"Deltoides Lateral",[{n:"Elevaciones Laterales Mancuernas Bilateral",e:"🏋️",img:null,t:"Sin cable · el clásico · misma activación del deltoides lateral · más fácil de progresar"},{n:"Elevaciones con Banda (1 brazo)",e:"🎽",img:null,t:"Banda pisada con el pie · tensión constante desde abajo · excelente si no hay mancuernas"}]),
   mk("Face Pull Cuerda",null,"INAMOVIBLE · cuerda en muñecas · codos altos paralelos al suelo · 2s SQUEEZE al final de cada rep · protege el manguito siempre",[s("15","2-1-2",60,"Ligera-media"),s("15","2-1-2",60,"Ligera-media")],false,"Manguito / Deltoides Post.",[{n:"Remo en W con Mancuernas (banco inclinado)",e:"🏋️",img:null,t:"Sin cables · banco inclinado boca abajo + mancuernas a los lados · mismo patrón de movimiento"},{n:"Rotación Externa con Banda",e:"🎽",img:null,t:"La opción más accesible · en casa o viajes con banda · protege manguito rotador igual"}]),
  ]},
  {name:"TRÍCEPS + BÍCEPS",color:C.teal,time:"05:19",end:"05:31",exercises:[
   mk("Rope Pushdown",null,"Cuerda en muñecas · codos pegados y fijos al cuerpo · separar las manos al fondo · contraer al fondo",[s("15","2-1-1",60,"Alta"),s("15","2-1-1",60,"Alta"),s("15","2-1-1",60,"Fallo")],false,"Tríceps Lateral",[{n:"Skull Crusher (Lying Triceps Press)",e:"🏋️",img:null,t:"Mayor énfasis en la cabeza larga del tríceps · mejor estiramiento · más masa = este ejercicio"},{n:"Kickback de Tríceps con Mancuerna",e:"🏋️",img:null,t:"Aislamiento total al final del rango · perfecto para el pump de cierre sin necesitar polea"}]),
   mk("Cable Curl Barra Recta",null,"Barra recta o EZ en polea baja · codos pegados y fijos · sube sin mecer el cuerpo · 1s de contracción arriba · excéntrica 3s · palm-only si el índice molesta · da al bíceps frecuencia 2× con el jueves",[s("12","3-1-1",60,"Alta"),s("12","3-1-1",60,"Fallo")],false,"Bíceps (cabeza larga)",[{n:"Curl Mancuernas Alternas",e:"🏋️",img:null,t:"Sin polea · supinación al subir · mismo bíceps · más portable"},{n:"Preacher Curl en Máquina",e:"🤖",img:null,t:"Aísla el bíceps sin trampa de cuerpo · ideal para el set de fallo"}]),
  ]},
 ],
 meals:[
  {t:"04:00",n:"Pre-workout",d:"The Curse! + L-Citrulline 6-8g",k:20},
  {t:"05:41",n:"Shake Post",d:"Black Bear + Nestum 30g + Creatina 5g",k:245},
  {t:"06:30",n:"Desayuno",d:"Avena 60g + 5 claras + 2 huevos + canela + banano",k:520},
  {t:"12:30",n:"Almuerzo",d:"Pollo 250g + Arroz 90g + Brócoli + Zanahoria",k:680},
  {t:"16:30",n:"Merienda",d:"Yogur Griego 200g + Black Bear ½ + Nueces 20g",k:300},
  {t:"19:30",n:"🌙 Cena ZC",d:"Tilapia 200g + 2 Huevos duros + Greens + Aguacate ½",k:455,zc:true},
 ]},

/* ═══ DAY B — LOWER QUAD + CORE ═══ */
{id:1,name:"LOWER A",dia:"Martes",sub:"Cuádriceps + Core · sin HIIT",color:C.orange,icon:"🦵",
 carbType:"ALTO",kcal:2200,pro:215,carbs:170,fat:65,endTime:"05:19",hiitTime:"",
 preWorkout:"The Curse! + L-Citrulline 8g (MÁXIMO) · 300ml",
 hiit:"",
 blocks:[
  {name:"ACTIVACIÓN",color:C.muted,time:"04:30",end:"04:35",exercises:[
   mk("Leg Swings × 4 dir.",null,"Frente/atrás + lateral · mano en la pared · lubricación articular de cadera","Cadera",[s("12/pierna","—",15,"Libre")]),
   mk("Glute Bridge",null,"2s pausa en la cima · empuja con los talones · activa el glúteo antes del Squat","Glúteo",[s("15","—",20,"Corporal"),s("15","—",20,"Corporal")]),
   mk("Goblet Squat",null,"Profundidad máxima · abre la cadera · activa el patrón motor del squat","Cadera / Rodilla",[s("10","—",20,"10-20 lb")]),
  ]},
  {name:"CUÁDRICEPS — ANCLA PRINCIPAL",color:C.orange,time:"04:35",end:"05:00",exercises:[
   mk("Smith Machine Squat ★",null,"ANCLA · empuja el suelo lejos · rodillas siguen los pies · profundidad mínima muslos paralelos al suelo",[s("12","2-0-1",120,"Calentamiento 40%"),s("8","3-1-1",120,"Activación 70%"),s("5","3-2-1",120,"FUERZA PAUSA 85% — 2s abajo"),s("10","3-1-1",90,"Hipertrofia 75%"),s("12","3-1-1",90,"Volumen 65%"),s("15","2-0-1",90,"Pump 50%")],true,"Cuádriceps / Glúteo",[{n:"Leg Press 45° (Prensa de Piernas)",e:"🤖",img:null,t:"Si no hay Smith · carga máxima posible · segura para entrenar solo · progresión sin límite"},{n:"Goblet Squat con Mancuerna",e:"🏋️",img:null,t:"Sin máquinas · patrón de movimiento idéntico · más core activo · ideal para técnica"}]),
   mk("Hack Squat + Drop",null,"Pies arriba en la plataforma · mayor activación vasto externo · drop -30% set final",[s("10","3-1-1",90,"Alta"),s("12","3-1-1",90,"Alta"),s("12","3-1-1",90,"Alta"),s("12+drop","3-1-1",90,"Drop -30%","Bajar -30% al fallo")],false,"Vasto Externo",[{n:"Leg Press Pies Altos en la Plataforma",e:"🤖",img:null,t:"Misma máquina leg press · pies arriba = mayor activación de glúteo e isquios"},{n:"Lunges con Mancuernas",e:"🏋️",img:null,t:"Sin hack squat · unilateral · mayor activación de estabilizadores · idéntico efecto metabólico"}]),
   mk("Smith Split Squat ★",null,"Barra sobre trapecios · pie trasero atrás y delantero adelante · ESTÁTICO: el Smith tiene recorrido fijo y no se puede caminar · baja vertical hasta que la rodilla trasera casi toque el suelo · empuja con el talón delantero · mismas series por pierna",[s("12/pierna","2-1-1",75,"30-40%"),s("12/pierna","2-1-1",75,"30-40%"),s("12/pierna","2-1-1",75,"30-40%")],true,"Cuádriceps / Glúteo Unilateral",[{n:"Step-Up con Mancuernas (cajón)",e:"🏋️",img:null,t:"Cajón 40-50 cm · mismo patrón unilateral · más énfasis en glúteo"},{n:"Lunges Caminando con Mancuernas",e:"🏋️",img:null,t:"Aquí sí se camina · más estabilizadores · mismo cuádriceps"}]),
  ]},
  {name:"GEMELOS",color:C.teal,time:"05:00",end:"05:09",exercises:[
   mk("Standing Calf Raise",null,"Talón baja al MÁXIMO antes de subir · 1s de pausa en el estiramiento · rango completo siempre · 5 series aquí + 5 de sóleo el viernes = 10 por semana",[s("20","3-1-2",45,"Moderada"),s("20","3-1-2",45,"Moderada"),s("20","3-1-2",45,"Moderada"),s("20","3-1-2",45,"Moderada"),s("20","3-1-2",45,"Fallo")],false,"Gastrocnemio",[{n:"Calf Raise en Escalón con Mancuerna",e:"🏋️",img:null,t:"Escalón + 1 mancuerna = mayor rango que la máquina · sin costo"},{n:"Donkey Calf Raise",e:"💪",img:null,t:"Cadera flexionada aísla el gastrocnemio al máximo"}]),
  ]},
  {name:"CORE (sin HIIT hoy)",color:C.red,time:"05:09",end:"05:19",exercises:[
   mk("Vacuum Abdominal",null,"Exhala TODO el aire · mete el ombligo hacia la columna · mantén 30s · PRIORIDAD: grasa troncal +1.6% en oct · hacer también en LISS y descanso· reduce perímetro abdominal con práctica consistente","Transverso Abdominal",[s("30s","—",30,"Contracción máxima"),s("30s","—",30,"Contracción máxima")],[{n:"Hollow Body Hold",e:"🧘",img:null,t:"Progresión natural del vacuum · activa toda la pared abdominal · más desafiante"},{n:"Contracción Isométrica en Postura",e:"🪑",img:null,t:"Sentado erguido · exhalar completamente · contraer navel a columna · mantener 20s"}]),
   mk("Dead Bug",null,"Espalda baja pegada al suelo SIEMPRE · extiende brazo y pierna opuestos · sin arquear la espalda","Core Anti-extensión",[s("10/lado","—",45,"Lento y controlado"),s("10/lado","—",45,"Lento y controlado")],[{n:"Bird Dog en Cuadrupedia",e:"🧘",img:null,t:"Base del Dead Bug · mismo anti-extensión · más fácil · perfecto para empezar el patrón"},{n:"Plancha con Toque de Hombro",e:"🧘",img:null,t:"Anti-rotación + anti-extensión combinados · progresión directa hacia Dead Bug"}]),
   mk("Cable Crunch",null,"FLEXIÓN CON CARGA · de rodillas, cuerda junto a la frente · redondea la columna llevando los codos hacia las rodillas (el trabajo es la flexión, no tirar con los brazos) · exhala al bajar · 1s apretando · único core con sobrecarga progresiva del plan",[s("12","2-1-2",60,"Moderada-alta"),s("12","2-1-2",60,"Fallo")],false,"Recto Abdominal",[{n:"Crunch Declinado con Disco",e:"🏋️",img:null,t:"Banco declinado + disco al pecho · flexión con carga sin polea"},{n:"Crunch con Peso en el Suelo",e:"🏋️",img:null,t:"Mancuerna sobre el pecho · la opción más simple y portable"}]),
  ]},
 ],
 meals:[
  {t:"04:00",n:"Pre-workout",d:"The Curse! + L-Citrulline 8g MÁXIMO",k:20},
  {t:"05:19",n:"Shake MAX ★",d:"Black Bear + Nestum 40g + Creatina 5g",k:265},
  {t:"06:30",n:"Desayuno MAX",d:"Avena 70g + 4 claras + 2 huevos + banano + miel",k:545},
  {t:"12:30",n:"Almuerzo",d:"Pavo 250g + Arroz Integral 90g + Cúrcuma + Jengibre",k:640},
  {t:"16:30",n:"Merienda",d:"Yogur Griego 200g + Banano + Nueces 20g",k:280},
  {t:"19:30",n:"🌙 Cena ZC",d:"Salmón 200g + Espárragos + Espinaca + Aguacate",k:520,zc:true},
 ]},

/* ═══ DAY C — UPPER PULL ═══ */
{id:2,name:"UPPER B",dia:"Jueves",sub:"Espalda + Pecho 2× + Brazos + Rehab Brazo Der.",color:C.purple,icon:"🔙",
 carbType:"ESTÁNDAR",kcal:2200,pro:220,carbs:150,fat:72,endTime:"05:44",hiitTime:"05:34",
 preWorkout:"The Curse! + L-Citrulline 6-8g · 300ml",
 hiit:"Remo Máquina · 5 × 60s ON / 60s OFF · 22-26 pal/min",
 blocks:[
  {name:"ACTIVACIÓN",color:C.muted,time:"04:30",end:"04:35",exercises:[
   mk("Dead Hang Pasivo",null,"Straps · índice libre · la gravedad abre la escápula completamente · movilidad espinal pre-Deadlift","Escápula / Columna",[s("25s","—",20,"Peso corporal"),s("25s","—",20,"Peso corporal")]),
   mk("Band Pull-Aparts",null,"Activa retractores escapulares antes de las grandes jaladas del día","Retractores",[s("15","—",20,"Banda"),s("15","—",20,"Banda")]),
   mk("Goblet Squat Lento",null,"Movilidad lumbar y torácica · Cat-Cow opcional → Goblet · profundidad máxima","Cadera / Columna",[s("10","—",20,"10-20 lb")]),
   mk("Curl Banda — Rehab Brazo Der.",null,"⚠️ CORRECCIÓN 15/oct: brazo der 11.1% grasa vs 7.9% izq · pisar banda con pie der · 4 dedos sin índice · curl 2-0-2 · hacer AMBOS brazos","Bíceps / Asimetría",[s("15","2-0-2",30,"Izq primero"),s("15","2-0-2",30,"Izq → Der"),s("15","2-0-2",30,"Fallo suave")]),
  ]},
  {name:"POTENCIA — ANCLA DEL CICLO",color:C.red,time:"04:35",end:"04:50",exercises:[
   mk("Deadlift Convencional Smith ★",null,"ANCLA · DEAD-STOP: bajar y SOLTAR la barra en cada rep · reset completo · escápulas retraídas · barra en el medio del pie · empuja el suelo lejos · straps sets 2-5",[s("8","2-0-1",120,"Calentamiento 50%"),s("5","3-1-1",180,"Activación 70%"),s("5","3-1-1",180,"FUERZA 85%"),s("5","3-1-1",180,"FUERZA 85%")],true,"Cadena Posterior Completa",[{n:"Peso Muerto Mancuernas (sumo o convencional)",e:"🏋️",img:null,t:"Si no hay Smith · posición sumo con 2 mancuernas · misma cadena posterior · más ROM"},{n:"Buenos Días (Good Morning)",e:"🏋️",img:null,t:"Hip-hinge sin cargar la espalda baja tanto · gran énfasis en erector + isquios · precursor del DL"}]),
  ]},
  {name:"JALÓN NEUTRO + REMO",color:C.purple,time:"04:50",end:"05:05",exercises:[
   mk("Lat Pulldown Neutro (V-Bar) + Straps",null,"VOLUMEN · agarre neutro con V-bar · codos pegados a las costillas · estira el dorsal completo arriba · excéntrica 3s · estímulo distinto al del lunes (ancho/pesado)",[s("10","3-1-1",75,"75%"),s("12","3-1-1",75,"70%"),s("12","3-1-1",60,"70% + 3 parciales")],false,"Dorsal Ancho (volumen)",[{n:"Dominadas Neutras con Asistencia",e:"🏋️",img:null,t:"Agarre neutro en barras paralelas · mismo patrón con peso corporal"},{n:"Jalón Unilateral en Polea",e:"📡",img:null,t:"Un brazo a la vez · mayor rango y corrige asimetrías"}]),
   mk("Chest-Supported Row",null,"El pecho NO se despega del respaldo nunca · 100% del trabajo a la espalda media",[s("10","3-1-1",75,"Moderada-alta"),s("12","3-1-1",75,"Alta"),s("10","3-1-1",75,"Alta + pausa-reps")],false,"Romboides / Trapecio Medio",[{n:"Remo Inclinado con Mancuernas",e:"🏋️",img:null,t:"Sin banco ajustable · mismo aislamiento de la espalda · más libertad de movimiento"},{n:"Remo en Máquina Sentado",e:"🤖",img:null,t:"Si no hay banco inclinado · sin riesgo de compensar · ideal en final de sesión con fatiga alta"}]),
  ]},
  {name:"PECHO — FRECUENCIA 2×",color:C.blue,time:"05:05",end:"05:14",exercises:[
   mk("Press Inclinado Mancuernas",null,"PECHO 2× POR SEMANA · banco 30° · agarre palm-only (4 dedos, sin apretar con el índice) o wraps · baja hasta sentir estiramiento, codos a 45° · 1s de pausa abajo · si el índice duele cambia a máquina o Smith (variantes)",[s("10","3-1-1",90,"Moderada-alta"),s("10","3-1-1",90,"Alta"),s("12","3-1-1",75,"Alta + fallo")],false,"Pecho (frecuencia 2×)",[{n:"Press Inclinado en Máquina",e:"🤖",img:null,t:"Sin agarre fino de mancuernas · protege el índice · mismo estímulo en pecho superior"},{n:"Press Inclinado Smith (wraps)",e:"🏋️",img:null,t:"Barra guiada + wrist wraps · la opción más segura con el índice lesionado"}]),
  ]},
  {name:"BRAZOS + DELTOIDES POSTERIOR",color:C.teal,time:"05:14",end:"05:34",exercises:[
   mk("Cable Curl → Hammer Curl SS",null,"Sin descanso entre ejercicios · Cable Curl activa bíceps largo · Hammer activa braquial",[s("15","3-1-1",45,"Superset"),s("15","3-1-1",45,"Superset"),s("15","3-1-1",45,"Superset")],false,"Bíceps / Braquial",[{n:"Curl Mancuernas Alternas + Hammer SS",e:"🏋️",img:null,t:"Mismo superset sin polea · mancuernas en ambos · idéntico resultado · más portable"},{n:"Preacher Curl Máquina",e:"🤖",img:null,t:"Aísla el bíceps completamente · sin trampa de cuerpo posible · drop sets fáciles"}]),
   mk("Rear Delt Fly → DB Lateral SS",null,"SUPERSET · Rear Delt (2s ISO) → DB Lateral palm-cup inmediato",[s("15","3-1-2",60,"Superset"),s("15","3-1-2",60,"Superset"),s("12","3-0-1",60,"Fallo Controlado")],false,"Deltoides Posterior + Lateral",[{n:"Reverse Fly Mancuernas en Banco Inclinado",e:"🏋️",img:null,t:"Banco inclinado boca abajo → mismo movimiento que la polea · más rango al final"},{n:"Pájaro Inclinado (Bent-Over Lateral Raise)",e:"🏋️",img:null,t:"De pie inclinado 45° → deltoides posterior bilateral · sin máquinas ni polea"}]),
   mk("Overhead Extension Cable",null,"Mismo cable · solo girás el cuerpo · cabeza larga activa · 1s tensión antes de extender",[s("12","3-1-1",60,"Media"),s("12","3-1-1",60,"Media"),s("12","3-1-1",60,"Fallo")],false,"Tríceps Cabeza Larga",[{n:"Skullcrusher Barra EZ",e:"🏋️",img:null,t:"Carga más pesada que el cable · barra EZ reduce estrés en muñecas · máxima masa en tríceps largo"},{n:"Kickback de Tríceps Mancuerna",e:"🏋️",img:null,t:"Unilateral · mayor rango al final del movimiento · corrige desbalances entre brazos"}]),
  ]},
 ],
 meals:[
  {t:"04:00",n:"Pre-workout",d:"The Curse! + L-Citrulline 6-8g",k:20},
  {t:"05:44",n:"Shake Post",d:"Black Bear + Nestum 30g + Creatina 5g",k:245},
  {t:"06:30",n:"Desayuno",d:"Omelette 5 claras + 2 huevos + Avena 50g + Banano",k:500},
  {t:"12:30",n:"Almuerzo",d:"Pollo 250g + Quinoa 80g + Brócoli + Pimiento",k:640},
  {t:"16:30",n:"Merienda",d:"Atún 150g + Queso Cottage + Pepino + Nueces",k:300},
  {t:"19:30",n:"🌙 Cena ZC",d:"Corvina 200g + Huevos 2 + Greens + Aguacate ½",k:495,zc:true},
 ]},

/* ═══ DAY D — LOWER POSTERIOR + CORE ═══ */
{id:3,name:"LOWER B",dia:"Viernes",sub:"Glúteo + Isquios + Core · sin HIIT",color:C.green,icon:"🏆",
 carbType:"ALTO",kcal:2200,pro:215,carbs:170,fat:65,endTime:"05:42",hiitTime:"",
 preWorkout:"The Curse! + L-Citrulline 6-8g · 250ml",
 hiit:"",
 blocks:[
  {name:"ACTIVACIÓN",color:C.muted,time:"04:30",end:"04:35",exercises:[
   mk("Leg Swings × 4 dir.",null,"Frente/atrás + lateral · mano en la pared · lubricación de cadera antes del Hip Thrust","Cadera",[s("12/pierna","—",15,"Libre")]),
   mk("Glute Bridge",null,"2s pausa en la cima · empuja con los talones · pre-activación glúteo antes del Hip Thrust","Glúteo",[s("15","—",20,"Corporal"),s("15","—",20,"Corporal")]),
   mk("Goblet Squat Lento",null,"Movilidad lumbar · profundidad máxima · activa el patrón motor de cadera","Cadera / Columna",[s("10","—",20,"10-20 lb")]),
  ]},
  {name:"CADENA POSTERIOR — ANCLA",color:C.green,time:"04:35",end:"05:12",exercises:[
   mk("Hip Thrust Smith ★ 2s ISO",null,"ANCLA · toalla entre barra y cadera · 2s ISO + APRIETA GLÚTEOS AL MÁXIMO en la cima · torso paralelo al suelo siempre · visualizá aplastar algo entre los glúteos",[s("12","2-2-1",90,"Moderada"),s("12","2-2-1",90,"Alta"),s("15","2-2-1",90,"Alta"),s("15","2-2-1",90,"Alta — fallo")],true,"Glúteo Máximo",[{n:"Hip Thrust con Mancuernas",e:"🏋️",img:null,t:"Mancuernas en el pliegue de la cadera · mismo movimiento si no hay Smith · 2s ISO igual"},{n:"Glute Kickback con Cable",e:"📡",img:null,t:"Unilateral · énfasis en glúteo mayor · útil para variedad cuando el Hip Thrust no está disponible"}]),
   mk("RDL Smith + Straps",null,"Straps completos · EXCÉNTRICA 3s controlada · cadera hacia atrás · tirón en isquios a mitad de espinilla = estiramiento máximo · más daño muscular = más crecimiento",[s("10","3-1-1",90,"Moderada-alta"),s("10","3-1-1",90,"Alta"),s("10","3-1-1",90,"Alta")],false,"Isquiotibiales / Glúteo",[{n:"RDL Mancuernas (Stiff-Leg Dumbbell Deadlift)",e:"🏋️",img:null,t:"Sin barra · mayor rango por posición de las mancuernas · mismo patrón hip-hinge"},{n:"Buenos Días (Good Morning)",e:"🏋️",img:null,t:"Erector lumbar + isquios · hip-hinge avanzado · sin peso en manos · menos estrés en la zona"}]),
   mk("Lying Leg Curl + Drop",null,"Caderas NO se levantan del banco · EXCÉNTRICA 3s al volver · 2s ISO talón-glúteo · 1 drop en el set final · más daño muscular = más hipertrofia de isquios",[s("12","3-1-2",75,"Alta"),s("12","3-1-2",75,"Alta"),s("12+drop","3-1-2",75,"Drop -30%","Drop al fallo")],false,"Isquiotibiales",[{n:"Leg Curl de Pie con Polea Baja",e:"📡",img:null,t:"Unilateral con tobillera · mayor ROM que la máquina acostado · activa bíceps femoral largo"},{n:"Good Morning (como alternativa de isquio)",e:"🏋️",img:null,t:"Sin acceso a ninguna máquina · el hip-hinge activa isquios de forma funcional y pesada"}]),
  ]},
  {name:"REMO UNILATERAL + SÓLEO",color:C.teal,time:"05:12",end:"05:32",exercises:[
   mk("Single-Arm Row — Hook",null,"Hook muñeca D → cuerda I · hombro completamente adelante en el estiramiento · da frecuencia adicional a la espalda",[s("12/lado","3-0-1",60,"Alta"),s("12/lado","3-0-1",60,"Alta"),s("12/lado","3-0-1",60,"Alta")],false,"Dorsal / Romboides Unilateral",[{n:"Remo Mancuerna 1 Brazo en Banco",e:"🏋️",img:null,t:"El remo unilateral clásico · mismo patrón · sin necesitar gancho o cuerda · más control"},{n:"Remo Invertido en Barra (Bodyweight Row)",e:"🏋️",img:null,t:"Solo necesitás una barra baja · peso corporal · excelente activación dorsal · sin mancuernas"}]),
   mk("Seated Calf Raise",null,"Rodilla flexionada desactiva gastrocnemio · aísla el sóleo · volumen desde abajo · 5 series aquí + 5 de gastrocnemio el martes","Sóleo",[s("20","3-1-2",45,"Media"),s("20","3-1-2",45,"Media"),s("20","3-1-2",45,"Media"),s("20","3-1-2",45,"Media"),s("20","3-1-2",45,"Fallo")],[{n:"Calf Raise Sentado con Mancuerna en Rodilla",e:"🏋️",img:null,t:"Mancuerna sobre la rodilla = mismo aislamiento del sóleo sin máquina · sin costo extra"},{n:"Calf Raise con Disco en Ambas Rodillas",e:"💿",img:null,t:"Carga más estable que la mancuerna · mayor volumen posible · mismo músculo aislado"}]),
  ]},
  {name:"CORE (sin HIIT hoy)",color:C.red,time:"05:32",end:"05:42",exercises:[
   mk("Vacuum Abdominal",null,"Exhala TODO el aire · mete el ombligo hacia la columna · mantén 30s · transverso activo","Transverso Abdominal",[s("30s","—",30,"Contracción máxima"),s("30s","—",30,"Contracción máxima")],[{n:"Hollow Body Hold",e:"🧘",img:null,t:"Progresión natural del vacuum · activa toda la pared abdominal · más desafiante"},{n:"Contracción Isométrica en Postura",e:"🪑",img:null,t:"Sentado erguido · exhalar completamente · contraer navel a columna · mantener 20s"}]),
   mk("Pallof Press",null,"Cable al pecho · empuja al frente · mantén 2s · resistir la rotación es el trabajo · no mover las caderas",[s("12/lado","—",45,"Moderada"),s("12/lado","—",45,"Moderada")],false,"Core Anti-rotación",[{n:"Rotación de Tronco con Mancuerna",e:"🏋️",img:null,t:"Mancuerna con ambas manos → rotación controlada · anti-rotación sin polea · mismo efecto"},{n:"Plancha Lateral (Side Plank)",e:"🧘",img:null,t:"Anti-flexión lateral · activa cuadrado lumbar + oblicuo externo · sin equipo necesario"}]),
   mk("Cable Crunch",null,"FLEXIÓN CON CARGA · de rodillas, cuerda junto a la frente · redondea la columna llevando los codos hacia las rodillas (el trabajo es la flexión, no tirar con los brazos) · exhala al bajar · 1s apretando · único core con sobrecarga progresiva del plan",[s("12","2-1-2",60,"Moderada-alta"),s("12","2-1-2",60,"Fallo")],false,"Recto Abdominal",[{n:"Crunch Declinado con Disco",e:"🏋️",img:null,t:"Banco declinado + disco al pecho · flexión con carga sin polea"},{n:"Crunch con Peso en el Suelo",e:"🏋️",img:null,t:"Mancuerna sobre el pecho · la opción más simple y portable"}]),
  ]},
 ],
 meals:[
  {t:"04:00",n:"Pre-workout",d:"The Curse! + L-Citrulline 6-8g",k:20},
  {t:"05:42",n:"Shake MAX ★",d:"Black Bear + Nestum 40g + Creatina 5g",k:265},
  {t:"07:00",n:"Desayuno MAX",d:"Avena 70g + 5 claras + 2 huevos + banano + miel",k:570},
  {t:"12:30",n:"Almuerzo",d:"Carne magra 220g + Camote 120g + Ensalada verde",k:620},
  {t:"16:30",n:"Merienda",d:"Yogur Griego 200g + Black Bear ½ + Nueces 20g",k:300},
  {t:"19:30",n:"🌙 Cena ZC",d:"Pollo 220g + Huevos 2 + Brócoli + Aguacate ½",k:455,zc:true},
 ]},
];

/* ═══════════ RECETAS CON PRECIOS EN QUETZALES ═══════════ */
function getMealCat(n){
  if(n.includes("Pre-workout")) return "pre";
  if(n.includes("Shake")||n.includes("MAX ★")) return "shake";
  if(n.includes("Desayuno")) return "desayuno";
  if(n.includes("Almuerzo")) return "almuerzo";
  if(n.includes("Merienda")) return "merienda";
  if(n.includes("Cena")||n.includes("ZC")) return "cena";
  return null;
}

/* r = {n,t,cq,is:[{q,i,p,r}],ps:[],tip?} */
const MEAL_OPTS={
"pre":[
 {n:"Café negro concentrado",t:"5 min",cq:2,is:[{q:"10g",i:"Café molido",p:0.50,r:"Q25/250g"},{q:"240ml",i:"Agua",p:0,r:"—"}],ps:["Preparar café negro sin azúcar ni leche.","Temperatura caliente o fría según preferencia.","Tomar 20 minutos antes del entreno."],tip:"La cafeína del café negro tiene el mismo efecto vasodilatador que el pre-entreno. Sin azúcar = sin insulina = mejor oxidación de grasa."},
 {n:"Agua de jengibre + limón + miel",t:"3 min",cq:3,is:[{q:"1cm",i:"Jengibre fresco rallado",p:0.75,r:"Q3/raíz"},{q:"½ ud",i:"Limón",p:0.40,r:"Q0.75/ud"},{q:"5ml",i:"Miel de abeja",p:0.90,r:"Q18/220ml"},{q:"300ml",i:"Agua caliente",p:0,r:"—"}],ps:["Rallar o picar fino el jengibre.","Verter agua caliente e infusionar 2 minutos.","Exprimir el limón y agregar la miel.","Mezclar y tomar."],tip:"El jengibre tiene gingerol — antiinflamatorio directo sobre grasa visceral. La miel da energía de liberación rápida sin el crash del azúcar refinada."},
 {n:"Jugo de remolacha + naranja",t:"8 min",cq:6,is:[{q:"1 ud",i:"Remolacha pequeña",p:4,r:"Q5/lb"},{q:"1 ud",i:"Naranja",p:1.50,r:"Q1.50/ud"},{q:"100ml",i:"Agua",p:0,r:"—"}],ps:["Pelar y cortar la remolacha en cubos.","Exprimir la naranja.","Licuar remolacha + jugo de naranja + agua.","Colar si se desea. Tomar 20-30 min antes."],tip:"Los nitratos de la remolacha se convierten en óxido nítrico → vasodilatación similar a la L-Citrulina. Opción 100% natural y barata."},
 {n:"Té verde + miel",t:"3 min",cq:2,is:[{q:"1 sobre",i:"Té verde",p:0.75,r:"Q18/24 sobres"},{q:"10ml",i:"Miel de abeja",p:1.80,r:"Q18/220ml"},{q:"250ml",i:"Agua caliente 80°C",p:0,r:"—"}],ps:["Verter agua a 80°C sobre el sobre de té (no hirviendo).","Infusionar 3 minutos exactos.","Retirar el sobre, agregar la miel.","Tomar tibio."],tip:"L-teanina del té + cafeína = energía sostenida sin ansiedad. El EGCG activa la lipólisis y es la misma molécula del suplemento a Q0.75/dosis."},
 {n:"Jugo de naranja natural",t:"5 min",cq:5,is:[{q:"3 ud",i:"Naranjas",p:4.50,r:"Q1.50/ud"},{q:"Pizca",i:"Sal rosa (opcional)",p:0.10,r:"Q5/bolsa"}],ps:["Exprimir las 3 naranjas a temperatura ambiente.","No agregar azúcar.","Opcional: pizca de sal rosa para electrolitos.","Consumir dentro de 10 minutos de preparado para no perder la vitamina C."],tip:"La fructosa de la naranja repone glucógeno hepático antes del entreno. La vitamina C reduce el cortisol post-entreno en hasta 25%."},
],
"shake":[
 {n:"Shake Black Bear + Nestum (estándar plan)",t:"2 min",cq:14,is:[{q:"1 scoop",i:"Black Bear Proteína",p:10,r:"Q300/bote 30sv"},{q:"30g",i:"Nestum de maíz",p:1.68,r:"Q28/500g"},{q:"5g",i:"Creatina Monohidrato",p:2.50,r:"Q100/200g"},{q:"300ml",i:"Agua fría",p:0,r:"—"}],ps:["Verter 300ml agua fría en shaker.","Agregar Black Bear y mezclar 10 segundos.","Añadir Nestum, agitar 20 segundos con energía.","Incorporar creatina, agitar 10 segundos más.","Consumir dentro de los primeros 30 minutos post-entreno."],tip:"El Nestum aporta maltodextrina de liberación rápida que repone el glucógeno muscular. No sustituir por otro cereal — la respuesta insulínica es diferente y más efectiva."},
 {n:"Huevos Scrambled + Avena (sin proteína en polvo)",t:"10 min",cq:10,is:[{q:"4 ud",i:"Huevos enteros",p:4.80,r:"Q1.20/ud"},{q:"50g",i:"Avena en hojuelas",p:2.80,r:"Q28/500g"},{q:"1 ud",i:"Banano",p:0.80,r:"Q0.80/ud"},{q:"10ml",i:"Miel de abeja",p:1.80,r:"Q18/220ml"},{q:"Spray",i:"Aceite de coco",p:0.50,r:"—"}],ps:["Cocinar avena con 150ml agua + sal, 5 minutos revolviendo.","Batir los 4 huevos con sal y pimienta.","Cocinar scrambled en sartén con spray, 3 minutos suaves.","Servir avena en bowl, huevos encima.","Banano en rodajas y miel sobre todo."],tip:"4 huevos = 24g proteína de la mayor biodisponibilidad del reino animal. Esta opción funciona igual que el shake si la proteína en polvo se acaba — el cuerpo no distingue la fuente."},
 {n:"Yogur Griego + Banano + Miel",t:"2 min",cq:17,is:[{q:"200g",i:"Yogur griego natural",p:14,r:"Q35/500g"},{q:"1 ud",i:"Banano maduro",p:0.80,r:"Q0.80/ud"},{q:"15ml",i:"Miel de abeja",p:2.70,r:"Q18/220ml"}],ps:["Colocar el yogur griego en bowl amplio.","Cortar el banano en rodajas.","Distribuir el banano sobre el yogur.","Rociar la miel encima. Tomar inmediatamente."],tip:"Yogur griego = caseína + whey naturales. El banano + miel dan el pico glucémico que el cuerpo necesita para transportar aminoácidos al músculo post-entreno."},
 {n:"Leche + Avena + Banano (el más económico)",t:"5 min",cq:7,is:[{q:"250ml",i:"Leche descremada",p:3.50,r:"Q14/lt"},{q:"40g",i:"Avena en hojuelas",p:2.24,r:"Q28/500g"},{q:"1 ud",i:"Banano",p:0.80,r:"Q0.80/ud"},{q:"5ml",i:"Miel",p:0.90,r:"Q18/220ml"}],ps:["Hervir la avena con la leche a fuego medio, 5 minutos revolviendo.","Agregar la miel y mezclar bien.","Servir en bowl.","Banano en rodajas encima. Consumir caliente."],tip:"La lactosa de la leche descremada es un carbohidrato de liberación media que evita el pico-caída rápido. Para días con menos presupuesto esta opción cubre las necesidades perfectamente."},
 {n:"Atún + Galletas María + Banano (ultra rápido)",t:"2 min",cq:16,is:[{q:"1 lata",i:"Atún en agua 170g",p:14,r:"Q14/lata"},{q:"10 ud",i:"Galletas María",p:1.60,r:"Q8/paquete"},{q:"1 ud",i:"Banano",p:0.80,r:"Q0.80/ud"}],ps:["Abrir y escurrir muy bien el atún.","Comer el atún directamente con las galletas.","Banano completo al final como fuente de carbos rápidos.","Opcional: agregar mostaza al atún para mejor sabor."],tip:"La opción más rápida del plan. Las galletas María tienen una mezcla de azúcares simples y complejos que funcionan como carbos post-entreno aceptables. Solo para cuando hay prisa real."},
],
"desayuno":[
 {n:"Avena Power Bowl + Huevos (estándar plan)",t:"12 min",cq:14,is:[{q:"60g",i:"Avena en hojuelas",p:3.36,r:"Q28/500g"},{q:"5 ud",i:"Claras de huevo",p:6,r:"Q1.20/ud"},{q:"2 ud",i:"Huevos enteros",p:2.40,r:"Q1.20/ud"},{q:"1 ud",i:"Banano",p:0.80,r:"Q0.80/ud"},{q:"3g",i:"Canela molida",p:0.50,r:"Q5/frasco"},{q:"Spray",i:"Aceite de coco",p:0.50,r:"—"}],ps:["Hervir avena con 180ml agua + canela + sal, 5 minutos.","Batir claras + huevos con sal y pimienta.","Cocinar scrambled en sartén con spray, 3 minutos suaves.","Servir avena en bowl, huevos encima, banano en rodajas."],tip:"La combinación avena + huevos + banano da proteína de alta calidad + carbos complejos + simples en la proporción óptima para músculo y energía sostenida hasta el almuerzo."},
 {n:"Tortillas + Frijoles + Huevo + Aguacate (desayuno guatemalteco)",t:"15 min",cq:12,is:[{q:"3 ud",i:"Tortillas de maíz",p:1.50,r:"Q6/docena"},{q:"1 taza",i:"Frijoles negros cocidos",p:4,r:"Q7/lb crudo"},{q:"2 ud",i:"Huevos enteros",p:2.40,r:"Q1.20/ud"},{q:"½ ud",i:"Aguacate",p:4,r:"Q8/ud"},{q:"Spray",i:"Aceite",p:0.30,r:"—"}],ps:["Calentar los frijoles ya cocidos en sartén, 5 minutos.","Freír los huevos con spray o cocerlos en agua.","Calentar las tortillas en comal seco 30 segundos por lado.","Servir: frijoles + huevos + aguacate en rebanadas. Sal al gusto."],tip:"El desayuno más guatemalteco y más económico del plan. Los frijoles negros + maíz forman proteína completa (todos los aminoácidos esenciales). Cocinar frijoles el domingo para toda la semana — Q7/lb alcanza para 5 desayunos."},
 {n:"Omelette de Claras con Verduras",t:"15 min",cq:14,is:[{q:"6 ud",i:"Claras de huevo",p:7.20,r:"Q1.20/ud"},{q:"2 ud",i:"Huevos enteros",p:2.40,r:"Q1.20/ud"},{q:"½ ud",i:"Tomate",p:1.50,r:"Q5/lb"},{q:"¼ ud",i:"Cebolla blanca",p:0.75,r:"Q3/lb"},{q:"¼ ud",i:"Chile pimiento",p:0.75,r:"Q5/lb"},{q:"Spray",i:"Aceite oliva",p:0.50,r:"—"}],ps:["Picar tomate, cebolla y chile en cubos pequeños.","Saltear verduras con spray, 2 minutos a fuego medio.","Batir claras + huevos con sal y pimienta negra.","Verter sobre las verduras en la sartén.","Cuando los bordes cuajen, doblar a la mitad. Cocinar 1 min más.","Servir inmediatamente."],tip:"El omelette no se pega si la sartén está bien caliente ANTES de agregar el spray. El secreto es fuego medio-bajo una vez vertidos los huevos — el calor alto los endurece demasiado rápido."},
 {n:"Pancakes de Avena y Banano",t:"15 min",cq:10,is:[{q:"80g",i:"Avena en hojuelas",p:4.48,r:"Q28/500g"},{q:"1 ud",i:"Banano grande maduro",p:0.80,r:"Q0.80/ud"},{q:"1 ud",i:"Huevo entero",p:1.20,r:"Q1.20/ud"},{q:"15ml",i:"Miel de abeja",p:2.70,r:"Q18/220ml"},{q:"Spray",i:"Aceite de coco",p:0.50,r:"—"}],ps:["Licuar avena + banano + huevo + pizca de sal hasta obtener masa homogénea.","Calentar sartén con spray a fuego medio.","Verter ¼ de la masa por pancake (quedan 3-4 unidades).","Cocinar 2-3 minutos por lado hasta dorado.","Servir con miel encima."],tip:"La avena licuada cambia completamente de textura — queda como harina fina. El banano muy maduro (con manchas) aporta más dulzor natural y actúa como sustituto del azúcar. No se necesita más."},
 {n:"Pan Integral + Huevos Duros + Aguacate",t:"12 min",cq:12,is:[{q:"2 rebanas",i:"Pan integral",p:4,r:"Q20/pan 10 rebanas"},{q:"3 ud",i:"Huevos enteros",p:3.60,r:"Q1.20/ud"},{q:"¼ ud",i:"Aguacate",p:2,r:"Q8/ud"},{q:"1 ud",i:"Tomate mediano",p:2,r:"Q5/lb"},{q:"½ ud",i:"Limón",p:0.40,r:"Q0.75/ud"}],ps:["Colocar huevos en agua fría y llevar a hervor. Desde el hervor, 10 minutos exactos.","Enfriar en agua helada 2 minutos para que la cáscara salga fácil.","Tostar el pan integral en comal o tostadora.","Aplastar el aguacate sobre el pan con sal y limón.","Agregar tomate en rodajas y huevos en cuartos encima."],tip:"El pan integral tiene fibra que ralentiza la absorción de glucosa. Los huevos duros son la proteína pre-preparada más conveniente — hacer 6 el domingo y guardar en el refrigerador para toda la semana."},
],
"almuerzo":[
 {n:"Pollo a la Plancha + Arroz + Brócoli",t:"25 min",cq:25,is:[{q:"200g",i:"Pechuga de pollo",p:15.40,r:"Q35/lb ≈ Q77/kg"},{q:"80g",i:"Arroz blanco",p:2.40,r:"Q6/lb"},{q:"150g",i:"Brócoli",p:3,r:"Q10/ud 500g"},{q:"80g",i:"Zanahoria",p:1.28,r:"Q4/lb"},{q:"10ml",i:"Salsa soya",p:0.80,r:"Q15/botella"},{q:"5ml",i:"Aceite oliva",p:1.50,r:"Q60/250ml"},{q:"2 dientes",i:"Ajo",p:0.50,r:"Q3/cabeza"}],ps:["Cocinar arroz: 80g + 160ml agua + sal → hervir, bajar fuego, tapar 18 minutos.","Sazonar pollo con ajo + soya + sal + pimienta.","Cocer brócoli + zanahoria al vapor 5 minutos (firmes, no blandos).","Calentar sartén con aceite oliva a fuego alto. Dorar pollo 6 min por lado.","Servir: arroz → verduras → pollo encima."],tip:"El truco para pollo dorado perfecto: secar la pechuga con papel absorbente antes de ponerla en la sartén. Humedad = vapor = cocción sin color. Seco = costra dorada real."},
 {n:"Frijoles + Arroz + Huevo + Ensalada (el más económico)",t:"15 min",cq:12,is:[{q:"1 taza",i:"Frijoles negros cocidos",p:4,r:"Q7/lb crudo"},{q:"80g",i:"Arroz blanco",p:2.40,r:"Q6/lb"},{q:"2 ud",i:"Huevos enteros",p:2.40,r:"Q1.20/ud"},{q:"¼ ud",i:"Lechuga",p:1.50,r:"Q6/ud"},{q:"½ ud",i:"Tomate",p:1.50,r:"Q5/lb"},{q:"5ml",i:"Aceite",p:0.50,r:"—"}],ps:["Calentar frijoles ya cocidos con sal y aceite, 5 minutos (se preparan en cantidad el domingo).","Cocinar arroz 18 minutos o calentar ya cocido.","Freír o revolver los huevos en sartén con spray.","Picar lechuga + tomate, agregar sal y limón.","Servir todo en plato. Frijoles + arroz + huevo + ensalada al lado."],tip:"El plato más económico y más completo del plan. Frijoles + huevo = proteína completa. El maíz del arroz + frijoles = el dúo proteico que alimentó a los mayas. Q12 por almuerzo con alto valor nutricional."},
 {n:"Atún + Papa Cocida + Ensalada",t:"20 min",cq:22,is:[{q:"1 lata",i:"Atún en agua 170g",p:14,r:"Q14/lata"},{q:"200g",i:"Papa mediana",p:1.60,r:"Q4/lb"},{q:"½ ud",i:"Lechuga",p:3,r:"Q6/ud"},{q:"1 ud",i:"Tomate",p:2,r:"Q5/lb"},{q:"5ml",i:"Mostaza Dijon",p:0.80,r:"Q15/botella"},{q:"1 ud",i:"Limón",p:0.75,r:"Q0.75/ud"}],ps:["Cocer la papa entera en agua hirviendo con sal, 15-18 minutos (cuchillo entra fácil = lista).","Escurrir y abrir el atún bien seco.","Mezclar atún + mostaza + limón + sal en bowl.","Picar lechuga + tomate, exprimir limón + sal.","Servir: papa cortada en mitades + mezcla de atún + ensalada al lado."],tip:"La papa cocida (no frita) tiene un índice glucémico moderado que da energía sostenida. Enfriada en el refrigerador 1 hora se convierte en almidón resistente — mejor aún para la microbiota intestinal y control glucémico."},
 {n:"Sardinas + Arroz + Chirmol",t:"18 min",cq:16,is:[{q:"1 lata",i:"Sardinas en salsa de tomate 425g",p:10,r:"Q10/lata"},{q:"80g",i:"Arroz blanco",p:2.40,r:"Q6/lb"},{q:"2 ud",i:"Tomate",p:4,r:"Q5/lb"},{q:"¼ ud",i:"Cebolla blanca",p:0.75,r:"Q3/lb"},{q:"1 ud",i:"Limón",p:0.75,r:"Q0.75/ud"}],ps:["Cocinar arroz 18 minutos con sal.","Para el chirmol: picar tomate + cebolla muy finamente.","Mezclar tomate + cebolla + jugo de limón + sal → chirmol fresco.","Calentar las sardinas con su salsa en sartén 3 minutos.","Servir: arroz + sardinas encima + chirmol por encima de todo."],tip:"Las sardinas tienen más Omega-3 EPA+DHA que el salmón y cuestan 10 veces menos. Comerlas 2-3 veces/semana reduce la inflamación visceral. El chirmol guatemalteco es básicamente salsa mediterránea — tomate crudo + cebolla = licopeno + quercetina antiinflamatoria."},
 {n:"Tilapia + Ejotes + Zanahoria",t:"22 min",cq:22,is:[{q:"200g",i:"Filete de tilapia",p:12.40,r:"Q28/lb ≈ Q62/kg"},{q:"100g",i:"Ejotes frescos",p:3,r:"Q6/lb"},{q:"150g",i:"Zanahoria",p:2.40,r:"Q4/lb"},{q:"80g",i:"Arroz",p:2.40,r:"Q6/lb"},{q:"½ cdita",i:"Cúrcuma",p:0.30,r:"Q15/frasco"},{q:"1 ud",i:"Limón",p:0.75,r:"Q0.75/ud"},{q:"2 dientes",i:"Ajo",p:0.50,r:"Q3/cabeza"}],ps:["Cocinar arroz 18 minutos con sal.","Sazonar tilapia con cúrcuma + ajo + limón + sal por ambos lados.","Cocinar tilapia en sartén con spray, 4-5 min por lado sin mover al inicio.","Cocer ejotes + zanahoria al vapor 6 minutos (firmes).","Servir: arroz + verduras + tilapia encima. Limón extra."],tip:"La tilapia es el pescado más económico con proteína completa en Guatemala. La cúrcuma sobre el pescado no es solo color — el calor activa la curcumina que tiene efecto directo sobre los adipocitos viscerales."},
],
"merienda":[
 {n:"Yogur Griego + Nueces",t:"2 min",cq:20,is:[{q:"200g",i:"Yogur griego natural",p:14,r:"Q35/500g genérico"},{q:"20g",i:"Nueces de castilla",p:6,r:"Q30/100g"}],ps:["Colocar el yogur en bowl.","Agregar las nueces picadas o enteras encima.","Opcional: espolvorear canela molida.","Consumir inmediatamente."],tip:"El yogur griego tiene caseína — proteína de digestión lenta perfecta para mantener el anabolismo entre almuerzo y cena. Las nueces tienen ALA (Omega-3 vegetal) que, junto con el Omega-3 del suplemento, multiplica el efecto antiinflamatorio."},
 {n:"Banano + Cacahuates Tostados (la más económica)",t:"1 min",cq:3,is:[{q:"1 ud",i:"Banano maduro",p:0.80,r:"Q0.80/ud"},{q:"40g",i:"Cacahuates tostados sin sal",p:2,r:"Q10/200g"}],ps:["Pelar el banano.","Comer en alternancia: un bocado de banano, un puñado de cacahuates.","Sin preparación adicional."],tip:"La merienda más barata y más conveniente del plan. Los cacahuates son legumbre, no fruto seco — tienen más proteína que las nueces a un tercio del precio. Q3 por una merienda de 250 kcal con buen perfil de macro."},
 {n:"Huevos Duros + Tomate",t:"12 min",cq:6,is:[{q:"2 ud",i:"Huevos enteros",p:2.40,r:"Q1.20/ud"},{q:"1 ud",i:"Tomate mediano",p:2,r:"Q5/lb"},{q:"½ ud",i:"Limón",p:0.40,r:"Q0.75/ud"},{q:"Pizca",i:"Sal y pimienta",p:0.20,r:"—"}],ps:["Colocar huevos en agua fría, llevar a hervor.","Desde el hervor, exactamente 10 minutos a fuego medio.","Enfriar 2 minutos en agua helada para pelar fácil.","Pelar y servir con tomate en rodajas, limón y sal."],tip:"Preparar 6 huevos duros el domingo y guardar en refrigerador. Merienda de 5 segundos los próximos 4 días. La yema tiene colina, vitamina D y grasa buena — no separarla."},
 {n:"Atún + Pepino + Limón",t:"3 min",cq:17,is:[{q:"1 lata",i:"Atún en agua 170g",p:14,r:"Q14/lata"},{q:"½ ud",i:"Pepino",p:2,r:"Q4/ud"},{q:"1 ud",i:"Limón",p:0.75,r:"Q0.75/ud"},{q:"Pizca",i:"Sal",p:0.10,r:"—"}],ps:["Escurrir el atún muy bien con colador.","Cortar el pepino en rodajas finas.","Servir el atún sobre el pepino.","Exprimir el limón generosamente + sal. Listo."],tip:"El pepino tiene 95% de agua — hidrata, tiene cero calorías reales y da volumen que engaña al estómago. El atún encima = proteína completa en 3 minutos. La opción ideal para días de mucho trabajo."},
 {n:"Queso Fresco + Pepino + Chile Piquin",t:"3 min",cq:9,is:[{q:"100g",i:"Queso fresco guatemalteco",p:4.85,r:"Q22/lb"},{q:"½ ud",i:"Pepino",p:2,r:"Q4/ud"},{q:"1 ud",i:"Limón",p:0.75,r:"Q0.75/ud"},{q:"Al gusto",i:"Chile piquin en polvo",p:0.50,r:"Q5/bolsa"}],ps:["Cortar el queso fresco en cuadros de 2cm.","Cortar el pepino en palitos o medias lunas.","Servir juntos en plato o tupper.","Exprimir el limón, espolvorear chile y sal."],tip:"El queso fresco guatemalteco tiene proteína y calcio similares al cottage a la mitad del precio. Q4.85 por 100g vs Q12 del cottage importado. El chile piquin aumenta el metabolismo transitoriamente y da sabor sin calorías."},
],
"cena":[
 {n:"Tilapia + Espinaca + Aguacate",t:"18 min",cq:22,is:[{q:"200g",i:"Filete de tilapia",p:12.40,r:"Q28/lb ≈ Q62/kg"},{q:"100g",i:"Espinaca fresca",p:3.50,r:"Q7/bolsa 200g"},{q:"½ ud",i:"Aguacate",p:4,r:"Q8/ud"},{q:"2 dientes",i:"Ajo",p:0.50,r:"Q3/cabeza"},{q:"1 ud",i:"Limón",p:0.75,r:"Q0.75/ud"},{q:"½ cdita",i:"Cúrcuma",p:0.30,r:"Q15/frasco"}],ps:["Sazonar tilapia con ajo + cúrcuma + limón + sal por ambos lados.","Calentar sartén con spray a fuego medio-alto.","Cocinar tilapia 4-5 min por lado SIN mover al inicio para que selle.","En misma sartén, saltear espinaca con ajo 2 minutos hasta reducida.","Servir espinaca → tilapia → aguacate en rebanadas. Limón extra."],tip:"La cena ZC perfecta: proteína completa + grasa saludable + vegetales = insulina mínima nocturna = lipólisis activa 7-8 horas. La cúrcuma antes de dormir tiene efecto antiinflamatorio que trabaja mientras dormís."},
 {n:"Huevos Revueltos + Espinaca + Tomate (ultra económico ZC)",t:"10 min",cq:10,is:[{q:"4 ud",i:"Huevos enteros",p:4.80,r:"Q1.20/ud"},{q:"50g",i:"Espinaca fresca",p:1.75,r:"Q7/bolsa 200g"},{q:"½ ud",i:"Tomate",p:1.50,r:"Q5/lb"},{q:"¼ ud",i:"Cebolla",p:0.75,r:"Q3/lb"},{q:"5ml",i:"Aceite",p:0.80,r:"—"}],ps:["Picar cebolla y tomate en cubos pequeños.","Saltear con aceite a fuego medio, 2 minutos.","Agregar la espinaca, 1 minuto hasta reducida.","Batir los 4 huevos con sal y pimienta.","Verter sobre las verduras y revolver suavemente hasta cuajados. Servir."],tip:"La cena ZC más económica del plan — Q10 por plato. 4 huevos = 28g de proteína de máxima biodisponibilidad. La espinaca tiene magnesio que mejora la calidad del sueño y la recuperación muscular nocturna."},
 {n:"Pollo a la Plancha + Brócoli + Ensalada",t:"20 min",cq:23,is:[{q:"200g",i:"Pechuga de pollo",p:15.40,r:"Q35/lb ≈ Q77/kg"},{q:"200g",i:"Brócoli",p:4,r:"Q10/ud 500g"},{q:"¼ ud",i:"Lechuga",p:1.50,r:"Q6/ud"},{q:"1 ud",i:"Limón",p:0.75,r:"Q0.75/ud"},{q:"5ml",i:"Aceite oliva",p:1.50,r:"Q60/250ml"}],ps:["Sazonar el pollo con sal, pimienta y limón por ambos lados.","Calentar sartén con aceite a fuego medio, colocar pollo y tapar.","Cocinar 8-9 min por lado CON TAPA — la tapa retiene humedad, evita el resecamiento.","Cocer brócoli al vapor 5-6 min (verde brillante = punto perfecto).","Picar lechuga con limón y sal. Servir todo junto."],tip:"El pollo con tapa es el secreto para pechuga jugosa. Sin tapa = se reseca en 3 minutos. Con tapa = se cocina en vapor propio y queda tierno siempre. El brócoli al vapor (no hervido) conserva el 90% de su sulforafano — el compuesto más antiinflamatorio del vegetal."},
 {n:"Sardinas + Ensalada Verde (la más rápida ZC)",t:"5 min",cq:18,is:[{q:"1 lata grande",i:"Sardinas 425g",p:10,r:"Q10/lata"},{q:"½ ud",i:"Lechuga",p:3,r:"Q6/ud"},{q:"1 ud",i:"Tomate",p:2,r:"Q5/lb"},{q:"½ ud",i:"Pepino",p:2,r:"Q4/ud"},{q:"1 ud",i:"Limón",p:0.75,r:"Q0.75/ud"}],ps:["Abrir las sardinas y drenar el exceso de aceite con la tapa.","Picar lechuga, tomate y pepino en trozos medianos.","Colocar ensalada en el plato.","Poner las sardinas encima con todo su líquido de tomate.","Exprimir el limón generoso + sal al gusto."],tip:"La cena ZC más rápida del plan — 5 minutos reales. Las sardinas tienen más Omega-3 EPA+DHA por costo que cualquier pescado en el mercado guatemalteco. Consumirlas 2-3 veces/semana es la inversión de Q10 con mayor retorno antiinflamatorio posible."},
 {n:"Carne Molida Magra + Lechuga + Pepino",t:"15 min",cq:27,is:[{q:"180g",i:"Carne molida magra de res",p:18.90,r:"Q42/lb ≈ Q92/kg"},{q:"½ ud",i:"Lechuga",p:3,r:"Q6/ud"},{q:"½ ud",i:"Pepino",p:2,r:"Q4/ud"},{q:"1 ud",i:"Tomate",p:2,r:"Q5/lb"},{q:"1 ud",i:"Limón",p:0.75,r:"Q0.75/ud"}],ps:["Sazonar la carne con sal, pimienta y ajo en polvo.","Calentar sartén SIN aceite a fuego medio-alto — la carne magra tiene suficiente grasa propia.","Cocinar revolviendo 8-10 minutos hasta que no quede rosado.","Picar lechuga, pepino y tomate en trozos.","Servir la carne sobre la ensalada. Exprimir limón sobre todo."],tip:"La carne molida sin aceite adicional = perfil de grasa natural del animal. Agregar aceite duplica las calorías de grasa sin necesidad. La ensalada como base en lugar de arroz = cero carbos nocturnos = lipólisis completa durante el sueño."},
 {n:"Mollejas al Ajo con Espinaca y Aguacate",t:"25 min",cq:15,
  is:[{q:"200g",i:"Mollejas de pollo",p:5,r:"Q6-8/lb · proteína más barata del plan"},{q:"100g",i:"Espinaca fresca",p:3.50,r:"Q7/bolsa 200g"},{q:"½ ud",i:"Aguacate",p:4,r:"Q8/ud"},{q:"3 dientes",i:"Ajo",p:0.50,r:"Q3/cabeza"},{q:"½ cdita",i:"Cúrcuma en polvo",p:0.30,r:"Q15/frasco"},{q:"1 ud",i:"Limón",p:0.75,r:"Q0.75/ud"},{q:"Spray",i:"Aceite de oliva",p:0.50,r:"—"}],
  ps:["LIMPIEZA (clave): cortar las mollejas a la mitad y retirar la membrana amarilla interior con los dedos o cuchillo pequeño. Enjuagar bien bajo agua fría.","Sazonar con ajo machacado + cúrcuma + sal + pimienta negra + jugo de limón. Dejar reposar 10 minutos.","Calentar sartén con spray a fuego medio-alto. Colocar las mollejas en una sola capa SIN amontonar.","Cocinar 8-10 minutos tapadas a fuego medio — el vapor interno las ablanda. Voltear y cocinar 8 minutos más.","En la misma sartén, saltear el ajo restante 30 segundos. Agregar espinaca y saltear 2 minutos.","Servir espinaca → mollejas encima → aguacate en láminas al lado. Exprimir limón generoso."],
  tip:"La membrana amarilla DEBE quitarse — da sabor amargo y textura desagradable. La cocción tapada es el secreto de la molleja tierna: el vapor hace el trabajo que no puede hacer el calor seco solo. Q15 por plato con 34g de proteína — la mejor relación calidad/precio del plan."},
 {n:"Mollejas en Salsa de Soya y Ajo con Brócoli",t:"30 min",cq:13,
  is:[{q:"200g",i:"Mollejas de pollo",p:5,r:"Q6-8/lb · la proteína más económica"},{q:"150g",i:"Brócoli en floretes",p:3,r:"Q10/ud 500g"},{q:"1 ud",i:"Tomate mediano",p:2,r:"Q5/lb"},{q:"3 dientes",i:"Ajo laminado",p:0.50,r:"Q3/cabeza"},{q:"10ml",i:"Salsa soya bajo sodio",p:0.80,r:"Q15/botella"},{q:"1 ud",i:"Limón",p:0.75,r:"Q0.75/ud"},{q:"Spray",i:"Aceite",p:0.50,r:"—"}],
  ps:["LIMPIEZA: abrir las mollejas a la mitad, retirar la membrana amarilla interior, enjuagar bien bajo agua fría.","Marinar con soya + ajo + limón + sal y pimienta 10 minutos mínimo (15 si hay tiempo).","Colocar en sartén tapada con spray a fuego medio. Cocinar 10 minutos tapadas.","Voltear, agregar las láminas de ajo y el tomate en cubos. Tapar y cocinar 10 minutos más.","Cocer el brócoli al vapor aparte, 5-6 minutos (verde brillante = listo).","Servir brócoli + mollejas con toda la salsa del sartén encima. Limón al final."],
  tip:"La salsa soya en la molleja hace dos cosas: ablanda la proteína (el sodio + ácido del limón son suavizantes naturales) y crea sabor umami que compensa perfectamente la falta de carbohidratos en la cena ZC. Q13 por plato con 34g proteína — compara con Q22 de la tilapia."}
],
};


const STACK=[
 {t:"Pre-gym (Lun/Mar/Jue/Vie)",s:"The Curse! + L-Citrulline",n:"6-8g · 8g en días de piernas · 15-20 min antes"},
 {t:"Pre-LISS (Mié/Sáb)",s:"L-Carnitina 3g + Café negro",n:"Ayunas · máxima oxidación de grasa visceral"},
 {t:"Pre-LISS (opcional)",s:"Yohimbina 5mg",n:"Bloquea alfa-2 en grasa troncal · empezar con 2.5mg"},
 {t:"Post-entreno",s:"Black Bear + Nestum + Creatina 5g",n:"Nestum 30g días Upper · 40g días Lower"},
 {t:"Desayuno",s:"EGCG 400mg",n:"Prolonga señal lipolítica · específico para grasa visceral"},
 {t:"Almuerzo",s:"Glucosamina Sulfato 1,500mg + Vinagre manzana 15ml",n:"Articulaciones + sensibilidad insulínica"},
 {t:"Cena",s:"Omega-3 4g EPA+DHA · D3/K2",n:"DHA reduce inflamación visceral adiposa · aumentado de 3g a 4g"},
 {t:"21:30",s:"Caseína nocturna: 200 g de queso cottage",n:"28 g de proteína · protege el músculo durante las 8 horas de sueño"},
 {t:"30 min antes de dormir",s:"ZMA + Ashwagandha",n:"Después de la caseína · estómago vacío para el ZMA · recuperación nocturna"},
];

const WEEKLY=[
 {d:"LUN",split:"UPPER A",carb:"ESTÁNDAR",k:2200,tipo:"gym",color:C.red,h:"04:30"},
 {d:"MAR",split:"LOWER A",carb:"ALTO",k:2200,tipo:"gym",color:C.blue,h:"04:30"},
 {d:"MIÉ",split:"LISS 35 min",carb:"BAJO",k:1900,tipo:"liss",color:C.teal,h:"06:00"},
 {d:"JUE",split:"UPPER B",carb:"ESTÁNDAR",k:2200,tipo:"gym",color:C.gold,h:"04:30"},
 {d:"VIE",split:"LOWER B",carb:"ALTO",k:2200,tipo:"gym",color:C.green,h:"04:30"},
 {d:"SÁB",split:"LISS 35 min",carb:"BAJO",k:1900,tipo:"liss",color:C.teal,h:"07:00"},
 {d:"DOM",split:"Descanso",carb:"BAJO",k:1800,tipo:"rest",color:C.muted,h:"—"},
];

/* ══════════════ COMPONENTS ══════════════ */

/* Vista grande de la animación */
function Modal({name,tempo,cues=[],color,onClose}){
 useEffect(()=>{document.body.style.overflow="hidden";const k=e=>{if(e.key==="Escape")onClose();};window.addEventListener("keydown",k);return()=>{document.body.style.overflow="";window.removeEventListener("keydown",k);};},[]);
 const stopAll=e=>{e.stopPropagation();};
 return(
  <div onClick={onClose} onTouchStart={stopAll} onTouchMove={stopAll} onTouchEnd={stopAll} role="dialog" aria-modal="true" aria-label={name}
   style={{position:"fixed",inset:0,zIndex:300,background:"rgba(10,14,12,0.96)",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"calc(env(safe-area-inset-top) + 8px) 12px 12px",overflowY:"auto",animation:"fadeIn .2s ease"}}>
   <div onClick={e=>e.stopPropagation()} style={{width:"min(100%,640px)"}}>
    <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",gap:12,marginBottom:10}}>
     <h2 style={{fontFamily:"var(--display)",fontSize:28,fontWeight:800,color:C.text,lineHeight:1.05}}>{name}</h2>
     <button onClick={onClose} aria-label="Cerrar" style={{width:48,height:48,borderRadius:24,background:C.card,color:C.text,fontSize:20,flexShrink:0}}>✕</button>
    </div>
    <div style={{aspectRatio:"3 / 2",borderRadius:18,overflow:"hidden",border:`1px solid ${C.border}`,maxHeight:"46vh",width:"100%"}}><Anim name={name} color={color} tempo={tempo} big/></div>
    <div style={{fontSize:14,color:C.gold,fontWeight:700,margin:"12px 0 6px"}}>{tempoText(tempo)}</div>
    <ul className="excues">{cues.map((c,i)=><li key={i}>{c}</li>)}</ul>
    <a href={ytUrl(name)} target="_blank" rel="noopener noreferrer" style={{display:"inline-flex",alignItems:"center",minHeight:48,color:C.teal,fontSize:15,fontWeight:700}}>Ver técnica con una persona real en video ↗</a>
    <div style={{fontSize:13,color:C.muted,margin:"6px 0 4px"}}>Esquema de movimiento: sirve para ver el recorrido y el tempo, no sustituye la técnica en vivo.</div>
   </div>
  </div>
 );
}

/* Layout: teléfono = barra inferior; tablet o apaisado = riel lateral */
function useLayout(){
 const get=()=>{const w=window.innerWidth,h=window.innerHeight;return{rail:w>=720||(w>h&&h<520),wide:w>=1100,short:h<520};};
 const [L,setL]=useState(get);
 useEffect(()=>{
  const f=()=>setL(p=>{const n=get();return n.rail===p.rail&&n.wide===p.wide&&n.short===p.short?p:n;});
  window.addEventListener("resize",f);window.addEventListener("orientationchange",f);
  return()=>{window.removeEventListener("resize",f);window.removeEventListener("orientationchange",f);};
 },[]);
 return L;
}
const GRID={display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(min(100%,340px),1fr))",gap:"0 12px",alignItems:"start"};

/* Floating timer — always on top of screen */
function FloatTimer({info,onSkip,left=12,bottom=76}){
 if(!info||!["work","rest"].includes(info.phase))return null;
 const {phase,timeLeft,total,exName,setNum}=info;
 const pct=total>0?Math.min(100,((total-timeLeft)/total)*100):0;
 const isWork=phase==="work";
 const col=isWork?C.green:timeLeft<=10?C.red:C.teal;
 return(
  <div style={{position:"fixed",left,right:12,bottom,maxWidth:560,marginInline:"auto",zIndex:100,background:"rgba(20,27,24,0.97)",border:`1.5px solid ${col}`,borderRadius:14,padding:"12px 16px",boxShadow:`0 0 20px ${col}44`,touchAction:"none"}}
   onTouchStart={e=>e.stopPropagation()} onTouchMove={e=>e.stopPropagation()} onTouchEnd={e=>e.stopPropagation()}>
   <div style={{display:"flex",alignItems:"center",gap:12}}>
    <div style={{textAlign:"center",minWidth:56}}>
     <div style={{fontFamily:"var(--display)",fontSize:40,color:col,fontWeight:800,lineHeight:1}}>{fmt(timeLeft)}</div>
     <div style={{fontSize:13,color:C.muted,marginTop:2}}>{isWork?"Trabajo":"Descanso"}</div>
    </div>
    <div style={{flex:1,minWidth:0}}>
     <div style={{fontSize:12,color:C.text,marginBottom:4,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{exName} · Set {setNum}</div>
     <div style={{height:4,background:C.dim,borderRadius:2,overflow:"hidden"}}>
      <div style={{width:`${pct}%`,height:"100%",background:col,borderRadius:2,transition:"width 1s linear"}}/>
     </div>
    </div>
    {!isWork&&<button onClick={onSkip} style={{background:C.dim,border:`1px solid ${col}`,color:col,borderRadius:8,padding:"11px 14px",fontSize:13,fontWeight:700,flexShrink:0}}>Saltar</button>}
   </div>
  </div>
 );
}

/* Timer widget inline */
function TimerWidget({label,timeLeft,total,color,action}){
 const pct=total>0?Math.min(100,((total-timeLeft)/total)*100):0;
 const col=timeLeft<=10?C.red:color;
 return(
  <div style={{background:`${col}12`,border:`1px solid ${col}44`,borderRadius:10,padding:14,marginTop:8,textAlign:"center"}}>
   <div style={{fontSize:14,color:col,fontWeight:700,marginBottom:2}}>{label}</div>
   <div style={{fontSize:64,color:col,fontFamily:"var(--display)",fontWeight:800,lineHeight:1}}>{fmt(timeLeft)}</div>
   <div style={{height:5,background:C.dim,borderRadius:3,margin:"8px 0 4px",overflow:"hidden"}}>
    <div style={{width:`${pct}%`,height:"100%",background:col,borderRadius:3,transition:"width 1s linear"}}/>
   </div>
   <div style={{fontSize:12,color:C.muted,marginBottom:action?10:0}}>{Math.round(pct)}%</div>
   {action&&<button onClick={action.fn} style={{background:C.dim,border:`1px solid ${col}`,color:col,borderRadius:7,padding:"12px 20px",fontSize:14,fontWeight:700}}>{action.label}</button>}
  </div>
 );
}

/* Set row */
function SetRow({s,si,total,done,onDone,onUndo,prev,exName,onTU,pc}){
 const [ph,setPh]=useState("idle");
 const [tL,setTL]=useState(0);
 const [tT,setTT]=useState(0);
 const [kg,setKg]=useState("");
 const [rp,setRp]=useState("");
 const kgR=useRef("");const rpR=useRef("");
 kgR.current=kg;rpR.current=rp;
 const iv=useRef(null);
 const work=calcWork(s.reps,s.tempo);
 const rest=s.rest||60;
 const clr=()=>{if(iv.current){clearInterval(iv.current);iv.current=null;}};
 const cd=(sec,onEnd)=>{
  setTL(sec);setTT(sec);
  iv.current=setInterval(()=>setTL(t=>{
   const nv=t<=1?(clr(),onEnd(),0):t-1;
   onTU&&onTU({phase:ph==="work"?"work":"rest",timeLeft:nv,total:sec,exName,setNum:si+1});
   return nv;
  }),1000);
 };
 const go=()=>{
  setPh("work");vib([80]);
  onTU&&onTU({phase:"work",timeLeft:work,total:work,exName,setNum:si+1});
  cd(work,()=>{
   beep(600,0.15);vib([200,80,200]);setPh("rest");
   onTU&&onTU({phase:"rest",timeLeft:rest,total:rest,exName,setNum:si+1});
   cd(rest,()=>{beep(880,0.2);vib([400]);fin();});
  });
 };
 const skip=()=>{clr();beep(880,0.12);vib([150]);fin();};
 const fin=()=>{setPh("done");onTU&&onTU({phase:"done"});onDone&&onDone(kgR.current,rpR.current);};
 useEffect(()=>()=>clr(),[]);

 if(done){
  return(
   <div className="pop" style={{display:"flex",alignItems:"center",gap:12,padding:"6px 0",marginBottom:2}}>
    <div style={plateCss(pc,true)}>{si+1}</div>
    <div style={{flex:1,minWidth:0}}>
     <div style={{fontFamily:"var(--display)",fontSize:26,fontWeight:800,color:C.text,lineHeight:1}}>{fmtLb(done.kg)}<span style={{fontSize:14,color:C.muted,fontWeight:600}}> lb × </span>{done.reps??"–"}</div>
     <div style={{fontSize:13,color:C.muted,marginTop:2}}>{s.reps}, {s.load}</div>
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
     <div style={{fontSize:13,color:C.muted,marginTop:1,lineHeight:1.4}}>{s.load}{s.note?", "+s.note:""}</div>
    </div>
   </div>
   <div style={{display:"flex",alignItems:"center",gap:8,marginTop:8,paddingLeft:52}}>
    <input aria-label={`Libras serie ${si+1}`} type="number" inputMode="decimal" min="0" max="2200" placeholder={prev&&prev.kg!=null?fmtLb(prev.kg):"lb"} value={kg} onChange={e=>setKg(e.target.value)} style={{...inp,width:76}}/>
    <span style={{color:C.muted,fontSize:18}}>×</span>
    <input aria-label={`Repeticiones serie ${si+1}`} type="number" inputMode="numeric" min="0" max="1000" placeholder={prev&&prev.reps!=null?String(prev.reps):"rep"} value={rp} onChange={e=>setRp(e.target.value)} style={{...inp,width:64}}/>
    <div style={{flex:1}}/>
    {ph==="idle"&&<button onClick={go} aria-label={`Iniciar serie ${si+1}`} style={{background:pc,color:C.bg,borderRadius:14,width:56,height:48,fontSize:20,fontWeight:800,flexShrink:0}}>▶</button>}
   </div>
   {prev&&<div style={{fontSize:13,color:C.teal,marginTop:6,paddingLeft:52}}>Semana {prev.wk.slice(6)}: {fmtLb(prev.kg)} lb × {prev.reps??"–"}</div>}
   {ph==="work"&&<TimerWidget label="En trabajo"  timeLeft={tL} total={tT} color={C.green} action={{fn:()=>{clr();beep(660,.1);setPh("rest");onTU&&onTU({phase:"rest",timeLeft:rest,total:rest,exName,setNum:si+1});cd(rest,()=>{beep(880,.2);vib([400]);fin();});},label:"Listo, descansar"}}/>}
   {ph==="rest"&&<TimerWidget label="Descanso" timeLeft={tL} total={tT} color={tL>rest*0.3?C.teal:C.red} action={{fn:skip,label:"Saltar descanso"}}/>}
  </div>
 );
}

/* Exercise card — animación pequeña, tracking a su lado en pantallas anchas */
function ExCard({ex,xk,di,onSetDone,onSetUndo,onTU,onPreview}){
 const [open,setOpen]=useState(false);
 const [done,setDone]=useState(()=>{const o={};const w=weekKey();ex.sets.forEach((_,si)=>{const r=getSet(w,di,xk,si);if(r)o[si]={kg:r.kg,reps:r.reps};});return o;});
 const [prevs,setPrevs]=useState([]);
 useEffect(()=>{if(open){const w=weekKey();setPrevs(ex.sets.map((_,si)=>prevSet(w,di,xk,si)));}},[open,di,xk]);
 const total=ex.sets.length;
 const dc=Object.keys(done).length;
 const allDone=dc===total;
 const pct=total>0?(dc/total)*100:0;

 const mark=useCallback((si,lb,reps)=>{
  if(!(si in done)){
   const k=lb===""||lb==null?null:fromLb(Number(lb));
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
 },[xk,di,onSetUndo]);

 const cleanName=ex.name.replace(" ★","").trim();
 const pc=PLATE[di]||C.gold;
 const tempo=ex.sets[0]&&ex.sets[0].tempo;
 const cues=ex.note.split(" · ").map(x=>x.trim()).filter(Boolean);
 const preview=()=>onPreview({name:cleanName,tempo,cues,color:pc});

 return(
  <div style={{borderRadius:18,marginBottom:10,background:C.card,overflow:"hidden",position:"relative"}}>
   <div style={{position:"absolute",left:0,top:0,bottom:0,width:6,background:allDone||dc>0?pc:`${pc}55`}}/>
   <div role="button" tabIndex={0} aria-expanded={open} onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();setOpen(o=>!o);}}} style={{display:"flex",alignItems:"center",gap:12,padding:"12px 14px 12px 20px",cursor:"pointer",minHeight:84}} onClick={()=>setOpen(o=>!o)}>
    <div style={{width:84,height:56,borderRadius:12,overflow:"hidden",flexShrink:0}}>
     <Anim name={cleanName} color={pc} tempo={tempo}/>
    </div>
    <div style={{flex:1,minWidth:0}}>
     <div style={{fontSize:16,color:C.text,fontWeight:700,lineHeight:1.25}}>{cleanName}</div>
     <div style={{fontSize:13,color:C.muted,marginTop:3}}>{ex.muscle}, {total} series{ex.anchor&&<span style={{marginLeft:8,fontSize:13,color:C.bg,background:C.gold,borderRadius:6,padding:"2px 7px",fontWeight:800}}>Ancla</span>}</div>
    </div>
    <div style={{width:48,height:48,borderRadius:"50%",flexShrink:0,display:"grid",placeItems:"center",background:allDone?pc:`conic-gradient(${pc} ${pct*3.6}deg, ${C.border} 0)`}}>
     <div style={{width:38,height:38,borderRadius:"50%",background:allDone?pc:C.card,color:allDone?C.bg:C.text,display:"grid",placeItems:"center",fontFamily:"var(--display)",fontSize:allDone?22:17,fontWeight:800}}>{allDone?"✓":`${dc}/${total}`}</div>
    </div>
   </div>

   {open&&(
    <div style={{padding:"4px 14px 14px 20px"}}>
     <div className="exbody">
      <div className="exinfo">
       <button className="exanim" onClick={preview} aria-label={`Ver ${cleanName} en grande`}><Anim name={cleanName} color={pc} tempo={tempo}/></button>
       <div className="extempo">
        <div style={{fontSize:13,color:C.gold,fontWeight:700}}>Tempo</div>
        <div style={{fontSize:14,color:C.text,lineHeight:1.45,marginTop:2}}>{tempoText(tempo)}</div>
        <div style={{fontSize:13,color:C.muted,marginTop:6}}>Toca la animación para verla grande.</div>
        <a href={ytUrl(cleanName)} target="_blank" rel="noopener noreferrer" style={{display:"inline-flex",alignItems:"center",minHeight:44,marginTop:4,color:C.teal,fontSize:14,fontWeight:700}}>Ver técnica en video ↗</a>
       </div>
       <ul className="excues">{cues.map((c,i)=><li key={i}>{c}</li>)}</ul>
       {ex.v&&ex.v.length>0&&(
        <div className="exvars">
         <div style={{fontSize:13,color:C.teal,fontWeight:700,marginBottom:8}}>Variantes: mismo músculo, otro equipo</div>
         {ex.v.map((vr,vi)=>(
          <div key={vi} role="button" tabIndex={0} onKeyDown={e=>{if(e.key==="Enter")onPreview({name:vr.n,tempo,cues:[vr.t],color:pc});}} style={{display:"flex",alignItems:"center",gap:12,padding:"10px 12px",background:C.dim,borderRadius:16,marginBottom:6,cursor:"pointer"}}
           onClick={()=>onPreview({name:vr.n,tempo,cues:[vr.t],color:pc})}>
           <div style={{width:84,height:56,borderRadius:12,overflow:"hidden",flexShrink:0}}><Anim name={vr.n} color={pc} tempo={tempo}/></div>
           <div style={{flex:1,minWidth:0}}>
            <div style={{fontSize:15,color:C.text,fontWeight:700}}>{vr.n}</div>
            <div style={{fontSize:13,color:C.muted,marginTop:2,lineHeight:1.45}}>{vr.t}</div>
           </div>
          </div>
         ))}
        </div>
       )}
      </div>
      <div className="exsets">
       <div style={{fontSize:13,color:C.muted,margin:"4px 0 8px"}}>Anota libras (lb) y repeticiones. ▶ inicia el cronómetro.</div>
       {ex.sets.map((set,si)=>(
        <SetRow key={`${xk}-${si}-${si in done?1:0}`} s={set} si={si} total={total} done={si in done?done[si]:false} prev={prevs[si]||null}
         onDone={(lb,rp)=>mark(si,lb,rp)} onUndo={()=>undo(si)} exName={cleanName} onTU={onTU} pc={pc}/>
       ))}
      </div>
     </div>
    </div>
   )}
  </div>
 );
}

/* ═══════════ MEAL CARD CON 5 OPCIONES ═══════════ */
function MealCard({m,dayId}){
 const [open,setOpen]=useState(false);
 const [sel,setSel]=useState(0);
 const cat=getMealCat(m.n);
 const opts=cat?MEAL_OPTS[cat]:null;
 const recipe=opts?opts[sel]:null;
 const bc=m.zc?C.red:m.n.includes("Pre")?C.gold:m.n.includes("Shake")||m.n.includes("MAX ★")?C.green:C.blue;
 const nm=m.n.replace(/\s*★/g,"").replace(/^🌙\s*/,"").trim();
 const tgl=()=>opts&&setOpen(o=>!o);
 const h3={fontSize:15,fontWeight:800,color:C.text,marginBottom:8};
 return(
  <div style={{background:C.card,borderRadius:18,marginBottom:10,overflow:"hidden",position:"relative",gridColumn:open?"1 / -1":"auto"}}>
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
     <div style={{fontSize:13,color:C.muted}}>kcal</div>
    </div>
   </div>

   {open&&opts&&recipe&&(
    <div style={{padding:"4px 16px 16px 22px"}}>
     <div style={h3}>Elige una opción</div>
     <div style={{display:"flex",gap:8,overflowX:"auto",paddingBottom:10,marginBottom:10,touchAction:"pan-x"}} onTouchStart={e=>e.stopPropagation()} onTouchMove={e=>e.stopPropagation()} onTouchEnd={e=>e.stopPropagation()}>
      {opts.map((op,oi)=>(
       <button key={oi} onClick={()=>setSel(oi)} aria-pressed={sel===oi} aria-label={`Opción ${oi+1}: ${op.n}`} style={{flex:"0 0 auto",width:84,background:sel===oi?`${bc}22`:"transparent",borderRadius:16,padding:"8px 4px",display:"flex",flexDirection:"column",alignItems:"center",gap:4}}>
        <div style={plateCss(bc,sel===oi,38)}>{oi+1}</div>
        <div style={{fontSize:13,color:sel===oi?C.text:C.muted,lineHeight:1.25,textAlign:"center"}}>{op.n.split(" ").filter(w=>w!=="+"&&w!=="y").slice(0,2).join(" ")}</div>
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
         <div style={{fontSize:12,color:C.muted}}>{ing.r}</div>
        </div>
       </div>
      ))}
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline",marginTop:10,paddingTop:10,borderTop:`1px solid ${C.border}`}}>
       <span style={{fontSize:13,color:C.muted}}>Costo de la receta</span>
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
       <div style={{fontSize:14,color:C.text,lineHeight:1.65,fontStyle:"normal"}}>{recipe.tip}</div>
      </div>
     )}
    </div>
   )}
  </div>
 );
}


/* ═══════════ APP ═══════════ */
/* Datos: respaldo, importación y estado del almacenamiento */
function DataTab(){
 const [msg,setMsg]=useState(null);
 const [st,setSt]=useState(stats());
 const [persist,setPersist]=useState(null);
 const [armed,setArmed]=useState(false);
 const fileRef=useRef(null);
 const [mode,setMode]=useState("cur");
 const allRows=useMemo(()=>buildRows(DAYS),[st.sets]);
 const rows=useMemo(()=>pickRows(allRows,mode),[allRows,mode]);
 const exportProg=async kind=>{
  if(!rows.length)return;
  try{
   const ex=await import("./exporters.js");
   const f=kind==="csv"?fileOf(toCsv(rows),"csv","text/csv"):kind==="md"?fileOf(toMarkdown(allRows,rows),"md","text/markdown"):kind==="txt"?fileOf(toCompact(allRows,rows),"txt","text/plain"):await toPdf(allRows,rows);
   const r=await ex.saveFile(f);if(r!=="cancelado")setMsg({ok:true,t:`${f.name} ${r}`});
  }catch(e){setMsg({ok:false,t:"No se pudo generar el archivo: "+(e&&e.message||"error")});}
 };
 const copyProg=async()=>{
  if(!rows.length)return;
  try{await navigator.clipboard.writeText(toCompact(allRows,rows));setMsg({ok:true,t:"Resumen reducido copiado. Pégalo en tu modelo."});}
  catch{setMsg({ok:false,t:"El navegador no permitió copiar. Usa la descarga .txt."});}
 };
 useEffect(()=>{try{navigator.storage?.persisted?.().then(setPersist);}catch{}},[]);
 const btn=(bg)=>({background:bg,color:"#fff",borderRadius:14,padding:"15px 14px",fontSize:16,fontWeight:800,width:"100%",marginBottom:8,minHeight:52});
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
   <div style={{background:C.card,borderRadius:18,padding:"14px",marginBottom:12}}>
    <div style={{fontSize:16,color:C.text,fontWeight:800,marginBottom:8}}>Tus datos viven solo en este dispositivo</div>
    <div style={{fontSize:13,color:C.text,lineHeight:1.7}}>{st.sets} sets guardados · {st.weeks} semana(s)<br/>Semana actual: {weekKey()}</div>
    <div style={{fontSize:12,color:C.muted,marginTop:6,lineHeight:1.5}}>Safari y la app instalada guardan datos por separado, y el sistema puede borrarlos si no usas la app. Exporta un respaldo cada semana.</div>
    {!storageOk()&&<div style={{fontSize:12,color:C.red,marginTop:6}}>⚠ El almacenamiento está bloqueado: los datos solo duran mientras la app esté abierta.</div>}
   </div>
   <div style={{background:C.card,borderRadius:18,padding:"14px",marginBottom:12}}>
    <div style={{fontSize:16,color:C.text,fontWeight:800,marginBottom:4}}>Progreso semanal</div>
    <div style={{fontSize:13,color:C.muted,lineHeight:1.5,marginBottom:10}}>Series, libras y repeticiones por ejercicio, con el volumen y el cambio frente a la semana anterior.</div>
    <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:10}}>
     {[["cur","Esta semana"],["last4","Últimas 4"],["all","Todo"]].map(([k,l])=><button key={k} onClick={()=>setMode(k)} aria-pressed={mode===k} style={{flex:"1 1 96px",minHeight:44,borderRadius:22,fontSize:14,fontWeight:700,background:mode===k?C.gold:"transparent",color:mode===k?C.bg:C.text,border:`2px solid ${mode===k?C.gold:C.border}`}}>{l}</button>)}
    </div>
    <div style={{fontSize:13,color:rows.length?C.text:C.orange,marginBottom:10}}>{rows.length?`${rows.length} series en este rango`:"No hay series en este rango. Registra una en Entreno para poder exportar."}</div>
    <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))",gap:8,opacity:rows.length?1:.45}}>
     <button disabled={!rows.length} onClick={()=>exportProg("csv")} style={{...btn(C.green),marginBottom:0}}>CSV</button>
     <button disabled={!rows.length} onClick={()=>exportProg("pdf")} style={{...btn(C.red),marginBottom:0}}>PDF</button>
     <button disabled={!rows.length} onClick={()=>exportProg("md")} style={{...btn(C.blue),marginBottom:0}}>Markdown</button>
     <button disabled={!rows.length} onClick={()=>exportProg("txt")} style={{...btn(C.purple),marginBottom:0}}>Reducido (.txt)</button>
    </div>
    <button disabled={!rows.length} onClick={copyProg} style={{...btn(C.dim),marginTop:8,marginBottom:0,border:`1px solid ${C.border}`,opacity:rows.length?1:.45}}>Copiar reducido para un modelo</button>
    <div style={{fontSize:13,color:C.muted,marginTop:8,lineHeight:1.5}}>El formato reducido usa pocas líneas por ejercicio, sin tablas, para pegarlo en un modelo sin gastar contexto.</div>
   </div>
   <button onClick={doExport} style={btn(C.blue)}>Exportar respaldo (.json)</button>
   <button onClick={()=>fileRef.current&&fileRef.current.click()} style={btn(C.teal)}>Importar respaldo</button>
   <input ref={fileRef} type="file" accept="application/json,.json" onChange={doImport} style={{display:"none"}}/>
   <button onClick={doPersist} style={btn(persist?C.green:C.purple)}>{persist?"Almacenamiento protegido":"Proteger almacenamiento"}</button>
   <button onClick={doClear} style={btn(armed?C.red:C.dim)}>{armed?"Toca otra vez para borrar todo":"Borrar todos los datos"}</button>
   {msg&&<div style={{marginTop:8,fontSize:13,color:msg.ok?C.green:C.red,lineHeight:1.5}}>{msg.t}</div>}
  </div>
 );
}

/* Compras: selección de días, lista consolidada con precios verificables y descarga Excel/PDF */
function ShopTab(){
 const [sel,setSel]=useState(()=>{try{const v=JSON.parse(localStorage.getItem("gym:ui:shopDays")||"null");if(Array.isArray(v)&&v.every(n=>Number.isInteger(n)&&n>=0&&n<7))return v;}catch{}return [0,1,2,3,4,5,6];});
 const [meals,setMeals]=useState(true);
 const [supps,setSupps]=useState(false);
 const [open,setOpen]=useState(null);
 const [busy,setBusy]=useState(null);
 const [msg,setMsg]=useState(null);
 useEffect(()=>{try{localStorage.setItem("gym:ui:shopDays",JSON.stringify(sel));}catch{}},[sel]);
 const toggle=i=>setSel(p=>p.includes(i)?p.filter(x=>x!==i):[...p,i].sort());
 const R=useMemo(()=>consolidate(sel,supps),[sel,supps]);
 const detail=useMemo(()=>mealDetail(sel,supps),[sel,supps]);
 const go=async kind=>{
  if(!sel.length||busy)return;
  setBusy(kind);setMsg(null);
  try{
   const ex=await import("./exporters.js");
   const out=kind==="xlsx"?await ex.buildXlsx(sel,meals,supps):await ex.buildPdf(sel,meals,supps);
   const r=await ex.saveFile(out);
   if(r!=="cancelado")setMsg({ok:true,t:`${out.name} ${r}`});
  }catch(e){setMsg({ok:false,t:"No se pudo generar el archivo: "+(e&&e.message||"error")});}
  setBusy(null);
 };
 const chip=on=>({flex:1,minHeight:50,background:on?C.gold:"transparent",border:`3px solid ${on?C.gold:C.border}`,color:on?C.bg:C.text,borderRadius:25,fontFamily:"var(--display)",fontSize:19,fontWeight:800});
 const bdg=v=>({fontSize:12,fontWeight:700,borderRadius:4,padding:"2px 5px",color:v==="verificado"?C.green:v==="estimado"?C.orange:C.blue,border:`1px solid ${v==="verificado"?C.green:v==="estimado"?C.orange:C.blue}66`});
 return(
  <div className="fade" style={{padding:"14px"}}>
   <div style={{background:C.card,borderRadius:18,padding:"14px",marginBottom:12}}>
    <div style={{fontSize:16,color:C.text,fontWeight:800,marginBottom:10}}>Lista de compras: elige los días</div>
    <div style={{display:"flex",gap:5}}>
     {PLAN_DAYS.map((d,i)=><button key={d} onClick={()=>toggle(i)} aria-pressed={sel.includes(i)} style={chip(sel.includes(i))}>{d.slice(0,3)}</button>)}
    </div>
    <div style={{display:"flex",gap:14,marginTop:10}}>
     <button onClick={()=>setSel([0,1,2,3,4,5,6])} style={{background:"none",color:C.teal,fontSize:13,padding:"4px 0"}}>Todos</button>
     <button onClick={()=>setSel([0,1,2,3,4])} style={{background:"none",color:C.teal,fontSize:13,padding:"4px 0"}}>Lun–Vie</button>
     <button onClick={()=>setSel([])} style={{background:"none",color:C.muted,fontSize:13,padding:"4px 0"}}>Ninguno</button>
    </div>
   </div>

   {sel.length===0?<div style={{color:C.muted,fontSize:13,padding:"12px 4px"}}>Elige al menos un día.</div>:(<>
   <div style={{display:"flex",gap:8,marginBottom:12}}>
    <div style={{flex:1,background:C.card,borderRadius:18,padding:"12px"}}>
     <div style={{fontSize:13,color:C.muted}}>Compra (paquetes)</div>
     <div style={{fontSize:36,color:C.goldL,fontWeight:800,fontFamily:"var(--display)",lineHeight:1.1}}>{fmtQ(R.totalBuy)}</div>
    </div>
    <div style={{flex:1,background:C.card,borderRadius:18,padding:"12px"}}>
     <div style={{fontSize:13,color:C.muted}}>Lo que consumes</div>
     <div style={{fontSize:36,color:C.text,fontWeight:800,fontFamily:"var(--display)",lineHeight:1.1}}>{fmtQ(R.totalUse)}</div>
    </div>
   </div>

   <label style={{display:"flex",alignItems:"center",gap:10,fontSize:13,color:C.text,marginBottom:10,cursor:"pointer"}}>
    <input type="checkbox" checked={meals} onChange={e=>setMeals(e.target.checked)} style={{width:20,height:20,accentColor:C.gold,WebkitAppearance:"checkbox",appearance:"auto"}}/>
    Incluir detalle por comida en el archivo
   </label>
   <label style={{display:"flex",alignItems:"center",gap:10,fontSize:13,color:C.text,marginBottom:10,cursor:"pointer"}}>
    <input type="checkbox" checked={supps} onChange={e=>setSupps(e.target.checked)} style={{width:20,height:20,accentColor:C.gold,WebkitAppearance:"checkbox",appearance:"auto"}}/>
    Incluir suplementos (proteína, creatina)
   </label>
   <button disabled={!!busy} onClick={()=>go("xlsx")} style={{background:C.green,color:"#fff",borderRadius:14,padding:"15px",fontSize:16,fontWeight:800,width:"100%",marginBottom:8,minHeight:52,opacity:busy?.6:1}}>{busy==="xlsx"?"Generando…":"Descargar Excel (.xlsx)"}</button>
   <button disabled={!!busy} onClick={()=>go("pdf")} style={{background:C.red,color:"#fff",borderRadius:14,padding:"15px",fontSize:16,fontWeight:800,width:"100%",marginBottom:8,minHeight:52,opacity:busy?.6:1}}>{busy==="pdf"?"Generando…":"Descargar PDF"}</button>
   {msg&&<div style={{fontSize:13,color:msg.ok?C.green:C.red,marginBottom:8,lineHeight:1.5}}>{msg.ok?"✓ ":""}{msg.t}</div>}

   <div style={{fontSize:13,color:C.muted,lineHeight:1.6,background:`${C.orange}16`,borderRadius:16,padding:"10px 12px",margin:"6px 0 14px"}}>
    Precios vistos en walmart.com.gt y latorre.com.gt (consulta al {GENERATED} o antes, ver fecha de cada producto). Pueden cambiar y diferir en tienda. {R.unverified>0&&<b style={{color:C.orange}}>{R.unverified} producto(s) sin precio visto en línea.</b>}
   </div>

   {CAT_ORDER.map(cat=>{const ls=R.lines.filter(l=>l.cat===cat);if(!ls.length)return null;return(
    <div key={cat} style={{marginBottom:14}}>
     <div style={{fontFamily:"var(--display)",fontSize:24,color:C.goldL,fontWeight:800,marginBottom:6}}>{cat}</div>
     {ls.map(l=>(
      <div key={l.id} style={{background:C.card,borderRadius:16,padding:"10px 12px",marginBottom:5}}>
       <div style={{display:"flex",justifyContent:"space-between",gap:8}}>
        <div style={{fontSize:16,color:C.text,fontWeight:700}}>{l.nombre}</div>
        <div style={{fontSize:26,color:C.goldL,fontFamily:"var(--display)",fontWeight:800,flexShrink:0,lineHeight:1}}>{fmtQ(l.costBuy)}</div>
       </div>
       <div style={{fontSize:13,color:C.muted,marginTop:3,lineHeight:1.5}}>Necesitas {fmtQty(l.need,l.unit)} · comprar {l.packs} × {l.pres} ({fmtQ(l.price)})</div>
       <div style={{display:"flex",alignItems:"center",gap:8,marginTop:5,flexWrap:"wrap"}}>
        <span style={bdg(l.ver)}>{VER_LABEL[l.ver]}</span>
        <span style={{fontSize:13,color:C.muted}}>{l.tienda} · {l.fecha}</span>
        {l.url&&<a href={l.url} target="_blank" rel="noopener noreferrer" style={{fontSize:13,color:C.teal,fontWeight:700}}>ver en tienda ↗</a>}
       </div>
       {l.nota&&<div style={{fontSize:13,color:C.muted,marginTop:4,fontStyle:"normal"}}>{l.nota}</div>}
      </div>
     ))}
    </div>
   );})}

   <div style={{fontFamily:"var(--display)",fontSize:26,color:C.goldL,fontWeight:800,margin:"22px 0 8px"}}>Comidas de los días elegidos</div>
   {detail.map(d=>(
    <div key={d.name} style={{background:C.card,borderRadius:16,marginBottom:6,overflow:"hidden"}}>
     <div onClick={()=>setOpen(o=>o===d.name?null:d.name)} style={{display:"flex",justifyContent:"space-between",padding:"11px 12px",cursor:"pointer"}}>
      <div style={{fontSize:13,color:C.text,fontWeight:700}}>{d.name} <span style={{fontSize:12,color:C.muted,fontWeight:400}}>· {d.kcal} kcal · {d.prot} g prot</span></div>
      <div style={{fontSize:12,color:C.muted}}>{open===d.name?"▲":"▼"}</div>
     </div>
     {open===d.name&&<div style={{padding:"0 12px 10px"}}>
      {d.meals.map((m,mi)=>(
       <div key={mi} style={{borderTop:`1px solid ${C.border}`,padding:"8px 0"}}>
        <div style={{fontSize:13,color:C.goldL,fontWeight:600}}>{m.i} {m.t} · {m.n}</div>
        <div style={{fontSize:12,color:C.muted,margin:"2px 0 4px"}}>{m.kcal} kcal · {m.prot} g prot · carbs {m.carb} · {fmtQ(m.cost)}</div>
        {m.ings.map((g,gi)=><div key={gi} style={{display:"flex",justifyContent:"space-between",fontSize:12,color:C.text,lineHeight:1.6}}><span>{g.q} · {g.n}</span><span style={{color:C.muted,fontFamily:"var(--ui-num)"}}>{fmtQ(g.cost)}</span></div>)}
       </div>
      ))}
     </div>}
    </div>
   ))}
   </>)}
  </div>
 );
}

/* Plan alimenticio vigente (7 días, 230 g de proteína o más). Días de gym: Lun, Mar, Jue, Vie */
const PLAN_IDX=[0,1,3,4];
const carbG=m=>parseInt(String(m.carb).replace(/[^0-9]/g,""))||0;
const PLAN=mealDetail([0,1,2,3,4,5,6],true).map(d=>({...d,kcal:d.meals.reduce((a,m)=>a+m.kcal,0),prot:d.meals.reduce((a,m)=>a+m.prot,0),carbs:d.meals.reduce((a,m)=>a+carbG(m),0),cost:Math.round(d.meals.reduce((a,m)=>a+m.cost,0)*100)/100}));
const WEEK_KCAL=PLAN.reduce((a,d)=>a+d.kcal,0);

function PlanMeal({m}){
 const bc=m.n.includes("Caseína")?C.purple:m.n.includes("Shake")?C.green:m.n.includes("Pre")?C.gold:/Tilapia|Mollejas|Pollo a la Plancha \+ Brócoli|Huevos Revueltos/.test(m.n)&&m.t>="19"?C.red:C.blue;
 return(
  <div style={{background:C.card,borderRadius:18,marginBottom:10,overflow:"hidden",position:"relative",padding:"14px 16px 12px 22px"}}>
   <div style={{position:"absolute",left:0,top:0,bottom:0,width:6,background:bc}}/>
   <div style={{display:"flex",gap:12,alignItems:"flex-start"}}>
    <div style={{flex:1,minWidth:0}}>
     <div style={{fontFamily:"var(--display)",fontSize:24,fontWeight:800,color:bc,lineHeight:1}}>{m.t}</div>
     <div style={{fontSize:16,color:C.text,fontWeight:700,marginTop:4,lineHeight:1.25}}>{m.n.replace(/^Post-LISS · /,"Post-cardio · ")}</div>
    </div>
    <div style={{textAlign:"right",flexShrink:0}}>
     <div style={{fontFamily:"var(--display)",fontSize:30,fontWeight:800,color:C.goldL,lineHeight:1}}>{m.kcal}</div>
     <div style={{fontSize:13,color:C.muted}}>kcal</div>
    </div>
   </div>
   <div style={{fontSize:13,color:C.muted,marginTop:6}}>{m.prot} g proteína, {m.carb} carbos</div>
   <div style={{marginTop:8,display:"grid",gap:3}}>
    {m.ings.map((g,i)=><div key={i} style={{display:"flex",justifyContent:"space-between",gap:10,fontSize:14,color:C.text,lineHeight:1.45}}><span>{g.n}</span><span style={{color:C.muted,flexShrink:0}}>{g.q}</span></div>)}
   </div>
  </div>
 );
}

function App(){
 const [di,setDi]=useState(0);
 const [showAlert,setShowAlert]=useState(true);
 const [tab,setTab]=useState("train");
 const [gDone,setGDone]=useState(()=>weekDone(weekKey()));
 const [modal,setModal]=useState(null);
 const [fTimer,setFTimer]=useState(null);
 const day=DAYS[di];
 const L=useLayout();
 const [railOpen,setRailOpen]=useState(()=>{try{return localStorage.getItem("gym:ui:rail")!=="0";}catch{return true;}});
 const [drawer,setDrawer]=useState(false);
 useEffect(()=>{try{localStorage.setItem("gym:ui:rail",railOpen?"1":"0");}catch{}},[railOpen]);
 useEffect(()=>{if(!drawer)return;const k=e=>{if(e.key==="Escape")setDrawer(false);};window.addEventListener("keydown",k);return()=>window.removeEventListener("keydown",k);},[drawer]);
 useEffect(()=>{if(!L.rail)setDrawer(false);},[L.rail]);
 const railW=L.rail&&railOpen?(L.wide?232:92):0;
 const rowNav=L.rail&&(L.wide||drawer);
 const maxW=L.wide?1040:L.rail?920:undefined;

 useEffect(()=>{window.scrollTo(0,0);},[tab,di]);

 /* Swipe gesture — detecta dirección antes de actuar */
 const tx=useRef(null);
 const ty=useRef(null);
 const swDir=useRef(null); // 'h'=horizontal, 'v'=vertical, null=sin decidir

 const onTS=useCallback(e=>{
  tx.current=e.touches[0].clientX;
  ty.current=e.touches[0].clientY;
  swDir.current=null;
 },[]);

 // onTouchMove decide la dirección del gesto al primer movimiento significativo
 const onTM=useCallback(e=>{
  if(swDir.current!==null||!tx.current)return;
  const dx=Math.abs(e.touches[0].clientX-tx.current);
  const dy=Math.abs(e.touches[0].clientY-ty.current);
  if(dx>8||dy>8) swDir.current=dx>dy?'h':'v';
 },[]);

 const onTE=useCallback(e=>{
  // No swipe si: no hay inicio, es scroll vertical o hay modal abierto
  if(!tx.current||swDir.current==='v'||modal||(tab!=="train"&&tab!=="nutrition")){
   tx.current=null;ty.current=null;swDir.current=null;return;
  }
  const dx=tx.current-e.changedTouches[0].clientX;
  const dy=Math.abs((ty.current||0)-e.changedTouches[0].clientY);
  // Activar solo si intención horizontal clara: |dx|>80 Y |dx| > 2.5× |dy|
  if(Math.abs(dx)>80&&Math.abs(dx)>dy*2.5){
   if(dx>0&&di<DAYS.length-1){setDi(d=>d+1);setFTimer(null);}
   if(dx<0&&di>0){setDi(d=>d-1);setFTimer(null);}
  }
  tx.current=null;ty.current=null;swDir.current=null;
 },[di,modal,tab]);

 const dc=PLATE[di];
 const plates=useMemo(()=>{const out=[];day.blocks.forEach((b,bi)=>b.exercises.forEach((e,ei)=>{const n=[...gDone].filter(k=>k.startsWith(`${di}-${bi}-${ei}-`)).length;out.push(n===0?0:n>=e.sets.length?2:1);}));return out;},[gDone,di]);
 const totalSets=useMemo(()=>day.blocks.reduce((a,b)=>a+b.exercises.reduce((c,e)=>c+e.sets.length,0),0),[di]);
 const doneSets=[...gDone].filter(k=>k.startsWith(`${di}-`)).length;
 const pct=totalSets>0?Math.min(100,(doneSets/totalSets)*100):0;

 const onSetDone=useCallback(k=>{setGDone(p=>{const n=new Set(p);n.add(`${di}-${k}`);return n;});},[di]);
 const onSetUndo=useCallback(k=>{setGDone(p=>{const n=new Set(p);n.delete(`${di}-${k}`);return n;});},[di]);
 const onTU=useCallback(info=>setFTimer(info),[]);

 return(
  <div style={{minHeight:"100vh",background:C.bg,paddingBottom:0,paddingLeft:`calc(${railW}px + env(safe-area-inset-left))`,paddingRight:"env(safe-area-inset-right)"}} onTouchStart={onTS} onTouchMove={onTM} onTouchEnd={onTE}>

   {modal&&<Modal {...modal} onClose={()=>setModal(null)}/>}
   <FloatTimer info={fTimer} onSkip={()=>{setFTimer(null);}} left={L.rail?(railOpen?railW+12:76):12} bottom={L.rail?16:76}/>

   <div style={{maxWidth:maxW,margin:"0 auto"}}>

   {/* ── CABECERA ── */}
   <header style={{padding:"calc(env(safe-area-inset-top) + 18px) 16px 8px"}}>
    {tab==="train"&&<>
    <div style={{display:"flex",alignItems:"flex-end",justifyContent:"space-between",gap:12}}>
     <div style={{minWidth:0}}>
      <h1 style={{fontFamily:"var(--display)",fontSize:52,fontWeight:800,lineHeight:.92,color:C.text,letterSpacing:"-.5px"}}>{dn(day.name)}</h1>
      <div style={{fontSize:14,color:C.muted,marginTop:6,lineHeight:1.4}}>{day.dia}, {day.sub}</div>
     </div>
     <div style={{textAlign:"right",flexShrink:0}}>
      <div style={{fontFamily:"var(--display)",fontSize:44,fontWeight:800,color:dc,lineHeight:.92}}>{doneSets}<span style={{fontSize:24,color:C.muted}}>/{totalSets}</span></div>
      <div style={{fontSize:13,color:C.muted,marginTop:4}}>series hechas</div>
     </div>
    </div>
    <Barbell plates={plates} color={dc}/>
    </>}
    {(tab==="train"||tab==="nutrition")&&<div style={{display:"flex",gap:6,marginTop:12,touchAction:"pan-x"}} onTouchStart={e=>e.stopPropagation()} onTouchMove={e=>e.stopPropagation()} onTouchEnd={e=>e.stopPropagation()}>
     {DAYS.map((d,i)=>{
      const n=[...gDone].filter(k=>k.startsWith(`${i}-`)).length;
      const t=d.blocks.reduce((x,b)=>x+b.exercises.reduce((y,e)=>y+e.sets.length,0),0);
      const pr=t>0?Math.min(100,(n/t)*100):0,col=PLATE[i],on=di===i;
      return(
       <button key={i} onClick={()=>{setDi(i);}} aria-pressed={on} aria-label={`${dn(d.name)}, ${d.dia}`} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:6,padding:"8px 0 8px",background:on?`${col}22`:"transparent",borderRadius:18,minHeight:84}}>
        <div style={{width:50,height:50,borderRadius:"50%",background:`conic-gradient(${col} ${pr*3.6}deg, ${col}44 0)`,display:"grid",placeItems:"center"}}>
         <div style={{width:40,height:40,borderRadius:"50%",background:on?col:C.bg,color:on?C.bg:col,display:"grid",placeItems:"center",fontFamily:"var(--display)",fontSize:20,fontWeight:800}}>{d.dia.slice(0,3)}</div>
        </div>
        <div style={{fontSize:13,color:on?C.text:C.muted,fontWeight:on?700:500}}>{dn(d.name)}</div>
       </button>
      );
     })}
    </div>}
    {tab==="train"&&showAlert&&(
     <div role="note" style={{marginTop:12,background:`${C.green}16`,borderRadius:16,padding:"12px 48px 12px 16px",position:"relative"}}>
      <button onClick={()=>setShowAlert(false)} aria-label="Cerrar aviso" style={{position:"absolute",top:0,right:0,width:48,height:48,background:"none",color:C.muted,fontSize:18}}>✕</button>
      <div style={{fontSize:13,color:C.muted,lineHeight:1.6}}><b style={{color:C.text}}>Ajustado el 15 de octubre.</b> <span style={{color:C.gold,fontWeight:700}}>Cambios: </span>Cable Fly +set · Squat pausa 2s · Deadlift dead-stop · Row/RDL/Leg Curl excéntrica 3s · Hip Thrust squeeze · Rear Delt +set · Face Pull squeeze · Curl Banda Rehab Brazo Der (Upper B)</div>
     </div>
    )}
   </header>
   {tab==="train"&&<div style={{position:"sticky",top:0,zIndex:60,background:`${C.bg}f0`,backdropFilter:"blur(10px)",WebkitBackdropFilter:"blur(10px)",borderBottom:`1px solid ${C.border}`,padding:"calc(env(safe-area-inset-top)*0 + 8px) 16px",display:"flex",alignItems:"center",gap:10}}>
    <div style={{width:14,height:14,borderRadius:"50%",border:`4px solid ${dc}`,flexShrink:0}}/>
    <div style={{fontFamily:"var(--display)",fontSize:22,fontWeight:800,lineHeight:1}}>{dn(day.name)}</div>
    <div style={{flex:1,height:6,background:C.border,borderRadius:3,overflow:"hidden"}}><div style={{width:`${pct}%`,height:"100%",background:dc,borderRadius:3,transition:"width .4s"}}/></div>
    <div style={{fontFamily:"var(--display)",fontSize:18,fontWeight:700,color:C.muted,lineHeight:1}}>{doneSets}/{totalSets}</div>
   </div>}

   {(!L.rail||railOpen||drawer)&&<>
   {drawer&&<div onClick={()=>setDrawer(false)} style={{position:"fixed",inset:0,zIndex:110,background:"rgba(0,0,0,.55)"}}/>}
   <nav aria-label="Secciones" style={L.rail?{position:"fixed",top:0,bottom:0,left:0,width:drawer?232:railW,zIndex:drawer?120:90,background:C.panel,borderRight:`1px solid ${C.border}`,display:"flex",flexDirection:"column",justifyContent:"safe center",gap:L.short?2:6,padding:`calc(env(safe-area-inset-top) + 8px) 8px 8px calc(env(safe-area-inset-left) + 8px)`,overflowY:"auto",touchAction:"none"}:{position:"fixed",bottom:0,left:0,right:0,zIndex:90,background:`${C.panel}f8`,borderTop:`1px solid ${C.border}`,display:"flex",paddingBottom:"env(safe-area-inset-bottom)",paddingLeft:"env(safe-area-inset-left)",paddingRight:"env(safe-area-inset-right)",touchAction:"none"}}
    onTouchStart={e=>e.stopPropagation()} onTouchMove={e=>e.stopPropagation()} onTouchEnd={e=>e.stopPropagation()}>
    {L.rail&&<button onClick={()=>{if(drawer){setRailOpen(true);setDrawer(false);}else setRailOpen(false);}} aria-label={drawer?"Fijar la barra lateral":"Ocultar la barra lateral"} style={{minHeight:44,borderRadius:12,background:"none",border:`1px solid ${C.border}`,color:C.muted,fontSize:13,fontWeight:700,display:"flex",alignItems:"center",justifyContent:"center",gap:6,flex:"0 0 auto"}}>{rowNav?(drawer?"Fijar barra":"‹ Ocultar barra"):"‹"}</button>}
    {rowNav&&<div style={{fontFamily:"var(--display)",fontSize:28,fontWeight:800,color:C.text,padding:"8px 10px 6px",lineHeight:1}}>Gym Hosni</div>}
    {TABS.map(([id,label])=>{const on=tab===id;const row=rowNav;return(
     <button key={id} onClick={()=>{setTab(id);setDrawer(false);}} aria-current={on?"page":undefined} style={{flex:L.rail?"0 0 auto":1,minHeight:L.rail?(row?(L.short?44:52):(L.short?52:68)):64,background:row&&on?`${dc}22`:"none",borderRadius:row?16:12,display:"flex",flexDirection:row?"row":"column",alignItems:"center",justifyContent:row?"flex-start":"center",gap:row?12:3,padding:row?"0 12px":0,color:on?C.text:C.muted}}>
      <span style={{width:54,height:32,borderRadius:16,display:"grid",placeItems:"center",background:on?dc:"transparent",color:on?C.bg:"inherit",transition:"background .2s",flexShrink:0}}><Icon id={id}/></span>
      <span style={{fontSize:row?15:12,fontWeight:on?800:500}}>{label}</span>
     </button>
    );})}
   </nav></>}
   {L.rail&&!railOpen&&!drawer&&<button aria-label="Abrir menú de secciones" onClick={()=>setDrawer(true)} style={{position:"fixed",left:"calc(12px + env(safe-area-inset-left))",bottom:16,zIndex:95,width:52,height:52,borderRadius:26,background:C.panel,border:`1.5px solid ${C.border}`,color:C.text,display:"grid",placeItems:"center",boxShadow:"0 4px 16px rgba(0,0,0,.45)"}}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>}

   {/* ── CONTENT — touch-action:pan-y evita que el scroll vertical active el swipe ── */}
   <div id="content-scroll" style={{paddingBottom:L.rail?32:100,touchAction:"pan-y",overscrollBehavior:"contain"}}>

   {tab==="data"&&<DataTab/>}
   {tab==="shop"&&<ShopTab/>}

   {/* TRAINING */}
   {tab==="train"&&(
    <div key={`train-${di}`} className="fade" style={{padding:"16px 16px 8px"}}>
     <section style={{background:C.card,borderRadius:18,padding:"14px 16px",marginBottom:22}}>
      <h2 style={{fontSize:16,fontWeight:800,color:C.text,marginBottom:8}}>Antes de entrenar</h2>
      <div style={{fontSize:14,color:C.text,lineHeight:1.6}}><b style={{color:dc,fontFamily:"var(--display)",fontSize:18,marginRight:8}}>04:00</b>{day.preWorkout}</div>
      <div style={{fontSize:14,color:C.text,lineHeight:1.6}}><b style={{color:dc,fontFamily:"var(--display)",fontSize:18,marginRight:8}}>04:25</b>Llegada: straps, wrist wraps, foam roller</div>
      <div style={{fontSize:13,color:C.muted,marginTop:8}}>Toca la animación de un ejercicio para verla grande.</div>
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
      <div style={{fontSize:14,color:C.text,marginTop:6,lineHeight:1.65}}>Terminas en el core a las {day.endTime}. Las piernas ya trabajaron al máximo: el HIIT encima recorta la recuperación y empuja el catabolismo. El HIIT queda solo después de Upper (lunes y jueves).</div>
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

   {/* NUTRITION */}
   {tab==="nutrition"&&(()=>{const pd=PLAN[PLAN_IDX[di]];return(
    <div key={`nutrition-${di}`} className="fade" style={{padding:"16px"}}>
     <h2 style={{fontFamily:"var(--display)",fontSize:36,fontWeight:800,lineHeight:1,color:C.text}}>{day.dia}: carbos {day.carbType.toLowerCase()}</h2>
     <div style={{display:"flex",gap:8,margin:"14px 0 20px"}}>
      {[["Proteína",`${pd.prot} g`,C.teal],["Carbos",`${pd.carbs} g`,C.blue],["Energía",pd.kcal.toLocaleString("en-US"),C.goldL],["Consumo",`Q${Math.round(pd.cost)}`,C.green]].map(([l,v,c])=>(
       <div key={l} style={{flex:1,background:C.card,borderRadius:16,padding:"12px 4px",textAlign:"center"}}>
        <div style={{fontFamily:"var(--display)",fontSize:28,color:c,fontWeight:800,lineHeight:1}}>{v}</div>
        <div style={{fontSize:13,color:C.muted,marginTop:4}}>{l}</div>
       </div>
      ))}
     </div>
     <div style={GRID}>
      {pd.meals.map((m,i)=><PlanMeal key={`${di}-${i}`} m={m}/>)}
     </div>
     <section style={{background:`${C.purple}18`,borderRadius:18,padding:"16px",marginTop:14}}>
      <h2 style={{fontFamily:"var(--display)",fontSize:26,fontWeight:800,color:C.purple,lineHeight:1.05}}>Caseína nocturna, 21:30</h2>
      <div style={{fontSize:14,color:C.text,lineHeight:1.65,marginTop:6}}>200 g de queso cottage, 28 g de proteína. La caseína se digiere despacio y protege el músculo durante el sueño. Tómala 30 minutos antes del ZMA y la ashwagandha.</div>
     </section>
     <div style={{fontSize:12,color:C.muted,marginTop:12,lineHeight:1.5}}>Plan de 7 días. Los suplementos del shake (proteína, creatina) están incluidos en la lista de ingredientes.</div>
    </div>);})()}

   {/* WEEK */}
   {tab==="week"&&(
    <div className="fade" style={{padding:"16px"}}>
     <h2 style={{fontFamily:"var(--display)",fontSize:40,fontWeight:800,lineHeight:1,color:C.text}}>Semana tipo</h2>
     <div style={{fontSize:14,color:C.muted,margin:"6px 0 16px",lineHeight:1.55}}>4 días de gym, 2 de cardio suave y 1 de descanso. Unas {(Math.round(WEEK_KCAL/100)*100).toLocaleString("en-US")} kcal por semana, más de 230 g de proteína en los días de gym, y HIIT solo después de Upper.</div>
     <div style={GRID}>
     {WEEKLY.map((d,i)=>{
      const cc=d.carb==="ALTO"?C.green:d.carb==="BAJO"?C.orange:C.blue;
      return(
      <div key={i} style={{display:"flex",alignItems:"center",gap:14,background:C.card,borderRadius:18,padding:"12px 16px 12px 12px",marginBottom:8}}>
       <div style={{...plateCss(d.color,d.tipo==="gym",52),fontSize:22}}>{d.d.charAt(0)+d.d.slice(1).toLowerCase()}</div>
       <div style={{flex:1,minWidth:0}}>
        <div style={{fontSize:16,color:C.text,fontWeight:700}}>{(t=>t.charAt(0).toUpperCase()+t.slice(1))(d.split.toLowerCase().replace(/liss/,"cardio suave").replace(/\b([ab])$/,m=>m.toUpperCase()))}</div>
        <div style={{display:"flex",gap:6,marginTop:5,flexWrap:"wrap"}}>
         <span style={{fontSize:13,padding:"2px 9px",borderRadius:20,color:cc,background:`${cc}20`,fontWeight:700}}>Carbos {d.carb.toLowerCase()}</span>
         {d.tipo==="liss"&&<span style={{fontSize:13,padding:"2px 9px",borderRadius:20,color:C.teal,background:`${C.teal}20`,fontWeight:700}}>L-carnitina 3 g</span>}
        </div>
       </div>
       <div style={{textAlign:"right",flexShrink:0}}>
        <div style={{fontFamily:"var(--display)",fontSize:28,color:C.goldL,fontWeight:800,lineHeight:1}}>{PLAN[i].kcal.toLocaleString("en-US")}</div>
        <div style={{fontSize:13,color:C.muted}}>{PLAN[i].prot} g prot{d.h==="—"?"":`, ${d.h}`}</div>
       </div>
      </div>);
     })}
     </div>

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
       ["15 Oct","177.7 lb, 23.2% de grasa, abdomen 92 cm, músculo 129.6 lb"],
       ["15 Nov","~175.3 lb, ≤21.5%, abdomen ≤89 cm, músculo ≥132.1 lb"],
       ["15 Dic","~172 lb, ~20%, abdomen ~87 cm"],
       ["Ene 2027","~167.6 lb, ~18%, abdomen ~84 cm. Meta"],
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

   </div>
   </div>

  </div>
 );
}

export default App;
