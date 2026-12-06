/* Thème clair/sombre + fond animé : molécules d'ammoniac NH3 (N bleu, H rose) et bulles de vapeur */
(function(){
 var root=document.documentElement,btn=document.getElementById("theme"),cv=document.getElementById("bg"),ctx=cv.getContext("2d");
 function setBtn(){var l=root.dataset.theme==="light";btn.querySelector(".ic").textContent=l?"🌙":"☀️";btn.querySelector(".lb").textContent=l?"Mode sombre":"Mode clair";}
 var col={};function readCols(){var s=getComputedStyle(root),g=function(n){return s.getPropertyValue(n).trim()};col={N:g("--ice"),H:g("--accent"),B:g("--steel"),light:root.dataset.theme==="light"};}
 btn.onclick=function(){var t=root.dataset.theme==="light"?"dark":"light";root.dataset.theme=t;try{localStorage.setItem("theme",t)}catch(e){}setBtn();readCols();};
 setBtn();readCols();
 var W,H,dpr,mols=[],bub=[];
 function size(){dpr=Math.min(window.devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
  var n=Math.max(8,Math.min(26,Math.round(W*H/55000)));while(mols.length<n)mols.push(mk());mols.length=n;
  var b=Math.max(10,Math.min(30,Math.round(W/55)));while(bub.length<b)bub.push(mkb(true));bub.length=b;}
 function mk(){return{x:Math.random()*innerWidth,y:Math.random()*innerHeight,vx:(Math.random()-.5)*.25,vy:(Math.random()-.5)*.25,ax:Math.random()*6.28,ay:Math.random()*6.28,wx:(Math.random()-.5)*.012,wy:(Math.random()-.5)*.016,s:.7+Math.random()*1.0}}
 function mkb(init){return{x:Math.random()*innerWidth,y:init?Math.random()*innerHeight:innerHeight+20,r:2+Math.random()*7,v:.15+Math.random()*.4,ph:Math.random()*6.28}}
 function atom(x,y,r,c,a){ctx.globalAlpha=a;var g=ctx.createRadialGradient(x-r*.35,y-r*.35,r*.1,x,y,r);g.addColorStop(0,"rgba(255,255,255,.85)");g.addColorStop(.35,c);g.addColorStop(1,c);ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,6.2832);ctx.fill();}
 function drawMol(m){
  var R=38*m.s,P=[[0,0,0]],i,a;for(i=0;i<3;i++){a=i*2.0944;P.push([R*Math.cos(a),R*.45,R*Math.sin(a)]);}
  var cx=Math.cos(m.ax),sx=Math.sin(m.ax),cy=Math.cos(m.ay),sy=Math.sin(m.ay);
  var Q=P.map(function(p,k){var y=p[1]*cx-p[2]*sx,z=p[1]*sx+p[2]*cx,x=p[0]*cy+z*sy;z=-p[0]*sy+z*cy;return{x:m.x+x,y:m.y+y,z:z,k:k}});
  var al=col.light?.38:.42;ctx.lineCap="round";ctx.strokeStyle=col.B;ctx.lineWidth=3*m.s;ctx.globalAlpha=al;
  for(i=1;i<4;i++){ctx.beginPath();ctx.moveTo(Q[0].x,Q[0].y);ctx.lineTo(Q[i].x,Q[i].y);ctx.stroke();}
  Q.sort(function(a,b){return a.z-b.z});
  Q.forEach(function(q){var f=1+q.z/260;atom(q.x,q.y,(q.k?7:13)*m.s*f,q.k?col.H:col.N,al+.1);});
 }
 function frame(){
  ctx.clearRect(0,0,W,H);
  bub.forEach(function(b){b.y-=b.v;b.ph+=.02;b.x+=Math.sin(b.ph)*.3;if(b.y<-20)Object.assign(b,mkb(false));
   ctx.globalAlpha=col.light?.25:.22;ctx.strokeStyle=col.N;ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,6.2832);ctx.stroke();
   ctx.globalAlpha=col.light?.2:.18;ctx.fillStyle=col.N;ctx.beginPath();ctx.arc(b.x-b.r*.3,b.y-b.r*.3,b.r*.22,0,6.2832);ctx.fill();});
  mols.forEach(function(m){m.x+=m.vx;m.y+=m.vy;m.ax+=m.wx;m.ay+=m.wy;
   if(m.x<-90)m.x=W+90;if(m.x>W+90)m.x=-90;if(m.y<-90)m.y=H+90;if(m.y>H+90)m.y=-90;drawMol(m);});
  ctx.globalAlpha=1;
  if(!reduce)requestAnimationFrame(frame);
 }
 var reduce=matchMedia("(prefers-reduced-motion: reduce)").matches;
 addEventListener("resize",size);size();frame();
})();
