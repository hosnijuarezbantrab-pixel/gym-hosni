import {useEffect,useRef,useState} from "react";

/* ───────── Motor de figura (esquema 2D por cinemática) ─────────
   Vista lateral ("s") o frontal ("f"). Cada ejercicio define dos poses:
   A = final de la fase concéntrica (arriba / contraído) y B = punto más largo.
   La fase excéntrica va de A a B, luego pausa, y la concéntrica de B a A. */
const R=d=>d*Math.PI/180;
const V=(a,l)=>[Math.cos(R(a))*l,Math.sin(R(a))*l];
const add=(p,q)=>[p[0]+q[0],p[1]+q[1]];
const sub=(p,q)=>[p[0]-q[0],p[1]-q[1]];
const LEN={t:40,u:22,f:22,th:34,sh:34,ft:12};
const FLOOR=141;

function ik(p,q,l1,l2,s){
 let dx=q[0]-p[0],dy=q[1]-p[1],d=Math.hypot(dx,dy)||.001;
 const m=l1+l2-.5;
 if(d>m){dx*=m/d;dy*=m/d;d=m;}
 if(d<4){dx=dx/d*4;dy=dy/d*4;d=4;}
 const a=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-a*a));
 return{mid:[p[0]+dx*a/d-s*dy*h/d,p[1]+dy*a/d+s*dx*h/d],end:[p[0]+dx,p[1]+dy]};
}
const DEF={t:-90,th:90,sh:90,fp:0,hx:0,hy:44};

function solveS(a,P){
 P={...DEF,...P};
 let hip,kn,an,sho,toe=null;
 if(a.anchor==="toe"){
  toe=a.pt;an=sub(toe,V(P.fp,LEN.ft));kn=sub(an,V(P.sh,LEN.sh));hip=sub(kn,V(P.th,LEN.th));sho=add(hip,V(P.t,LEN.t));
 }else{
  if(a.anchor==="sho"){sho=a.pt;hip=sub(sho,V(P.t,LEN.t));}
  else{hip=a.pt;sho=add(hip,V(P.t,LEN.t));}
  const AK=P.ax!==undefined?[P.ax,P.ay]:a.ank;
  if(AK){kn=ik(hip,AK,LEN.th,LEN.sh,a.ks||1).mid;an=ik(hip,AK,LEN.th,LEN.sh,a.ks||1).end;}
  else{kn=add(hip,V(P.th,LEN.th));an=add(kn,V(P.sh,LEN.sh));}
 }
 let el,hd;
 if(P.ex!==undefined){el=add(sho,[P.ex,P.ey]);hd=add(el,V(P.fa,LEN.f));}
 else{
  const tgt=a.habs?a.habs:a.hh?add(hip,a.hh):add(sho,[P.hx,P.hy]);
  const r=ik(sho,tgt,LEN.u,LEN.f,a.es||1);el=r.mid;hd=r.end;
 }
 const o={sho,hip,kn,an,toe,el,hd,head:add(sho,V(P.t,13)),fp:P.fp,P};
 if(a.ank2){o.kn2=ik(hip,a.ank2,LEN.th,LEN.sh,a.ks2||1).mid;o.an2=a.ank2;}
 if(a.sup){o.an2=[hip[0],hip[1]+68];o.kn2=[hip[0],hip[1]+34];}
 return o;
}
function solveF(a,P){
 P={hx:6,hy:44,...P};
 const hip=[120,a.hipY||86],sho=[120,hip[1]-40];
 const arm=sgn=>{const s=[120+sgn*17,sho[1]];const r=ik(s,[s[0]+sgn*P.hx,s[1]+P.hy],LEN.u,LEN.f,-sgn*(a.es||1));return{s,el:r.mid,hd:r.end};};
 return{hip,sho,head:[120,sho[1]-13],L:arm(-1),Rr:arm(1)};
}

/* ───────── Catálogo ───────── */
const S={ /* vista lateral */
 squat:{anchor:"toe",pt:[112,138],held:"bar",decor:[["l",100,8,100,141]],
  A:{t:-90,th:90,sh:90,ex:-7,ey:21,fa:-79},B:{t:-58,th:2,sh:112,ex:-10,ey:19,fa:-62}},
 goblet:{anchor:"toe",pt:[112,138],held:"db",es:1,
  A:{t:-90,th:90,sh:90,hx:12,hy:16},B:{t:-62,th:2,sh:112,hx:14,hy:14}},
 hack:{anchor:"toe",pt:[122,138],held:"none",decor:[["l",52,20,92,125],["l",95,60,150,60,"f"]],
  A:{t:-112,th:78,sh:100,ex:-10,ey:18,fa:-80},B:{t:-112,th:10,sh:118,ex:-10,ey:18,fa:-80}},
 split:{anchor:"toe",pt:[130,138],ank2:[80,138],ks2:-1,held:"db",decor:[],
  A:{t:-90,th:60,sh:105,hx:2,hy:44},B:{t:-90,th:20,sh:105,hx:2,hy:44}},
 legpress:{anchor:"hip",pt:[78,112],held:"none",ks:-1,plat:true,decor:[["l",44,128,104,100,"f"],["r",34,120,60,6,"f"]],
  A:{t:-142,ax:136,ay:66,hx:6,hy:6},B:{t:-142,ax:112,ay:94,hx:6,hy:6}},
 deadlift:{anchor:"toe",pt:[112,138],held:"bar",
  A:{t:-90,th:90,sh:90,hx:6,hy:44},B:{t:-36,th:12,sh:105,hx:0,hy:44}},
 rdl:{anchor:"toe",pt:[112,138],held:"bar",
  A:{t:-90,th:90,sh:90,hx:6,hy:44},B:{t:-18,th:68,sh:96,hx:2,hy:44}},
 gm:{anchor:"toe",pt:[112,138],held:"bar",
  A:{t:-90,th:90,sh:90,ex:-7,ey:21,fa:-79},B:{t:-20,th:72,sh:95,ex:-8,ey:20,fa:-80}},
 thrust:{anchor:"sho",pt:[62,98],ank:[140,138],ks:-1,held:"bar",hh:[0,-8],
  decor:[["r",28,102,46,10],["l",36,112,36,141],["l",68,112,68,141]],
  A:{t:-150},B:{t:158}},
 bridge:{anchor:"sho",pt:[58,132],ank:[130,138],ks:-1,held:"none",
  A:{t:-176,hx:40,hy:8},B:{t:148,hx:40,hy:8}},
 incline:{anchor:"hip",pt:[96,106],ank:[130,138],ks:-1,held:"bar",
  decor:[["l",40,70,92,110],["l",96,112,96,141],["l",86,40,86,141,"f"]],
  A:{t:-142,hx:2,hy:-44},B:{t:-142,hx:12,hy:-6}},
 fly:{anchor:"hip",pt:[140,108],ank:[168,138],ks:-1,held:"db",
  decor:[["r",52,110,100,8],["l",70,118,70,141],["l",134,118,134,141]],
  A:{t:180,hx:0,hy:-44},B:{t:180,hx:-30,hy:-16}},
 machpress:{anchor:"hip",pt:[100,102],ank:[130,138],ks:-1,held:"handle",
  decor:[["l",72,50,72,120],["l",86,126,86,141,"f"],["r",78,60,8,50]],
  A:{t:-98,hx:44,hy:-2},B:{t:-98,hx:10,hy:2}},
 ohp:{anchor:"hip",pt:[100,100],held:"bar",es:-1,
  decor:[["l",86,10,86,141],["l",140,10,140,141,"f"],["l",80,104,80,141],["r",72,102,40,6]],
  A:{t:-92,th:0,sh:90,hx:4,hy:-44},B:{t:-92,th:0,sh:90,hx:8,hy:-12}},
 pulldown:{anchor:"hip",pt:[104,104],held:"bar",pl:[132,6],es:-1,
  decor:[["r",84,104,42,6],["l",90,110,90,141,"f"],["l",104,86,134,86,"f"]],
  A:{t:-100,th:0,sh:90,hx:12,hy:-8},B:{t:-90,th:0,sh:90,hx:12,hy:-44}},
 csrow:{anchor:"hip",pt:[92,98],ank:[100,138],ks:1,held:"db",es:1,
  decor:[["l",150,34,120,104],["l",120,104,120,141,"f"]],
  A:{t:-50,hx:-10,hy:18},B:{t:-50,hx:6,hy:44}},
 dbrow:{anchor:"toe",pt:[118,138],held:"db",es:-1,
  decor:[["r",120,98,50,6],["l",136,104,136,141,"f"]],
  A:{t:-22,th:60,sh:105,hx:-12,hy:6},B:{t:-22,th:60,sh:105,hx:2,hy:44}},
 seatedrow:{anchor:"hip",pt:[96,106],held:"handle",pl:[225,106],es:1,
  decor:[["r",70,108,48,6],["l",150,118,150,141,"f"]],
  A:{t:-88,th:-6,sh:94,hx:14,hy:4},B:{t:-98,th:-6,sh:94,hx:44,hy:2}},
 facepull:{anchor:"toe",pt:[110,138],held:"handle",pl:[228,32],es:-1,
  A:{t:-90,th:90,sh:90,hx:16,hy:-14},B:{t:-96,th:90,sh:90,hx:44,hy:-6}},
 curl:{anchor:"toe",pt:[110,138],held:"bar",es:1,
  A:{t:-90,th:90,sh:90,ex:2,ey:22,fa:-52},B:{t:-90,th:90,sh:90,ex:2,ey:22,fa:86}},
 pushdown:{anchor:"toe",pt:[110,138],held:"handle",pl:[132,6],es:1,
  A:{t:-92,th:90,sh:90,ex:3,ey:21,fa:-62},B:{t:-92,th:90,sh:90,ex:3,ey:21,fa:88}},
 ohext:{anchor:"toe",pt:[110,138],held:"handle",pl:[70,6],es:-1,
  A:{t:-90,th:90,sh:90,hx:6,hy:-44},B:{t:-90,th:90,sh:90,ex:2,ey:-21,fa:178}},
 skull:{anchor:"hip",pt:[140,108],ank:[168,138],ks:-1,held:"bar",
  decor:[["r",52,110,100,8],["l",70,118,70,141],["l",134,118,134,141]],
  A:{t:180,hx:0,hy:-44},B:{t:180,ex:0,ey:-22,fa:-165}},
 tkick:{anchor:"toe",pt:[118,138],held:"db",es:-1,
  decor:[["r",120,98,50,6],["l",136,104,136,141,"f"]],
  A:{t:-20,th:60,sh:105,ex:-20,ey:6,fa:90},B:{t:-20,th:60,sh:105,ex:-20,ey:6,fa:8}},
 gkick:{anchor:"hip",pt:[96,72],sup:true,held:"none",decor:[["l",150,40,150,141],["l",120,70,150,70,"f"]],
  A:{t:-62,th:140,sh:150,hx:40,hy:4},B:{t:-62,th:96,sh:100,hx:40,hy:4}},
 legcurl:{anchor:"hip",pt:[118,104],held:"none",decor:[["r",52,108,100,8],["l",70,116,70,141],["l",130,116,130,141]],
  A:{t:0,th:180,sh:-64,hx:12,hy:20},B:{t:0,th:180,sh:176,hx:12,hy:20}},
 calf:{anchor:"toe",pt:[120,140],held:"none",decor:[["r",96,140,50,3,"f"]],
  A:{t:-90,th:90,sh:90,fp:50,hx:6,hy:42},B:{t:-90,th:90,sh:90,fp:0,hx:6,hy:42}},
 calfseat:{anchor:"toe",pt:[130,138],held:"db",decor:[["r",70,92,50,6],["l",80,98,80,141,"f"]],
  A:{t:-90,th:0,sh:90,fp:62,hx:30,hy:10},B:{t:-90,th:0,sh:90,fp:2,hx:30,hy:10}},
 crunch:{anchor:"hip",pt:[122,132],held:"none",
  A:{t:-150,th:-60,sh:60,ex:-8,ey:-14,fa:60},B:{t:180,th:-60,sh:60,ex:-8,ey:-14,fa:60}},
 cablecrunch:{anchor:"hip",pt:[110,100],held:"handle",pl:[100,6],es:1,decor:[["r",70,138,90,3,"f"]],
  A:{t:-38,th:90,sh:180,ex:12,ey:14,fa:-110},B:{t:-92,th:90,sh:180,ex:8,ey:16,fa:-92}},
 deadbug:{anchor:"hip",pt:[140,131],held:"none",
  A:{t:180,th:-90,sh:0,hx:0,hy:-44},B:{t:180,th:-6,sh:-6,hx:-40,hy:-18}},
 hollow:{anchor:"hip",pt:[128,128],held:"none",
  A:{t:-165,th:-12,sh:-16,hx:-44,hy:-6},B:{t:-170,th:-8,sh:-12,hx:-44,hy:-8}},
 plank:{anchor:"toe",pt:[40,139],habs:[150,139],held:"none",
  A:{t:-14,th:166,sh:166,fp:90},B:{t:-14,th:166,sh:166,fp:90}},
 birddog:{anchor:"hip",pt:[100,94],held:"none",decor:[["l",100,94,100,141,"f"],["l",100,141,60,141,"f"],["l",150,70,150,141,"f"]],
  A:{t:-2,th:90,sh:180,hx:40,hy:46},B:{t:-2,th:176,sh:180,hx:46,hy:-4}},
 pallof:{anchor:"toe",pt:[110,138],held:"handle",pl:[228,70],es:1,
  A:{t:-90,th:90,sh:90,hx:44,hy:4},B:{t:-90,th:90,sh:90,hx:12,hy:8}},
 stand:{anchor:"toe",pt:[110,138],held:"none",A:{t:-90,hx:8,hy:30},B:{t:-91,hx:8,hy:30}},
 swing:{anchor:"hip",pt:[104,72],sup:true,held:"none",decor:[["l",104,10,104,44,"f"]],
  A:{t:-90,th:48,sh:62,hx:4,hy:42},B:{t:-90,th:128,sh:116,hx:4,hy:42}},
 hang:{anchor:"sho",pt:[110,50],held:"none",decor:[["l",70,6,150,6],["l",110,6,110,30,"f"]],
  A:{t:-90,th:90,sh:165,hx:0,hy:-44},B:{t:-90,th:90,sh:165,hx:0,hy:-39}},
 cars:{anchor:"toe",pt:[110,138],held:"none",loop:true,
  fn:u=>({t:-90,th:90,sh:90,hx:Math.cos(R(u*360-90))*40+4,hy:Math.sin(R(u*360-90))*40})},
};
const FV={ /* vista frontal */
 lateral:{held:"db",es:1,A:{hx:43,hy:4},B:{hx:8,hy:42.5}},
 reardelt:{held:"db",es:1,A:{hx:44,hy:6},B:{hx:6,hy:38}},
 bandpull:{held:"band",hipY:88,es:1,A:{hx:44,hy:2},B:{hx:6,hy:4}},
 extrot:{held:"band",es:1,A:{hx:34,hy:14},B:{hx:2,hy:20}},
};

/* ───────── Dibujo ───────── */
const COL={eq:"#6E857B",fl:"#31423B",ink:"#ECE8DC",bg:"#18221E"};
function Decor({d}){return d.map((e,i)=>{
 const f=e[5]==="f"||e[5]==="f"&&true;
 const k=e[0];
 const st={stroke:e[5]==="f"?COL.fl:COL.eq,strokeWidth:e[5]==="f"?2:3,strokeLinecap:"round"};
 if(k==="l")return <line key={i} x1={e[1]} y1={e[2]} x2={e[3]} y2={e[4]} {...st}/>;
 if(k==="r")return <rect key={i} x={e[1]} y={e[2]} width={e[3]} height={e[4]} rx="2" fill={e[5]==="f"?COL.fl:COL.eq}/>;
 return null;});}
const P2=p=>`${p[0].toFixed(1)},${p[1].toFixed(1)}`;
function Item({kind,p,pl,ang=0}){
 if(kind==="bar")return <g>{pl&&<line x1={p[0]} y1={p[1]} x2={pl[0]} y2={pl[1]} stroke={COL.fl} strokeWidth="1.5" strokeDasharray="3 3"/>}<circle cx={p[0]} cy={p[1]} r="12" fill={COL.bg} stroke={COL.ink} strokeWidth="3.5"/><circle cx={p[0]} cy={p[1]} r="3" fill={COL.ink}/></g>;
 if(kind==="db")return <g><rect x={p[0]-8} y={p[1]-4.5} width="16" height="9" rx="3" fill={COL.ink}/><rect x={p[0]-4} y={p[1]-1.5} width="8" height="3" fill={COL.bg}/></g>;
 if(kind==="handle")return <g>{pl&&<line x1={p[0]} y1={p[1]} x2={pl[0]} y2={pl[1]} stroke={COL.eq} strokeWidth="1.8" strokeDasharray="4 3"/>}<circle cx={p[0]} cy={p[1]} r="4" fill={COL.ink}/>{pl&&<circle cx={pl[0]} cy={pl[1]} r="4" fill="none" stroke={COL.eq} strokeWidth="2"/>}</g>;
 return null;
}
function lerpP(A,B,u){const o={};for(const k of new Set([...Object.keys(A),...Object.keys(B)])){const a=A[k]??B[k],b=B[k]??A[k];o[k]=a+(b-a)*u;}return o;}

function FigS({a,u,color,ghost}){
 const P=a.fn?a.fn(u):lerpP(a.A,a.B,u);
 const j=solveS(a,P);
 const w=ghost?5:7,op=ghost?.28:1;
 const limb={stroke:color,strokeWidth:w,strokeLinecap:"round",strokeLinejoin:"round",fill:"none",opacity:op};
 const foot=j.toe?j.toe:add(j.an,V(j.fp||0,LEN.ft));
 const held=a.held;
 return(<g>
  {!ghost&&a.decor&&<Decor d={a.decor}/>}
  {j.kn2&&<polyline {...limb} opacity={op*.55} points={[j.hip,j.kn2,j.an2].map(P2).join(" ")}/>}
  <polyline {...limb} points={[j.hip,j.kn,j.an,foot].map(P2).join(" ")}/>
  <polyline {...limb} points={[j.hip,j.sho].map(P2).join(" ")}/>
  {!ghost&&<polyline stroke={COL.bg} strokeWidth={w+4} strokeLinecap="round" strokeLinejoin="round" fill="none" points={[j.sho,j.el,j.hd].map(P2).join(" ")}/>}
  <polyline {...limb} points={[j.sho,j.el,j.hd].map(P2).join(" ")}/>
  {!ghost&&a.plat&&<line {...(()=>{const dx=j.an[0]-j.hip[0],dy=j.an[1]-j.hip[1],d=Math.hypot(dx,dy)||1,nx=-dy/d*22,ny=dx/d*22;return{x1:j.an[0]+dx/d*6-nx,y1:j.an[1]+dy/d*6-ny,x2:j.an[0]+dx/d*6+nx,y2:j.an[1]+dy/d*6+ny};})()} stroke={COL.eq} strokeWidth="4" strokeLinecap="round"/>}
  <circle cx={j.head[0]} cy={j.head[1]} r="8.5" fill={ghost?"none":COL.bg} stroke={color} strokeWidth={ghost?3:4.5} opacity={op}/>
  {!ghost&&<Item kind={held} p={j.hd} pl={a.pl}/>}
 </g>);
}
function FigF({a,u,color,ghost}){
 const P=lerpP(a.A,a.B,u),j=solveF(a,P);
 const w=ghost?5:7,op=ghost?.28:1;
 const limb={stroke:color,strokeWidth:w,strokeLinecap:"round",strokeLinejoin:"round",fill:"none",opacity:op};
 const hx=j.hip[0];
 return(<g>
  <polyline {...limb} points={`${hx-10},${FLOOR-2} ${hx-6},${j.hip[1]} ${hx+6},${j.hip[1]} ${hx+10},${FLOOR-2}`}/>
  <polyline {...limb} points={[j.hip,j.sho].map(P2).join(" ")}/>
  <polyline {...limb} points={`${j.L.s[0]},${j.L.s[1]} ${j.Rr.s[0]},${j.Rr.s[1]}`}/>
  <polyline {...limb} points={[j.L.s,j.L.el,j.L.hd].map(P2).join(" ")}/>
  <polyline {...limb} points={[j.Rr.s,j.Rr.el,j.Rr.hd].map(P2).join(" ")}/>
  <circle cx={j.head[0]} cy={j.head[1]} r="8.5" fill={ghost?"none":COL.bg} stroke={color} strokeWidth={ghost?3:4.5} opacity={op}/>
  {!ghost&&a.held==="band"&&<polyline points={`${P2(j.L.hd)} ${P2(j.Rr.hd)}`} stroke={COL.eq} strokeWidth="2.5" fill="none"/>}
  {!ghost&&a.held==="db"&&<><Item kind="db" p={j.L.hd}/><Item kind="db" p={j.Rr.hd}/></>}
 </g>);
}

/* ───────── Nombre → animación ───────── */
const norm=s=>s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"");
const RULES=[
 [/rotacion externa/,"extrot"],[/band pull|elevaciones con banda/,"bandpull"],[/shoulder cars/,"cars"],
 [/dead hang/,"hang"],[/dead bug/,"deadbug"],[/pallof|rotacion de tronco/,"pallof"],
 [/vacuum|isometrica/,"stand"],[/hollow/,"hollow"],[/bird dog/,"birddog"],[/plancha|plank/,"plank"],
 [/cable crunch/,"cablecrunch"],[/crunch/,"crunch"],[/goblet/,"goblet"],[/hack squat/,"hack"],
 [/split squat|lunge|step-up/,"split"],[/leg press/,"legpress"],[/squat/,"squat"],
 [/good morning|buenos dias/,"gm"],[/rdl|stiff/,"rdl"],[/deadlift|peso muerto/,"deadlift"],
 [/hip thrust/,"thrust"],[/glute bridge/,"bridge"],[/leg swing/,"swing"],[/glute kickback/,"gkick"],
 [/leg curl/,"legcurl"],[/calf raise sentado|seated calf/,"calfseat"],[/calf|donkey/,"calf"],
 [/pulldown|jalon|dominada/,"pulldown"],
 [/rear delt|pajaro|reverse fly/,"reardelt"],
 [/remo en maquina|seated row/,"seatedrow"],[/chest-supported|remo|single-arm row/,"dbrow"],
 [/fly low|apertura|cable fly/,"fly"],[/inclinado en maquina|machine/,"machpress"],[/inclin/,"incline"],
 [/arnold|press de hombros|shoulder press/,"ohp"],[/face pull/,"facepull"],
 [/\blateral(es)?\b/,"lateral"],
 [/pushdown/,"pushdown"],[/overhead extension/,"ohext"],[/skull/,"skull"],[/kickback de triceps/,"tkick"],
 [/curl/,"curl"],
];
export function animFor(name){
 const n=norm(name);
 for(const [re,k] of RULES){
  if(re.test(n)){
   const a=S[k]||FV[k];
   if(!a)return null;
   let held=a.held;
   if(/mancuerna|dumbbell|\bdb\b/.test(n)&&!/→/.test(n))held=held==="none"?"none":"db";
   if(/cable|polea|rope|cuerda|v-bar|jalon|pulldown/.test(n)&&["bar","db"].includes(held)&&!/mancuerna/.test(n))held=a.pl?held:"handle";
   if(/banda|band/.test(n)&&!["band"].includes(held)&&!a.pl)held="band";
   return{key:k,a:{...a,held,view:S[k]?"s":"f"}};
  }
 }
 return null;
}

/* ───────── Reloj compartido ───────── */
const subs=new Set();let raf=0,last=0;
function loop(now){raf=requestAnimationFrame(loop);if(now-last<33)return;last=now;subs.forEach(f=>f(now/1000));}
function subscribe(f){subs.add(f);if(subs.size===1)raf=requestAnimationFrame(loop);return()=>{subs.delete(f);if(!subs.size)cancelAnimationFrame(raf);};}
const ease=x=>(1-Math.cos(Math.PI*Math.min(1,Math.max(0,x))))/2;
export function parseTempo(t){
 const n=(t||"").split("-").map(Number);
 const ok=n.length>=2&&n.every(x=>!isNaN(x));
 return ok?{e:Math.max(.8,n[0]),p:n[1],c:Math.max(.6,n[2]??1)}:{e:2,p:1,c:1.2};
}
function posAt(tm,time,loopMode){
 const T=tm.e+tm.p+tm.c+.5;
 const x=time%T;
 if(loopMode)return{u:x/T,ph:0};
 if(x<tm.e)return{u:ease(x/tm.e),ph:0};
 if(x<tm.e+tm.p)return{u:1,ph:1};
 if(x<tm.e+tm.p+tm.c)return{u:1-ease((x-tm.e-tm.p)/tm.c),ph:2};
 return{u:0,ph:3};
}
const PH=["Excéntrica","Pausa","Concéntrica","Pausa"];
const reduce=()=>typeof matchMedia==="function"&&matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Medios reales opcionales: public/media/manifest.json {"slug-del-ejercicio":"archivo.mp4|webp|gif"} */
export const slug=n=>norm(n).replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
let MEDIA=null,mediaP=null;
function loadMedia(){
 if(!mediaP)mediaP=fetch(import.meta.env.BASE_URL+"media/manifest.json").then(r=>r.ok?r.json():null).then(j=>{MEDIA=j&&typeof j==="object"?j:{};}).catch(()=>{MEDIA={};});
 return mediaP;
}
export const ytUrl=n=>"https://www.youtube.com/results?search_query="+encodeURIComponent(n+" técnica correcta ejercicio");

export function Anim({name,color="#E0553F",tempo,big=false,style}){
 const [,bump]=useState(0);
 useEffect(()=>{if(MEDIA===null)loadMedia().then(()=>bump(x=>x+1));},[]);
 const mf=MEDIA&&MEDIA[slug(name)];
 if(mf&&/^[\w.-]+$/.test(mf)){
  const src=import.meta.env.BASE_URL+"media/"+mf;
  return /\.(mp4|webm)$/i.test(mf)
   ?<video src={src} autoPlay muted loop playsInline aria-label={name} style={{width:"100%",height:"100%",objectFit:"contain",background:"#18221E",...style}}/>
   :<img src={src} alt={name} style={{width:"100%",height:"100%",objectFit:"contain",background:"#18221E",...style}}/>;
 }
 return <Sim name={name} color={color} tempo={tempo} big={big} style={style}/>;
}
function Sim({name,color,tempo,big,style}){
 const found=animFor(name);
 const ref=useRef(null);
 const [st,setSt]=useState({u:0,ph:3});
 const [vis,setVis]=useState(true);
 const tm=parseTempo(tempo);
 const still=reduce();
 useEffect(()=>{
  const el=ref.current;if(!el||typeof IntersectionObserver==="undefined")return;
  const io=new IntersectionObserver(e=>setVis(e[0].isIntersecting),{rootMargin:"60px"});
  io.observe(el);return()=>io.disconnect();
 },[]);
 useEffect(()=>{
  if(!found||!vis||still)return;
  const t0=performance.now()/1000;
  return subscribe(t=>setSt(posAt(tm,t-t0,found.a.loop)));
 },[found&&found.key,vis,still,tempo]);
 if(!found)return <div ref={ref} style={{display:"grid",placeItems:"center",width:"100%",height:"100%",background:COL.bg,color:"#93A59C",fontSize:12,...style}}>Sin animación</div>;
 const a=found.a;const Fig=a.view==="f"?FigF:FigS;
 return(
  <div ref={ref} style={{position:"relative",width:"100%",height:"100%",background:COL.bg,...style}}>
   <svg viewBox="0 0 240 160" role="img" aria-label={`Animación: ${name}`} style={{width:"100%",height:"100%",display:"block"}} preserveAspectRatio="xMidYMid meet">
    <line x1="10" y1={FLOOR+3} x2="230" y2={FLOOR+3} stroke={COL.fl} strokeWidth="2" strokeLinecap="round"/>
    {(still||big)&&<Fig a={a} u={1} color={color} ghost/>}
    <Fig a={a} u={still?0:st.u} color={color}/>
   </svg>
   {big&&!still&&!a.loop&&<div style={{position:"absolute",left:10,top:8,fontSize:13,fontWeight:700,color,background:"rgba(20,27,24,.8)",borderRadius:8,padding:"3px 9px"}}>{PH[st.ph]}</div>}
  </div>
 );
}
export function tempoText(t){
 const n=(t||"").split("-").map(Number);
 if(n.length<2||n.some(isNaN))return "Sin tempo fijo: controla la bajada y sube con fuerza.";
 return `Excéntrica ${n[0]} s${n[1]?` · pausa ${n[1]} s`:""} · concéntrica ${n[2]===0?"explosiva":n[2]+" s"}`;
}
export const _debug={S,FV,solveS,solveF,FigS,FigF,lerpP};
