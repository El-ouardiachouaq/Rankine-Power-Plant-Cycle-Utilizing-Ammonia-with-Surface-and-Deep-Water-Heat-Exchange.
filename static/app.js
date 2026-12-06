const IN=[["Th","T chaude NH3",20,"T"],["Tc","T froide NH3",10,"T"],["m","Débit NH3",1000,"m"],["et","η turbine (%)",75],["ep","η pompe (%)",75],
["Tsi","T eau surface",25,"T"],["msw","Débit eau surface",180771,"m"],["Tdi","T eau profonde",5,"T"],["mdw","Débit eau profonde",35356.4,"m"]];
// Température : [vers °C, depuis °C]
const TU={"°C":[v=>v,v=>v],"K":[v=>v-273.15,v=>v+273.15],"°F":[v=>(v-32)/1.8,v=>v*1.8+32],"°R":[v=>v/1.8-273.15,v=>(v+273.15)*1.8]};
// Autres : facteur depuis l'unité de base (g/s, atm, kW)
const U={P:{atm:1,bar:1.01325,kPa:101.325,Pa:101325,MPa:.101325,psi:14.6959,mmHg:760},
 m:{"g/s":1,"kg/s":.001,"g/min":60,"kg/h":3.6,"t/h":.0036,"lb/h":7.93664},
 W:{kW:1,W:1000,MW:.001,"kcal/h":859.845,hp:1.34102,"BTU/h":3412.14}};
const UL={T:Object.keys(TU),P:Object.keys(U.P),m:Object.keys(U.m),W:Object.keys(U.W)};
const cur={T:"°C",P:"atm",m:"g/s",W:"kW"};   // unités d'affichage des résultats
const toBase=(t,v,u)=>t==="T"?TU[u][0](v):v/U[t][u];
const fromBase=(t,v,u)=>t==="T"?TU[u][1](v):v*U[t][u];
const cv=(k,v)=>k==="x"?v:fromBase(k,v,cur[k]),f=(k,v)=>cv(k,v).toPrecision(6);
const $=id=>document.getElementById(id);
const opts=(t,sel)=>UL[t].map(o=>`<option${o===sel?" selected":""}>${o}</option>`).join("");
$("inputs").innerHTML=IN.map(([k,l,v,t])=>`<div><label>${l}</label><div class="fld"><input id="i_${k}" type="number" step="any" value="${v}">${t?`<select id="u_${k}">${opts(t)}</select>`:`<span class="pc">%</span>`}</div></div>`).join("")
 +[["P","Pression (affichage résultats)"],["W","Puissance (affichage résultats)"]].map(([t,l])=>`<div><label>${l}</label><div class="fld"><select id="o_${t}">${opts(t,cur[t])}</select></div></div>`).join("");
const prev={};IN.forEach(([k,l,v,t])=>{if(t)prev[k]=$("u_"+k).value;});
let D;
const num=s=>parseFloat(String(s).trim().replace(",","."));
function status(msg,err){const s=$("status");if(s){s.textContent=msg||"";s.style.color=err?"#e5484d":"var(--accent2)";}}
async function run(){
 const btn=$("run");
 try{
  const b={};
  for(const [k,l,d,t] of IN){const v=num($("i_"+k).value);if(!isFinite(v)){status("Valeur invalide pour : "+l,1);return;}b[k]=t?toBase(t,v,$("u_"+k).value):v;}
  btn.disabled=true;status("Calcul en cours…");
  const res=await fetch("/api/simulate",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(b)});
  const data=await res.json().catch(()=>({error:"Réponse invalide du serveur (code "+res.status+")"}));
  if(!res.ok||data.error){status("Erreur : "+(data.error||res.status),1);return;}
  D=data;draw();status("Simulation terminée ✔");
 }catch(e){status("Erreur : "+e.message+" — le serveur Flask est-il lancé ?",1);console.error(e);}
 finally{btn.disabled=false;}
}
function draw(){const p=D.py,S=["1","2","3","4","1A"];
 $("kpi").innerHTML=[["Travail turbine",f("W",D.Wt)+" "+cur.W],["Travail pompe",f("W",D.Wp)+" "+cur.W],["Q condenseur",f("W",D.Qc)+" "+cur.W],["Q évaporateur",f("W",D.Qb)+" "+cur.W],["Rendement net",D.eta.toFixed(3)+" %"]].map(([a,v])=>`<div>${a}<b>${v}</b></div>`).join("");
 $("t1").innerHTML=`<table><tr><th>Flux</th><th>T (${cur.T})</th><th>P (${cur.P})</th><th>Débit (${cur.m})</th><th>Fraction vapeur</th></tr>`+S.map(s=>`<tr><td>${s}</td><td>${f("T",p.T[s])}</td><td>${f("P",p.P[s])}</td><td>${f("m",D.m)}</td><td>${p.x[s].toFixed(4)}</td></tr>`).join("")+"</table>";
 $("t2").innerHTML=`<table><tr><th>Flux</th><th>T (${cur.T})</th></tr>`+Object.entries(p.Tw).map(([k,v])=>`<tr><td>${k}</td><td>${f("T",v)}</td></tr>`).join("")+"</table>";
 $("tc").innerHTML=`<table><tr><th>Grandeur</th><th>DWSIM</th><th>Python</th><th>Écart relatif (%)</th></tr>`+D.cmp.map(c=>`<tr><td>${c.n} (${c.k==="x"?"-":cur[c.k]})</td><td>${f(c.k,c.dw)}</td><td>${f(c.k,c.py)}</td><td>${c.err}</td></tr>`).join("")+"</table>";
 S.forEach(s=>$("s"+s).textContent=`${s}: ${f("T",p.T[s])}${cur.T} / ${f("P",p.P[s])}${cur.P}`);
 $("wt").textContent="W = "+f("W",D.Wt)+" "+cur.W;}
IN.forEach(([k,l,v,t])=>{
 if(t)$("u_"+k).onchange=e=>{const old=prev[k],nu=e.target.value,x=num($("i_"+k).value);
  if(isFinite(x)){$("i_"+k).value=+fromBase(t,toBase(t,x,old),nu).toPrecision(8);}
  prev[k]=nu;if(k==="Th")cur.T=nu;if(k==="m")cur.m=nu;if(D)draw();};
 $("i_"+k).onchange=run;$("i_"+k).onkeydown=e=>{if(e.key==="Enter")run()};});
["P","W"].forEach(t=>$("o_"+t).onchange=e=>{cur[t]=e.target.value;if(D)draw();});
$("run").onclick=run;
$("reset").onclick=()=>{IN.forEach(([k,l,v,t])=>{$("i_"+k).value=v;if(t){$("u_"+k).value=prev[k]=t==="T"?"°C":"g/s";}});cur.T="°C";cur.m="g/s";status("Valeurs DWSIM rétablies");run();};
document.querySelectorAll("nav button[data-t]").forEach(b=>b.onclick=()=>{document.querySelectorAll(".tab,nav button[data-t]").forEach(e=>e.classList.remove("on"));b.classList.add("on");$(b.dataset.t).classList.add("on");if(b.dataset.t==="d3"&&!window.i3){window.i3=1;init3D();}});
function init3D(){const el=$("c3d"),W=el.clientWidth,H=480,sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(45,W/H,.1,100);cam.position.set(0,7,14);cam.lookAt(0,0,0);
 const r=new THREE.WebGLRenderer({antialias:true,alpha:true});r.setSize(W,H);el.appendChild(r.domElement);
 sc.add(new THREE.AmbientLight(0xffffff,.7));const dl=new THREE.DirectionalLight(0xffffff,.8);dl.position.set(5,10,7);sc.add(dl);
 const g=new THREE.Group();sc.add(g),M=c=>new THREE.MeshLambertMaterial({color:c}),V=(x,z)=>new THREE.Vector3(x,0,z),A=[V(-6,-2),V(6,-2),V(6,2),V(-6,2)];
 const add=(geo,c,x,y,z,rx,rz)=>{const m=new THREE.Mesh(geo,M(c));m.position.set(x,y,z);m.rotation.set(rx||0,0,rz||0);g.add(m);return m};
 for(let i=0;i<4;i++){const a=A[i],b=A[(i+1)%4],d=a.distanceTo(b),m=add(new THREE.CylinderGeometry(.12,.12,d),i==1||i==2?0x7C9CC4:0xD6457A,(a.x+b.x)/2,0,(a.z+b.z)/2,i%2?Math.PI/2:0,i%2?0:Math.PI/2);}
 const tb=add(new THREE.ConeGeometry(1.1,2.4,24),0x7C9CC4,-3,0,-2,0,-Math.PI/2);
 add(new THREE.CylinderGeometry(.8,.8,3,24),0xD6457A,3,0,-2,0,Math.PI/2);add(new THREE.CylinderGeometry(.8,.8,3,24),0xD6457A,0,0,2,0,Math.PI/2);
 add(new THREE.SphereGeometry(.8,24,24),0x7C9CC4,6,0,0);add(new THREE.CylinderGeometry(.1,.1,3),0x4a90c2,3,1.5,-2);add(new THREE.CylinderGeometry(.1,.1,3),0xd9822b,0,-1.5,2);
 const P=[];for(let i=0;i<40;i++){P.push(add(new THREE.SphereGeometry(.18),0xffffff,0,0,0));}
 const pos=t=>{t=((t%1)+1)%1*32;for(let i=0;i<4;i++){const a=A[i],b=A[(i+1)%4],d=a.distanceTo(b);if(t<d)return a.clone().lerp(b,t/d);t-=d}return A[0]};
 let drag=0,lx=0;r.domElement.onmousedown=e=>{drag=1;lx=e.clientX};addEventListener("mouseup",()=>drag=0);addEventListener("mousemove",e=>{if(drag){g.rotation.y+=(e.clientX-lx)*.01;lx=e.clientX}});
 let T=0;(function loop(){T+=.002;if(!drag)g.rotation.y+=.004;P.forEach((s,i)=>{s.position.copy(pos(T+i/40));s.position.y=.25});tb.rotation.x+=.1;r.render(sc,cam);requestAnimationFrame(loop)})();}
run();
