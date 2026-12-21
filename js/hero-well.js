/* ═══════════════════════════════════════════════════════════
   miketopus · mar con tentáculos (v2 del gráfico del hero)
   Ilustración pixel isométrica con vóxeles en canvas.
   Un bloque de mar transparente (solo se ven brillos, sombras y espuma).
   Dos tentáculos ya están afuera y se mecen. Uno tiene una gorra roja.
   Ajustes del movimiento: TENTS y la función pose().
   ═══════════════════════════════════════════════════════════ */
(() => {
// ---------- Paleta ----------
const OUTLINE = '#0B0A24';
const MAT = {
  water:{ c:'#16206E', soft:true, a:.42 }, waterDk:{ c:'#0E1550', soft:true },
  waterHi:{ c:'#3248C8', soft:true }, foam:{ c:'#A9B6F5', soft:true },
  tent:{ c:'#9B5CFF', soft:true }, tentDk:{ c:'#7440E0', soft:true }, tentHi:{ c:'#C49BFF', soft:true },
  tentIn:{ c:'#F2B8E6', soft:true }, sucker:{ c:'#FF9A3D', soft:true }, suckerIn:{ c:'#D9531A', soft:true },
  beige:'#E8DFC9', bezel:'#C9BEA4', slot:'#3a352c', vent:'#B9AE95',
  keyTop:'#F6F0E1', keyBase:'#BDB197', cord:'#2E2A3A',
  crt:{ c:'#1E1B4B', emit:true }, glow:{ c:'#C084FC', emit:true }, glowHi:{ c:'#EDE7FF', emit:true },
  glowOn:{ c:'#FF6A1F', emit:true }, glowOnHi:{ c:'#FFB27A', emit:true }, // naranja Claude saturado, al tocar la tecla,
};

function hex2rgb(h){ h=h.replace('#',''); return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)]; }
function shade([r,g,b],f){ const c=v=>Math.max(0,Math.min(255,Math.round(v*f))); return [c(r),c(g),c(b)]; }
function pack([r,g,b]){ return (255<<24)|(b<<16)|(g<<8)|r; }
function lerpHex(a,b,t){ const A=hex2rgb(a),B=hex2rgb(b); return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join(''); }
// capas de profundidad del mar (se ven en los costados del bloque)
for(let i=0;i<8;i++) MAT['sea'+i] = { c:lerpHex('#060A2E','#141E78',i/7), soft:true, a:.34+i*.02 };
const SH = {}, ALPHA = {};   // ALPHA: opacidad de los materiales transparentes (agua, lentes)
for(const k in MAT){
  if(typeof MAT[k]==='object' && MAT[k].a!=null) ALPHA[k]=MAT[k].a;
  const v=MAT[k], hex=typeof v==='string'?v:v.c, soft=typeof v==='object'&&v.soft, emit=typeof v==='object'&&v.emit, rgb=hex2rgb(hex);
  SH[k] = emit
    ? { top:pack(rgb), left:pack(rgb), right:pack(rgb), rim:pack(shade(rgb,1.08)) }
    : soft
    ? { top:pack(shade(rgb,1.05)), left:pack(shade(rgb,.92)), right:pack(shade(rgb,.78)), rim:pack(shade(rgb,1.15)) }
    : { top:pack(rgb), left:pack(shade(rgb,.78)), right:pack(shade(rgb,.58)), rim:pack(shade(rgb,1.18)) };
}

// ---------- Mundo de vóxeles ----------
const key=(x,y,z)=>x+','+y+','+z;
let V=new Map();
const set=(x,y,z,m)=>V.set(key(x,y,z),{x,y,z,m});
const setIfEmpty=(x,y,z,m)=>{ const k=key(x,y,z); if(!V.has(k)) V.set(k,{x,y,z,m}); };

// ---------- Escena fija: bloque de mar ----------
const B=54;          // mar 54x54
const WZ=7;          // superficie del agua
const STATIC=(()=>{
  V=new Map();
  for(let x=0;x<B;x++)for(let y=0;y<B;y++){
    for(let z=0;z<WZ;z++) set(x,y,z,'sea'+Math.min(7,Math.round(z/(WZ-1)*7)));
  }
  return V;
})();

// ---------- Tentáculos ----------
// bx,by = dónde salen del agua · az = hacia dónde se curvan · off = desfase en segundos
const TENTS = [
  { bx:12.0, by:21.0, az: 2.36, off:0.0, seed:1, L:44, curl:0.3,  r:4.0 }, // detrás del Mac
  { bx:49.0, by:31.0, off:0.7, seed:2, r:2.9, press:true },              // delante del Mac, presiona una tecla
];
const L = 34;          // largo del tentáculo en vóxeles

// Los tentáculos ya están afuera: solo respiran (suben y bajan un poco) y enroscan la punta.
// h = cuánto está afuera (1 todo arriba) · curl = cuánto se enrosca la punta
function pose(s){
  return { h:0.95+0.05*Math.sin(s*1.3), curl:2.45+0.35*Math.sin(s*0.9) };
}

// toque en el teclado: sube, baja y presiona la tecla
const KEY={x:32,y:35};   // tecla de la derecha del teclado
// ciclo de 4 s: espera arriba, baja, mantiene la tecla, suelta
function press(s){
  const ph=((s/4)%1+1)%1, sm=t=>t*t*(3-2*t);
  let b=0;
  if(ph>0.55 && ph<0.63) b=sm((ph-0.55)/0.08);
  else if(ph>=0.63 && ph<0.8) b=1;
  else if(ph>=0.8 && ph<0.9) b=1-sm((ph-0.8)/0.1);
  const lift=5*(1-b) + 0.6*Math.sin(s*1.6)*(1-b);   // en espera se mece un poco
  return { lift, down: b>0.88 };
}
// recorrido del tentáculo que presiona: arco (Bézier) desde el agua hasta encima de la tecla
function pressPath(T0,s){
  const {lift}=press(s - 0);
  const sway=Math.sin(s*1.1+T0.seed)*1.5;
  const P=[[T0.bx,T0.by,WZ-1],[T0.bx-3,T0.by+1+sway,WZ+17],[KEY.x+5,KEY.y,10.4+lift+10],[KEY.x+0.5,KEY.y+0.5,10.4+lift]];
  const pts=[]; let d=0, prev=null;
  for(let i=0;i<=160;i++){
    const t=i/160, a=(1-t)**3, b=3*(1-t)**2*t, c=3*(1-t)*t*t, e=t**3;
    const q=[0,1,2].map(k=>a*P[0][k]+b*P[1][k]+c*P[2][k]+e*P[3][k]);
    const dq=[0,1,2].map(k=>3*(1-t)**2*(P[1][k]-P[0][k])+6*(1-t)*t*(P[2][k]-P[1][k])+3*t*t*(P[3][k]-P[2][k]));
    if(prev) d+=Math.hypot(q[0]-prev[0],q[1]-prev[1],q[2]-prev[2]);
    const l=Math.hypot(...dq)||1;
    pts.push({x:q[0],y:q[1],z:q[2],th:Math.acos(Math.max(-1,Math.min(1,dq[2]/l))),az:Math.atan2(dq[1],dq[0]),d,u:t});
    prev=q;
  }
  return pts;
}

// chupita: disco perpendicular a n, borde naranja y centro oscuro hundido
function addSucker(cx,cy,cz,nx,ny,nz,rad){
  const R=Math.ceil(rad)+1;
  for(let ix=-R;ix<=R;ix++)for(let iy=-R;iy<=R;iy++)for(let iz=-R;iz<=R;iz++){
    const vx=Math.round(cx)+ix, vy=Math.round(cy)+iy, vz=Math.round(cz)+iz;
    if(vz<=WZ) continue;
    const ox=vx-cx, oy=vy-cy, oz=vz-cz, dp=ox*nx+oy*ny+oz*nz;
    if(dp<-0.5 || dp>0.7) continue;
    const rr=Math.hypot(ox-dp*nx, oy-dp*ny, oz-dp*nz);
    if(rr>rad) continue;
    const w=V.get(key(vx,vy,vz));
    if(w && !w.m.startsWith('tent')) continue;       // no se mete en el Mac
    set(vx,vy,vz, rr<rad*0.45 ? 'suckerIn' : 'sucker');
  }
}

// ---------- Mac clásico y teclado (en la mitad del mar) ----------
const OCTO = [
  ['..XXXX..','.XXXXXX.','XX.XX.XX','XXXXXXXX','.XXXXXX.','.X.XX.X.','X.X..X.X','........'],
  ['..XXXX..','.XXXXXX.','XX.XX.XX','XXXXXXXX','.XXXXXX.','X.X..X.X','.X.XX.X.','........'],
];
function box(x0,y0,z0,w,d,h,m){ for(let x=x0;x<x0+w;x++)for(let y=y0;y<y0+d;y++)for(let z=z0;z<z0+h;z++) set(x,y,z,m); }
function paint(x,y,z,m){ const v=V.get(key(x,y,z)); if(v) v.m=m; }
function addMac(s, ts=s){
  const tick=Math.max(0,Math.floor(ts/0.09));   // ts: reloj del muñeco de la pantalla
  const mx=20,my=17,mz=WZ+1, mw=14, md=13, mh=20, fy=my+md-1;
  box(mx,my,mz,mw,md,mh,'beige');
  for(let x=mx+1;x<mx+mw-1;x++)for(let z=mz+7;z<mz+19;z++) paint(x,fy,z,'bezel');
  for(let x=mx+2;x<mx+12;x++)for(let z=mz+8;z<mz+18;z++){ V.delete(key(x,fy,z)); set(x,fy-1,z,'crt'); }
  const on=press(s).down;   // el muñeco se pone naranja mientras la tecla está presionada
  const frame=OCTO[Math.floor(tick/4)%2].slice();
  if(tick%22<2) frame[2]='XXXXXXXX';
  frame.forEach((row,r)=>[...row].forEach((ch,c)=>{ if(ch==='X') paint(mx+3+c,fy-1,mz+16-r, on ? (r<2?'glowOnHi':'glowOn') : (r<2?'glowHi':'glow')); }));
  for(let x=mx+7;x<mx+12;x++) paint(x,fy,mz+4,'slot');
  for(let y=my+2;y<my+md-2;y++)for(let z=mz+12;z<mz+18;z++) if(z%2===0) paint(mx+mw-1,y,z,'vent');
  for(let x=mx;x<mx+mw;x++) paint(x,fy,mz,'bezel');
  // teclado
  const kx=20,ky=32,kz=WZ+1;
  box(kx,ky,kz,14,7,1,'keyBase');
  for(let y=ky+1;y<ky+6;y+=2)for(let x=kx+1;x<kx+13;x++){
    if(y===ky+5){ if(x>=kx+4&&x<=kx+9) set(x,y,kz+1,'keyTop'); else if((x-kx)%2===1) set(x,y,kz+1,'keyTop'); }
    else if((x-kx+((y-ky)>>1))%2===1) set(x,y,kz+1,'keyTop');
  }
  if(press(s).down){ V.delete(key(KEY.x,KEY.y,kz+1)); set(KEY.x,KEY.y,kz,'keyTop'); } // la tecla se hunde
  for(let y=my+md;y<ky;y++) set(kx+6,y,kz,'cord');
}

const crossings=[];  // dónde sale cada tentáculo del agua (para espuma y ondas)
function addTentacle(T0, s){
  const {h,curl}=pose(s - T0.off);
  const step=0.4, Lv=(T0.L||L)*h, curlK=T0.curl||1, R0=T0.r||4.1;
  let x=T0.bx, y=T0.by, z=WZ-1;
  crossings.push({x,y,r:4.2});
  // parte bajo el agua: se ve a través del mar transparente
  for(let vz=0; vz<=WZ; vz++)for(let ix=-5;ix<=5;ix++)for(let iy=-5;iy<=5;iy++){
    const d=Math.hypot(ix+Math.round(x)-x, iy+Math.round(y)-y);
    if(d<=4.2-vz*0.05) set(Math.round(x)+ix, Math.round(y)+iy, vz, (ix+iy)<-2?'tentDk':'tent');
  }
  let pts=[];
  if(T0.press) pts=pressPath(T0,s);
  else for(let d=0; d<=Lv; d+=step){
    const u=d/Lv;
    const th = curl*curlK*Math.pow(u,1.7) + 0.16*Math.sin(s*2.2+u*6+T0.seed); // inclinación desde la vertical
    const az = T0.az + 0.3*Math.sin(s*1.1+u*2.5+T0.seed*3);            // se mece de lado
    pts.push({x,y,z,th,az,d,u});
    x += Math.sin(th)*Math.cos(az)*step;
    y += Math.sin(th)*Math.sin(az)*step;
    z += Math.cos(th)*step;
  }
  let lastK=-1;
  for(const p of pts){
    ({x,y,z}=p); const {th,az,d,u}=p;
    const r  = R0*(1-u)+(T0.press?1.3:1.0);
    if(z+r>WZ){
      // normal hacia el lado interno de la curva: ahí van las ventosas
      const nx=Math.cos(th)*Math.cos(az), ny=Math.cos(th)*Math.sin(az), nz=-Math.sin(th);
      const R=Math.ceil(r);
      for(let ix=-R;ix<=R;ix++)for(let iy=-R;iy<=R;iy++)for(let iz=-R;iz<=R;iz++){
        const vx=Math.round(x)+ix, vy=Math.round(y)+iy, vz=Math.round(z)+iz;
        if(vz<=WZ) continue;
        const ox=vx-x, oy=vy-y, oz=vz-z, dd=Math.hypot(ox,oy,oz);
        if(dd>r) continue;
        const inner=(ox*nx+oy*ny+oz*nz)/Math.max(.01,r);
        let m='tent';
        if(inner>0.5) m='tentIn';                         // panza clara del lado de las chupitas
        else if(inner<-0.7 && oz>0) m='tentHi';           // brillo cartoon en el lomo
        else if(inner<-0.55) m='tentDk';
        setIfEmpty(vx,vy,vz,m);
      }
      // chupitas: discos redondos en relieve, en dos filas alternadas
      if(d>2 && Math.floor(d/4.4)!==lastK && r>1.5){
        lastK=Math.floor(d/4.4);
        // giradas hacia quien ve el gráfico: mezcla del lado interno con el frente
        const tx=Math.sin(th)*Math.cos(az), ty=Math.sin(th)*Math.sin(az), tz=Math.cos(th);
        let fx=1, fy=1, fz=0.4; const kk=fx*tx+fy*ty+fz*tz; fx-=kk*tx; fy-=kk*ty; fz-=kk*tz;
        let mx=nx*0.8+fx*0.75, my=ny*0.8+fy*0.75, mz=nz*0.8+fz*0.75;
        if(T0.press){ mx=nx; my=ny; mz=nz-0.35; }   // el que presiona: chupitas por debajo del arco const ml=Math.hypot(mx,my,mz); mx/=ml; my/=ml; mz/=ml;
        // lado (perpendicular a la tangente y a m) para las dos filas
        let sx=ty*mz-tz*my, sy=tz*mx-tx*mz, sz=tx*my-ty*mx; const sl=Math.hypot(sx,sy,sz)||1; sx/=sl; sy/=sl; sz/=sl;
        const k=Math.round(d/4.4), off=T0.press?0:(k%2?1:-1)*r*0.22;
        addSucker(x+mx*r*0.92+sx*off, y+my*r*0.92+sy*off, z+mz*r*0.92+sz*off, mx,my,mz, 0.36*r+0.85);
      }
    }
  }
}

function build(s, ts=s){
  V=new Map(STATIC);
  crossings.length=0;
  addMac(s, ts);
  TENTS.forEach(T0=>addTentacle(T0,s));
  // superficie del mar: olas que avanzan en diagonal + ondas donde salen los tentáculos
  for(let x=0;x<B;x++)for(let y=0;y<B;y++){
    const w = Math.sin((x+y)*0.32 - s*2.0)*0.65 + Math.sin((x-y)*0.21 + s*1.2)*0.35;
    let m = w>0.55 ? 'waterHi' : (w<-0.55 ? 'waterDk' : 'water');
    let foam=false;
    for(const c of crossings){
      const d=Math.hypot(x-c.x,y-c.y);
      if(d<c.r+1.3){ foam=true; break; }
      if(d<c.r+9 && Math.sin(d*1.2 - s*5)>0.8) m='waterHi';
    }
    if(foam) m='foam';
    set(x,y,WZ,m);
    // cresta de la ola: un vóxel más arriba, con espuma en la punta
    if(w>0.78 && !foam){
      setIfEmpty(x,y,WZ+1, w>0.93 ? 'foam' : 'waterHi');
    }
  }
}

// ---------- Render ----------
const root=document.querySelector('.mk-desk'); if(!root) return;
const stage=root.querySelector('.mk-desk-stage');
const cv=document.createElement('canvas'); stage.appendChild(cv);
const ctx=cv.getContext('2d');
let W=0,H=0,OX=0,OY=0,SCALE=1;
const OUT=pack(hex2rgb(OUTLINE));

function computeBounds(){
  let minX=1e9,maxX=-1e9,minY=1e9,maxY=-1e9;
  // revisa varias poses para que el tentáculo nunca se salga del canvas
  for(let s=0;s<8;s+=0.25){
    build(s);
    for(const v of V.values()){
      const sx=(v.x-v.y)*2, sy=(v.x+v.y)-v.z*2;
      minX=Math.min(minX,sx); maxX=Math.max(maxX,sx+4);
      minY=Math.min(minY,sy); maxY=Math.max(maxY,sy+4);
    }
  }
  const pad=8;
  W=(maxX-minX)+pad*2; H=(maxY-minY)+pad*2;
  OX=-minX+pad; OY=-minY+pad;
  cv.width=W; cv.height=H;
}

// Dos pasadas: (A) todo menos lo transparente, (B) todo. Donde B viene de un material
// transparente (agua, lentes) se mezcla con A, así se ve lo que hay debajo.
function pass(skipT){
  const N=W*H, col=new Uint32Array(N), al=new Uint8Array(N);
  const occ = skipT
    ? (x,y,z)=>{ const w=V.get(key(x,y,z)); return !!w && ALPHA[w.m]==null; }
    : (x,y,z)=>V.has(key(x,y,z));
  const vis=[];
  for(const v of V.values()){
    if(skipT && ALPHA[v.m]!=null) continue;
    if(!(occ(v.x+1,v.y,v.z)&&occ(v.x,v.y+1,v.z)&&occ(v.x,v.y,v.z+1))) vis.push(v);
  }
  vis.sort((a,b)=>(a.x+a.y+a.z)-(b.x+b.y+b.z) || a.z-b.z);
  let A=255;
  const put=(px,py,c)=>{ if(px<0||py<0||px>=W||py>=H) return; const i=py*W+px; col[i]=c; al[i]=A; };
  for(const v of vis){
    const sh=SH[v.m], sx=OX+(v.x-v.y)*2, sy=OY+(v.x+v.y)-v.z*2;
    A = ALPHA[v.m]==null ? 255 : Math.round(ALPHA[v.m]*255);
    for(let dx=0;dx<4;dx++){ put(sx+dx,sy,sh.top); put(sx+dx,sy+1,sh.top); }
    for(let dy=2;dy<4;dy++){ put(sx,sy+dy,sh.left); put(sx+1,sy+dy,sh.left); put(sx+2,sy+dy,sh.right); put(sx+3,sy+dy,sh.right); }
    if(!occ(v.x,v.y,v.z+1)){
      if(!occ(v.x,v.y+1,v.z)){ put(sx,sy+1,sh.rim); put(sx+1,sy+1,sh.rim); }
      if(!occ(v.x+1,v.y,v.z)){ put(sx+2,sy+1,sh.rim); put(sx+3,sy+1,sh.rim); }
    }
  }
  return {col,al};
}

function render(s, ts=s){
  build(s, ts);
  const A=pass(true), Bp=pass(false), N=W*H, col=new Uint32Array(N);
  for(let i=0;i<N;i++){
    const b=Bp.col[i]; if(!b) continue;
    const a=Bp.al[i];
    if(a===255){ col[i]=b; continue; }
    const under=A.col[i], f=a/255;
    if(!under){ col[i]=((b&0xFFFFFF)|(a<<24))>>>0; continue; }
    const mix=sh=>Math.round(((b>>sh)&255)*f+((under>>sh)&255)*(1-f));
    col[i]=((255<<24)|(mix(16)<<16)|(mix(8)<<8)|mix(0))>>>0;
  }
  const out=new Uint32Array(col);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const i=y*W+x; if(col[i]) continue;
    if((x>0&&col[i-1])||(x<W-1&&col[i+1])||(y>0&&col[i-W])||(y<H-1&&col[i+W])) out[i]=OUT;
  }
  ctx.putImageData(new ImageData(new Uint8ClampedArray(out.buffer),W,H),0,0);
}

// ---------- Escala ----------
function fit(){
  const raw=root.clientWidth/W, dpr=devicePixelRatio||1;
  SCALE = raw*dpr<2 ? raw : Math.floor(raw*dpr+0.1)/dpr;
  const w=Math.round(W*SCALE), h=Math.round(H*SCALE);
  stage.style.width=w+'px'; stage.style.height=h+'px';
  cv.style.width=w+'px'; cv.style.height=h+'px';
}
computeBounds(); fit();
new ResizeObserver(fit).observe(root);

// ---------- Loop (~24 fps, solo cuando se ve) ----------
const REDUCED=matchMedia('(prefers-reduced-motion: reduce)').matches;
const t0=performance.now();
let last=0, onScreen=true;
new IntersectionObserver(([e])=>{ onScreen=e.isIntersecting; }).observe(root);
function loop(ts){
  if(onScreen && ts-last>40){ last=ts; render(Math.max(0,(ts-t0)/1000)); }
  requestAnimationFrame(loop);
}
// Con "reducir movimiento": mar y tentáculos quietos (tecla sin presionar),
// solo el muñeco de la pantalla se sigue animando en su lugar.
function loopReduced(ts){
  if(onScreen && ts-last>90){ last=ts; render(1.0, Math.max(0,(ts-t0)/1000)); }
  requestAnimationFrame(loopReduced);
}
requestAnimationFrame(REDUCED ? loopReduced : loop);
})();
