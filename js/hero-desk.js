/* ═══════════════════════════════════════════════════════════
   miketopus · desk tile  (Figma: _pixel-isometric · 2524:7788)
   Ilustración pixel isométrica hecha con vóxeles en canvas.
   Al cargar, el piso aparece baldosa por baldosa en fade y luego los objetos
   caen desde arriba con rebote. Cada objeto es una capa,
   y con el scroll se van en tiempos distintos (parallax escalonado).
   El piso se desarma en baldosas completas por los cuatro bordes y se rearma al subir.
   Ajustes de movimiento: arreglo LAYERS (d = inicio, v = vertical, h = lateral).
   ═══════════════════════════════════════════════════════════ */
(() => {
/* =========================================================
   Pixel isometric voxel renderer
   Proyección: sx = (x - y) * 2   sy = (x + y) - z * 2
   Cada vóxel = 4x4 px  (tapa 4x2, cara izq 2x2, cara der 2x2)
   ========================================================= */

// ---------- Paleta ----------
const OUTLINE = '#0B0A24';
const MAT = {
  tileA:   '#4535C8', tileB:  '#3B2BB5', tileEdge:'#5A49E0',
  soil:    '#0B0C18', soilDk: '#08090F',
  beige:   '#E8DFC9', bezel:  '#C9BEA4', slot:   '#3a352c', vent:'#B9AE95',
  keyTop:  '#F6F0E1', keyBase:'#BDB197', cord:   '#2E2A3A',
  crt:     { c:'#1E1B4B', emit:true },
  glow:    { c:'#C084FC', emit:true },
  glowHi:  { c:'#EDE7FF', emit:true },
  can:     { c:'#E63946', soft:true }, canDk:{ c:'#B82A35', soft:true }  /* mismo rojo que la caja de papas */, canBody:'#2B2D3A', canBase:'#9aa0b0',
  can2:    '#3B1C8C', can2Dk:'#2E1065',
  trunk:'#6B4226', pine:'#2F8F4E', pineDk:'#1F6B3A', pineHi:'#4FB86A',
  fryBox:'#E63946', handleW:'#C98B4F', handleP:'#6D4AFF', handleEnd:'#22202c', debrisP:'#4535C8', bpaint:'#4535C8', bpaintDk:'#3B2BB5', silverDk:'#8A8FA0', bristle:'#E8D7B0', paintP:'#8F5BFF', paintC:'#2EC4B6', potW:'#F2F0FA', potWDk:'#CFCBE3', potWRim:'#FFFFFF', fryBoxDk:'#B82A35', fry:'#FFD23F', fryHi:'#FFE680', fryTip:'#E8A317',
  bowl:    '#F2F0FA', bowlRim:'#8F7BFF',
  g1:'#FF3B5C', g2:'#FFD23F', g3:'#3DDC84', g4:'#FF8A3D', g5:'#4D7CFF', g6:'#FF6FB5',
  pot:     '#D9734E', potDk:'#B95A3A', potRim:'#E88A63', dirt:'#3a2418',
  leaf:    '#3FAE5A', leafDk:'#2E9150', vein:'#8FE39E', stem:'#2B7A40', label:'#EDE7FF', labelInk:'#6D4AFF',
  cap:     '#6D4AFF', nozzle:'#22202c', paint:'#FF6A12', paintDk:'#E35200',
  camBody: '#2B2D3A', camGrip:'#1F2029', silver:'#B8BCC8', lensRing:'#15161d',
  glass:   { c:'#3B4BD8', emit:false }, glassHi:{ c:'#C7D2FE', emit:true },
  rec:     { c:'#FF3B3B', emit:true }, recOff:'#5a1d22',
  flash:   '#E6E9FF',
};

// ---------- Utils de color ----------
function hex2rgb(h){ h=h.replace('#',''); return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)]; }
function shade([r,g,b],f){ const c=v=>Math.max(0,Math.min(255,Math.round(v*f))); return [c(r),c(g),c(b)]; }
function pack([r,g,b]){ return (255<<24)|(b<<16)|(g<<8)|r; }
// piso: degradado azul noche + retícula fina
function lerpHex(a,b,t){ const A=hex2rgb(a),B=hex2rgb(b); return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*t).toString(16).padStart(2,'0')).join(''); }
for(let i=0;i<8;i++){
  const t=i/7;
  MAT['fl'+i]  = lerpHex('#0C0D19','#15174A',t*t);
  MAT['fg'+i]  = lerpHex('#11132C','#1E2163',t*t);
}
const SH = {};
for(const k in MAT){
  const v = MAT[k]; const hex = typeof v==='string'? v : v.c; const emit = typeof v==='object' && v.emit; const soft = typeof v==='object' && v.soft;
  const rgb = hex2rgb(hex);
  SH[k] = soft
    ? { top:pack(shade(rgb,1.05)), left:pack(shade(rgb,.95)), right:pack(shade(rgb,.82)), rim:pack(shade(rgb,1.15)) }
    : emit
    ? { top:pack(rgb), left:pack(rgb), right:pack(rgb), rim:pack(shade(rgb,1.08)) }
    : { top:pack(rgb), left:pack(shade(rgb,.78)), right:pack(shade(rgb,.58)), rim:pack(shade(rgb,1.18)) };
}

// ---------- Mundo de vóxeles ----------
let V = new Map();
const key=(x,y,z)=>x+','+y+','+z;
let CT=-1;   // baldosa actual: los vóxeles del piso guardan a qué baldosa pertenecen
const set=(x,y,z,m,o)=>V.set(key(x,y,z),{x,y,z,m,o,tl:CT});
const get=(x,y,z)=>V.get(key(x,y,z));
const has=(x,y,z)=>V.has(key(x,y,z));
const del=(x,y,z)=>V.delete(key(x,y,z));
function box(x0,y0,z0,w,d,h,m,o){ for(let x=x0;x<x0+w;x++)for(let y=y0;y<y0+d;y++)for(let z=z0;z<z0+h;z++) set(x,y,z,m,o); }
function paint(x,y,z,m){ const v=get(x,y,z); if(v) v.m=m; }

function rng(seed){ return function(){ seed|=0; seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }

// ---------- Octopus en la pantalla (8x8) ----------
const OCTO = [
  ['..XXXX..','.XXXXXX.','XX.XX.XX','XXXXXXXX','.XXXXXX.','.X.XX.X.','X.X..X.X','........'],
  ['..XXXX..','.XXXXXX.','XX.XX.XX','XXXXXXXX','.XXXXXX.','X.X..X.X','.X.XX.X.','........'],
];
const OCTO_BLINK = 'XXXXXXXX';

// ---------- Construcción de la escena ----------
const TILE=6, NTILE=9;   // retícula del piso: 9x9 baldosas de 6x6
function build(t){
  V = new Map();
  const R = rng(7);
  const B=54, T=3; // base 54x54, tapa en z=3

  // Base tipo tile
  for(let x=0;x<B;x++)for(let y=0;y<B;y++){
    CT=Math.floor(x/TILE)*NTILE+Math.floor(y/TILE);
    for(let z=0;z<T;z++) set(x,y,z, z===0?'soilDk':'soil', 0);
    // brillo hacia el fondo-derecha (y bajo, x alto), como la referencia
    const g = Math.max(0, Math.min(1, (x/B)*0.55 + (1-y/B)*0.65 - 0.2));
    const lv = Math.round(g*7);
    const grid = (x%6===0) || (y%6===0);
    set(x,y,T, (grid?'fg':'fl')+lv, 0);
  }
  CT=-1;
  // ===== Mac clásico =====
  const mx=12,my=8,mz=T+1, mw=14, md=13, mh=20;
  box(mx,my,mz,mw,md,mh,'beige',1);
  const fy = my+md-1; // cara frontal (+y)
  // biselado
  for(let x=mx+1;x<mx+mw-1;x++)for(let z=mz+7;z<mz+19;z++) paint(x,fy,z,'bezel');
  // pantalla rehundida
  for(let x=mx+2;x<mx+12;x++)for(let z=mz+8;z<mz+18;z++){ del(x,fy,z); set(x,fy-1,z,'crt',1); }
  // sprite en pantalla
  const frame = OCTO[Math.floor(t/4)%2].slice();
  if(t%22===0 || t%22===1) frame[2]=OCTO_BLINK;
  frame.forEach((row,r)=>{ [...row].forEach((ch,c)=>{ if(ch==='X') paint(mx+3+c, fy-1, mz+16-r, (r<2)?'glowHi':'glow'); }); });
  // ranura de disquete
  for(let x=mx+7;x<mx+12;x++) paint(x,fy,mz+4,'slot');
  // rejillas en la cara lateral (+x)
  for(let y=my+2;y<my+md-2;y++) for(let z=mz+12;z<mz+18;z++) if(z%2===0) paint(mx+mw-1,y,z,'vent');
  // pie/base levemente más oscura
  for(let x=mx;x<mx+mw;x++) paint(x,fy,mz,'bezel');

  // ===== Teclado =====
  const kx=12,ky=23,kz=T+1;
  box(kx,ky,kz,14,7,1,'keyBase',2);
  for(let y=ky+1;y<ky+6;y+=2){
    for(let x=kx+1;x<kx+13;x++){
      if(y===ky+5){ if(x>=kx+4 && x<=kx+9) set(x,y,kz+1,'keyTop',2); else if((x-kx)%2===1) set(x,y,kz+1,'keyTop',2); }
      else if((x-kx+((y-ky)>>1))%2===1) set(x,y,kz+1,'keyTop',2);
    }
  }
  // cable
  for(let y=my+md; y<ky; y++) set(kx+6,y,T+1,'cord',2);
  set(kx+7,ky-1,T+1,'cord',2);

  // ===== Dos latas de aerosol =====
  function sprayCan(cx,cy,col,colDk,o,h,S=1){
    const cz=T+1;
    for(let x=cx-4;x<=cx+4;x++)for(let y=cy-4;y<=cy+4;y++){
      const d2=(x-cx)**2+(y-cy)**2;
      if(d2<=6.5*S){
        for(let z=cz;z<cz+h;z++){
          let m=col;
          if(z===cz) m='silver';                       // aro inferior
          if(z>=cz+5 && z<=cz+9) m='label';            // etiqueta blanca
          if(z===cz+7) m = col;
          if(z===cz+h-1) m='silver';                   // aro superior
          set(x,y,z,m,o);
        }
      }
      if(d2<=4.5*S) set(x,y,cz+h,'silver',o);          // hombro abombado
      if(d2<=2*S)   set(x,y,cz+h+1,'silver',o);
    }
    set(cx,cy,cz+h+2,'label',o);                     // actuador
    set(cx,cy,cz+h+3,colDk,o);
    set(cx+1,cy,cz+h+3,'nozzle',o);                  // boquilla
  }
  sprayCan(39,17,'can','canDk',3,18,1.6);

  // ===== Brocha con pintura junto a la lata =====
  {
    const bx=47, by=11, bz=T+1, o=9;
    // mango de madera (más ancho en la punta del agarre)
    for(let y=by;y<by+8;y++){
      const w = y<by+2 ? 1 : 0;
      for(let x=bx-w-1;x<=bx+w;x++){ set(x,y,bz,'handleW',o); if(y>=by+2) set(x,y,bz+1,'handleW',o); }
    }
    set(bx-1,by,bz,'handleEnd',o); set(bx,by,bz,'handleEnd',o);  // agujero para colgar
    // férula metálica ancha
    for(let y=by+8;y<by+11;y++) for(let x=bx-4;x<=bx+3;x++){ set(x,y,bz,'silver',o); set(x,y,bz+1, y===by+9?'silverDk':'silver',o); }
    // cerdas planas
    for(let y=by+11;y<by+17;y++) for(let x=bx-4;x<=bx+3;x++){
      const k=y-(by+11);
      const m = k<2 ? 'bristle' : (k===2 ? ((x%2)?'bpaint':'bristle') : 'bpaint');
      set(x,y,bz,m,o);
      if(k<4) set(x,y,bz+1, k<2?'bristle':((x+k)%2?'bpaint':'bpaintDk'),o);
    }
    // charco y gotas de pintura en la punta
    for(let x=bx-5;x<=bx+4;x++) for(let y=by+17;y<by+20;y++){
      const d=Math.hypot((x-bx+.5)/1.6,(y-by-17.5));
      if(d<2.6 && (x+y)%3) set(x,y,bz,'bpaint',o);
    }
    set(bx+5,by+15,bz,'bpaint',o); set(bx-6,by+19,bz,'bpaint',o);
  }

  // ===== Papas a la francesa (de pie, grandes) =====
  const qx=2, qy=30, qz=T+1, QW=7, QD=5, QH=8;
  box(qx,qy,qz,QW,QD,QH,'fryBox',8);
  // borde superior con picos tipo cartón
  for(let x=qx;x<qx+QW;x++) if((x-qx)%3===1) set(x,qy+QD-1,qz+QH,'fryBox',8);
  for(let y=qy;y<qy+QD;y++) if((y-qy)%2===1) set(qx+QW-1,y,qz+QH,'fryBox',8);
  // pliegues del cartón
  for(let z=qz+1;z<qz+QH-1;z++){ paint(qx+3,qy+QD-1,z,'fryBoxDk'); paint(qx+QW-1,qy+2,z,'fryBoxDk'); }
  for(let x=qx;x<qx+QW;x++) paint(x,qy+QD-1,qz,'fryBoxDk');
  // papas saliendo
  const HT=[5,8,6,9,7,5,6, 7,10,8,6,9,7,5, 6,9,11,8,10,6,7, 5,8,7,9,6,8,4, 4,6,5,7,5,6,3];
  for(let dy=0;dy<QD;dy++)for(let dx=0;dx<QW;dx++){
    const h=HT[dy*QW+dx]; if((dx+dy)%2===1 && h<6) continue;
    const top=qz+QH-3+h;
    for(let z=qz+QH; z<top; z++) set(qx+dx,qy+dy,z, ((dx+dy)%3===0)?'fryHi':'fry',8);
    set(qx+dx,qy+dy,top,'fryTip',8);
  }
  // un par sueltas en la mesa
  [[qx+QW+1,qy+1],[qx+QW+2,qy+1],[qx+QW+3,qy+2],[qx+QW+4,qy+2]].forEach(([x,y],i)=>set(x,y,qz, i===3?'fryTip':'fry',8));
  [[qx-1,qy+QD+1],[qx,qy+QD+1],[qx+1,qy+QD+2]].forEach(([x,y],i)=>set(x,y,qz, i===2?'fryTip':'fry',8));

  // ===== Cámara fotográfica (SLR) — lente hacia el frente (+y) =====
  const ax=34, ay=40, az=T+1, aw=12;
  box(ax,ay,az,aw,4,7,'camBody',4);
  // cuero texturizado en el frente
  // placa superior y franja inferior plateadas
  for(let x=ax;x<ax+aw;x++)for(let y=ay;y<ay+4;y++){ paint(x,y,az+6,'silver'); paint(x,y,az+5,'silver'); }
  for(let x=ax;x<ax+aw;x++) paint(x,ay+3,az,'silver');
  // pentaprisma
  box(ax+4,ay,az+7,4,4,2,'silver',4);
  box(ax+5,ay+1,az+9,2,2,1,'silver',4);
  for(let x=ax+4;x<ax+8;x++) paint(x,ay+3,az+7,'camBody');
  // disparador, rueda y palanca de avance
  set(ax+9,ay+1,az+7,'camBody',4); set(ax+9,ay+1,az+8,'silver',4);
  box(ax+1,ay+1,az+7,2,2,1,'camBody',4);
  set(ax+10,ay+2,az+7,'camBody',4); set(ax+11,ay+2,az+7,'camBody',4);
  // ventana del visor
  paint(ax+1,ay+3,az+5,'glass');
  // lente (eje +y)
  const lx=ax+6, lz=az+3;
  for(let y=ay+4;y<ay+8;y++)for(let x=lx-4;x<=lx+4;x++)for(let z=lz-4;z<=lz+4;z++){
    const d2=(x-lx+.5)**2+(z-lz)**2;
    const r2 = y<ay+6 ? 10.5 : 7.5;
    if(d2<=r2){
      let m = y===ay+5 ? 'silver' : 'lensRing';
      if(y===ay+7 && d2<=4.5) m='glass';
      set(x,y,z,m,4);
    }
  }
  paint(lx-1,ay+7,lz+1,'glassHi'); paint(lx,ay+7,lz+1,'glassHi');
  // luz roja de autodisparador
  paint(ax+10,ay+3,az+4, (Math.floor(t/5)%2===0)?'rec':'recOff');

  // ===== Piso desintegrándose por baldosas completas =====
  // Cada pedazo es una baldosa de la retícula (6x6). En la fila de afuera, por los
  // cuatro lados, cada baldosa se suelta (queda separada hacia afuera, a la altura
  // del piso), falta (hueco) o se queda. Las sueltas se van con el scroll.
  const DR=rng(21), TS=TILE, NT=NTILE, C=(NT-1)/2;
  const loose=[];
  for(let tx=0;tx<NT;tx++)for(let ty=0;ty<NT;ty++){
    const ring=Math.min(tx,ty,NT-1-tx,NT-1-ty);
    if(ring>1) continue;
    const cells=[];
    for(let x=tx*TS;x<tx*TS+TS;x++)for(let y=ty*TS;y<ty*TS+TS;y++) cells.push([x,y]);
    if(cells.some(([x,y])=>has(x,y,T+1))) continue;     // no romper bajo objetos
    // hacia dónde sale: lado más cercano (en las esquinas, en diagonal)
    const ax=tx-C, ay=ty-C;
    const dx=Math.abs(ax)>=Math.abs(ay)?Math.sign(ax):0, dy=Math.abs(ay)>=Math.abs(ax)?Math.sign(ay):0;
    const r=DR(), far=DR();
    const kind = ring===0 ? (r<0.55?'loose': r<0.72?'hole':'keep') : (r<0.1?'hole':'keep');
    if(kind==='keep') continue;
    const tops=cells.map(([x,y])=>get(x,y,T).m);
    cells.forEach(([x,y])=>{ for(let z=0;z<=T;z++) del(x,y,z); });
    if(kind==='loose'){
      // se corre una o dos casillas completas (+1 de aire), así nunca se montan
      const k=(TS+1)*(far<0.35?2:1);
      loose.push({tile:tx*NT+ty, cells, tops, dx, dy, k, depth:(tx+dx*k/TS)+(ty+dy*k/TS), back:dx+dy<0});
    }
  }
  // capas: las de atrás se dibujan antes del piso; las de adelante después,
  // y las más cercanas encima, para que ninguna tape a la que tiene delante
  const assign=(list,ids)=>{ list.sort((a,b)=>a.depth-b.depth); list.forEach((L,i)=>L.g=ids[Math.floor(i*ids.length/list.length)]); };
  assign(loose.filter(L=>L.back),[25,26]);
  assign(loose.filter(L=>!L.back),[20,21,22,23,24]);
  for(const L of loose){
    CT=L.tile;
    L.cells.forEach(([x,y],i)=>{
      const nx=x+L.dx*L.k, ny=y+L.dy*L.k;
      set(nx,ny,T,L.tops[i],L.g);
      for(let z=0;z<T;z++) set(nx,ny,z,z===0?'soilDk':'soil',L.g);
    });
  }
  CT=-1;
}

// ---------- Capas (una por objeto) ----------
// d = momento en que empieza a irse (0..1 del scroll), v = distancia vertical (px lógicos, negativo = sube), h = deriva horizontal
// Con el scroll el piso también se va hacia arriba (v negativo), después de los objetos.
const LAYERS = [
  { name:'sueltas atrás 1', ids:[25], d:.40, v:-320, h:-30 },
  { name:'sueltas atrás 2', ids:[26], d:.36, v:-340, h: 20 },
  { name:'piso',      ids:[0],  d:.45, v:-300, h:  0 },
  { name:'sueltas A', ids:[20], d:.32, v:-340, h: 40 },
  { name:'sueltas B', ids:[21], d:.38, v:-320, h:-30 },
  { name:'sueltas C', ids:[22], d:.42, v:-360, h: 60 },
  { name:'sueltas D', ids:[23], d:.35, v:-300, h: 10 },
  { name:'sueltas E', ids:[24], d:.40, v:-330, h:-50 },
  { name:'mac',       ids:[1],  d:.30, v:-380, h:0, obj:true },
  { name:'lata',      ids:[3],  d:.20, v:-360, h:0, obj:true },
  { name:'brocha',    ids:[9],  d:.10, v:-340, h:0, obj:true },
  { name:'teclado',   ids:[2],  d:.26, v:-340, h:0, obj:true },
  { name:'papas',     ids:[8],  d:.14, v:-360, h:0, obj:true },
  { name:'camara',    ids:[4],  d:.04, v:-380, h:0, obj:true },
];
const layerOf = {};
LAYERS.forEach((L,i)=>L.ids.forEach(id=>layerOf[id]=i));

// ---------- Montaje en el hero del home ----------
// El gráfico vive en .mk-desk dentro de .section-hero. Al cargar, los objetos
// caen con rebote; al hacer scroll fuera del hero, se van en tiempos distintos.
const root=document.querySelector('.mk-desk'); if(!root) return;
const hero=root.closest('.section-hero') || root;
const stage=root.querySelector('.mk-desk-stage');
const canv = LAYERS.map(()=>{ const c=document.createElement('canvas'); stage.appendChild(c); return c; });
const ctxs = canv.map(c=>c.getContext('2d'));
let W=0,H=0,OX=0,OY=0,SCALE=1;

function computeBounds(){
  build(0);
  let minX=1e9,maxX=-1e9,minY=1e9,maxY=-1e9;
  for(const v of V.values()){
    const sx=(v.x-v.y)*2, sy=(v.x+v.y)-v.z*2;
    minX=Math.min(minX,sx); maxX=Math.max(maxX,sx+4);
    minY=Math.min(minY,sy); maxY=Math.max(maxY,sy+4);
  }
  const pad=10;
  W=(maxX-minX)+pad*2; H=(maxY-minY)+pad*2;
  OX=-minX+pad; OY=-minY+pad;
  canv.forEach(c=>{ c.width=W; c.height=H; });
}

const OUT = pack(hex2rgb(OUTLINE));

// Entrada del piso: cada baldosa aparece en fade, del centro hacia afuera con algo de azar.
const FADE=0.35;
const APPEAR=(()=>{ const R=rng(5), c=(NTILE-1)/2, a=[];
  for(let tx=0;tx<NTILE;tx++)for(let ty=0;ty<NTILE;ty++){
    const d=Math.max(Math.abs(tx-c),Math.abs(ty-c))/c;           // 0 centro, 1 borde
    a[tx*NTILE+ty]=0.1+d*0.7+R()*0.35;
  } return a; })();
const FLOOR_DONE=0.1+0.7+0.35+FADE;   // cuando ya apareció todo el piso
function tileAlpha(tl){
  if(tl<0||REDUCED) return 1;
  const s=(performance.now()-t0)/1000;
  return Math.max(0,Math.min(1,(s-APPEAR[tl])/FADE));
}

function render(t){
  build(t);
  const N=W*H;
  const buckets = LAYERS.map(()=>[]);
  for(const v of V.values()) buckets[layerOf[v.o] ?? 0].push(v);
  buckets.forEach((list,L)=>{
    const same=(x,y,z)=>{ const w=V.get(key(x,y,z)); return !!w && (layerOf[w.o]??0)===L; };
    const col=new Uint32Array(N);
    const vis=list.filter(v=>!(same(v.x+1,v.y,v.z)&&same(v.x,v.y+1,v.z)&&same(v.x,v.y,v.z+1)) && tileAlpha(v.tl)>0);
    vis.sort((a,b)=>(a.x+a.y+a.z)-(b.x+b.y+b.z) || a.z-b.z);
    const put=(px,py,c)=>{ if(px<0||py<0||px>=W||py>=H) return; col[py*W+px]=c; };
    for(const v of vis){
      const a=tileAlpha(v.tl);
      const s0=SH[v.m], A=Math.round(a*255)<<24>>>0, f=c=>((c&0xFFFFFF)|A)>>>0;
      const s= a>=1 ? s0 : {top:f(s0.top),left:f(s0.left),right:f(s0.right),rim:f(s0.rim)};
      const sx=OX+(v.x-v.y)*2, sy=OY+(v.x+v.y)-v.z*2;
      for(let dx=0;dx<4;dx++){ put(sx+dx,sy,s.top); put(sx+dx,sy+1,s.top); }
      for(let dy=2;dy<4;dy++){ put(sx,sy+dy,s.left); put(sx+1,sy+dy,s.left); put(sx+2,sy+dy,s.right); put(sx+3,sy+dy,s.right); }
      if(!same(v.x,v.y,v.z+1)){
        if(!same(v.x,v.y+1,v.z)){ put(sx,sy+1,s.rim); put(sx+1,sy+1,s.rim); }
        if(!same(v.x+1,v.y,v.z)){ put(sx+2,sy+1,s.rim); put(sx+3,sy+1,s.rim); }
      }
    }
    // contorno de la silueta de la capa
    const out=new Uint32Array(col);
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const i=y*W+x; if(col[i]) continue;
      const n=(x>0&&col[i-1])||(x<W-1&&col[i+1])||(y>0&&col[i-W])||(y<H-1&&col[i+W]);
      if(n) out[i]=((OUT&0xFFFFFF)|(n&0xFF000000))>>>0;   // el contorno sigue el fade
    }
    ctxs[L].putImageData(new ImageData(new Uint8ClampedArray(out.buffer),W,H),0,0);
  });
}

// ---------- Parallax con el scroll ----------
const ease=t=>t<.5? 4*t*t*t : 1-Math.pow(-2*t+2,3)/2;
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const t0=performance.now();
// caída con rebote al aterrizar
function bounce(x){ const n=7.5625,d=2.75;
  if(x<1/d) return n*x*x; if(x<2/d) return n*(x-=1.5/d)*x+.75;
  if(x<2.5/d) return n*(x-=2.25/d)*x+.9375; return n*(x-=2.625/d)*x+.984375; }
// Entrada al cargar: primero el piso se arma subiendo por capas,
// luego los objetos caen encima con rebote.
const OBJ_DELAY = FLOOR_DONE - 0.15;
function introK(L){
  if(!L.obj) return 0;                      // el piso no se mueve: entra con fade por baldosa
  const s=(performance.now()-t0)/1000;
  const t = s - OBJ_DELAY - (0.35 - L.d)*1.4;   // objetos, escalonados
  return 1-bounce(Math.min(1,Math.max(0,t/0.8)));
}
function onScroll(){
  if(REDUCED) return;
  // progreso: 0 = hero arriba del todo, 1 = el hero ya salió de pantalla
  const r=hero.getBoundingClientRect();
  const p=Math.min(1,Math.max(0,-r.top/Math.max(1,r.height*0.9)));
  LAYERS.forEach((L,i)=>{
    const ki=introK(L), ks=ease(Math.min(1,Math.max(0,(p-L.d)/(1-L.d)*1.6)));
    const k=Math.max(ki,ks);
    const dy=L.v*k*SCALE, dx=L.h*k*SCALE;
    canv[i].style.transform=`translate(${dx}px,${dy}px)`;
    canv[i].style.opacity = String(1 - Math.max(0,(k-.8)/.2));
  });
}
addEventListener('scroll',onScroll,{passive:true});

// ---------- Escala según el ancho del contenedor ----------
// Escala que da pixeles enteros en la pantalla (en retina 2x también sirve
// la media escala), así el gráfico usa casi todo el ancho sin verse borroso.
function fit(){
  const raw=root.clientWidth/W, dpr=devicePixelRatio||1;
  // si no llega a 2x (teléfono en pantalla normal), usa la fracción exacta
  SCALE = raw*dpr<2 ? raw : Math.floor(raw*dpr+0.1)/dpr;
  const w=Math.round(W*SCALE), h=Math.round(H*SCALE);
  stage.style.width=w+'px'; stage.style.height=h+'px';
  canv.forEach(c=>{ c.style.width=w+'px'; c.style.height=h+'px'; });
  onScroll();
}
computeBounds(); fit();
new ResizeObserver(fit).observe(root);

// ---------- Loop: solo anima cuando el hero está en pantalla ----------
let tick=0, last=0, onScreen=true;
new IntersectionObserver(([e])=>{ onScreen=e.isIntersecting; }).observe(root);
function loop(ts){
  const intro = ts-t0 < FLOOR_DONE*1000+100;
  if(onScreen && (ts-last>90 || (intro && ts-last>33))){ if(ts-last>90) tick++; last=ts; render(tick); }
  if(ts-t0<4000) onScroll();
  requestAnimationFrame(loop);
}
render(0);
if(!REDUCED) requestAnimationFrame(loop);
})();
