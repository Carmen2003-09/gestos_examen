// ==================== Elementos UI ====================
const video  = document.getElementById('video');
const canvas = document.getElementById('canvas');
const ctx    = canvas.getContext('2d');

const $cCejas = document.getElementById('contadorCejas');
const $cOjos  = document.getElementById('contadorOjos');
const $cBoca  = document.getElementById('contadorBoca');
const tablaRegistros = document.getElementById('tablaRegistros');

const btnLast5 = document.getElementById("btnLast5");
const btnProm  = document.getElementById("btnPromedios");
const tablaExtra = document.getElementById("tablaExtraContainer");

// ==================== API LOCAL ====================
const BASE_API = "http://127.0.0.1:5000/api";
const api = {
  ojos:  (estatus)=> fetch(`${BASE_API}/ojos`,  { method:"POST", headers:{'Content-Type':'application/json'}, body:JSON.stringify({estatus}) }),
  cejas: (estatus)=> fetch(`${BASE_API}/cejas`, { method:"POST", headers:{'Content-Type':'application/json'}, body:JSON.stringify({estatus}) }),
  boca:  (estatus)=> fetch(`${BASE_API}/boca`,  { method:"POST", headers:{'Content-Type':'application/json'}, body:JSON.stringify({estatus}) }),
  last: {
    ojos: ()=> fetch(`${BASE_API}/ojos/last`).then(r=>r.json()),
    cejas:()=> fetch(`${BASE_API}/cejas/last`).then(r=>r.json()),
    boca: ()=> fetch(`${BASE_API}/boca/last`).then(r=>r.json())
  },
  last5: {
    ojos: ()=> fetch(`${BASE_API}/ojos/last5`).then(r=>r.json()),
    cejas:()=> fetch(`${BASE_API}/cejas/last5`).then(r=>r.json()),
    boca: ()=> fetch(`${BASE_API}/boca/last5`).then(r=>r.json())
  },
  avg: {
    ojos: ()=> fetch(`${BASE_API}/ojos/avg-today`).then(r=>r.json()),
    cejas:()=> fetch(`${BASE_API}/cejas/avg-today`).then(r=>r.json()),
    boca: ()=> fetch(`${BASE_API}/boca/avg-today`).then(r=>r.json())
  }
};

// ==================== Estados de contadores ====================
let contadorCejas = 0, contadorOjos = 0, contadorBoca = 0;
let ojosCerrados = false;
let bocaAbierta  = false;
let browState    = "LOW";
let browBaseline = null;
let browNormPrev = null;
let highStartTs  = 0;

let contadorTabla = 1;

// ==================== Umbrales ====================
const UMBRAL_EAR  = 0.25;
const UMBRAL_MAR  = 0.35;
const EAR_CLOSE   = UMBRAL_EAR - 0.02;
const EAR_OPEN    = UMBRAL_EAR + 0.02;
const MAR_OPEN    = UMBRAL_MAR + 0.03;
const MAR_CLOSE   = UMBRAL_MAR - 0.03;

const BROW_DELTA_UP    = 0.024;
const BROW_DELTA_DOWN  = 0.012;
const BROW_MIN_HIGH_MS = 120;

// ==================== Geometría ====================
const dist = (a,b)=>Math.hypot(a.x-b.x, a.y-b.y);
function EAR(p1,p2,p3,p4,p5,p6){ return (dist(p2,p6)+dist(p3,p5)) / (2*dist(p1,p4)); }
function MAR(pLeft,pRight,pUp,pDown){ return dist(pUp,pDown) / dist(pLeft,pRight); }
const smooth = (prev,v,k=0.5)=> (prev==null ? v : prev*k + v*(1-k));

// ==================== Índices MediaPipe ====================
const RE = { p1:33, p2:160, p3:158, p4:133, p5:153, p6:144 };
const LE = { p1:362, p2:385, p3:387, p4:263, p5:373, p6:380 };
const MOUTH = { left:78, right:308, up:13, down:14 };
const BROWS = { left:105, right:334 };
const FACE_Y = { top:10, bottom:152 };

// ==================== Tabla ====================
function agregarRegistro(gesto, estatus, fecha){
  const fila = `
    <tr>
      <td>${contadorTabla++}</td>
      <td>${gesto}</td>
      <td>${estatus}</td>
      <td><small>${fecha}</small></td>
    </tr>`;
  if(tablaRegistros.querySelector("td.text-muted")){
    tablaRegistros.innerHTML=fila;
  } else {
    tablaRegistros.insertAdjacentHTML("afterbegin",fila); // 👈 ahora de arriba hacia abajo
  }
}

function postAndRow(kind, estatus, gestoLabel, estatusLabel){
  api[kind](estatus)
    .then(()=> api.last[kind]())
    .then(res => { if(res) agregarRegistro(gestoLabel, estatusLabel, res.fecha_hora); })
    .catch(console.error);
}

async function initRegistros(){
  try{
    const [ojos, cejas, boca] = await Promise.all([api.last.ojos(), api.last.cejas(), api.last.boca()]);
    if(ojos) agregarRegistro("Ojos",  ojos.estatus==1?"Cerrados":"Abiertos", ojos.fecha_hora);
    if(cejas) agregarRegistro("Cejas", cejas.estatus==1?"Levantadas":"Neutras", cejas.fecha_hora);
    if(boca) agregarRegistro("Boca",  boca.estatus==1?"Abierta":"Cerrada",  boca.fecha_hora);
  }catch(e){ console.error(e); }
}

// ==================== Cámara ====================
async function initCamera(){
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 } });
    video.srcObject = stream;
    await video.play();
  } catch(e){
    console.error("Error iniciando cámara:", e);
  }
}

// ==================== Dibujo ====================
function drawFrame(image){
  if (!image) return;
  if (canvas.width !== image.width || canvas.height !== image.height) {
    canvas.width  = image.width;
    canvas.height = image.height;
  }
  ctx.save();
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.translate(canvas.width,0); ctx.scale(-1,1);
  ctx.drawImage(image,0,0,canvas.width,canvas.height);
  ctx.restore();
}

// ==================== Procesamiento ====================
function onLandmarks(landmarks){
  const lm = landmarks[0]; if (!lm) return;
  const p = (i)=>({x: lm[i].x*canvas.width, y: lm[i].y*canvas.height});

  // -------- OJOS --------
  const earR = EAR(p(RE.p1),p(RE.p2),p(RE.p3),p(RE.p4),p(RE.p5),p(RE.p6));
  const earL = EAR(p(LE.p1),p(LE.p2),p(LE.p3),p(LE.p4),p(LE.p5),p(LE.p6));
  const ear  = (earR+earL)/2;

  if (!ojosCerrados && ear < EAR_CLOSE){
    ojosCerrados = true;
    postAndRow('ojos', 1, "Ojos", "Cerrados");
  } else if (ojosCerrados && ear > EAR_OPEN){
    ojosCerrados = false;
    contadorOjos++; $cOjos.textContent = contadorOjos;
    postAndRow('ojos', 0, "Ojos", "Abiertos");
  }

  // -------- BOCA --------
  const mar = MAR(p(MOUTH.left),p(MOUTH.right),p(MOUTH.up),p(MOUTH.down));
  if (!bocaAbierta && mar > MAR_OPEN){
    bocaAbierta = true;
    postAndRow('boca', 1, "Boca", "Abierta");
  } else if (bocaAbierta && mar < MAR_CLOSE){
    bocaAbierta = false;
    contadorBoca++; $cBoca.textContent = contadorBoca;
    postAndRow('boca', 0, "Boca", "Cerrada");
  }

  // -------- CEJAS --------
  const eyeCL = {x:(p(LE.p1).x+p(LE.p4).x)/2, y:(p(LE.p1).y+p(LE.p4).y)/2};
  const eyeCR = {x:(p(RE.p1).x+p(RE.p4).x)/2, y:(p(RE.p1).y+p(RE.p4).y)/2};
  const dL = Math.max(0, eyeCL.y - p(BROWS.left).y);
  const dR = Math.max(0, eyeCR.y - p(BROWS.right).y);
  const faceH = Math.max(1, p(FACE_Y.bottom).y - p(FACE_Y.top).y);
  let browNorm = ((dL+dR)/2) / faceH;

  browNorm = smooth(browNormPrev, browNorm, 0.5);
  browNormPrev = browNorm;

  if (browBaseline == null) browBaseline = browNorm;
  else if (browState === "LOW") browBaseline = browBaseline*0.9 + browNorm*0.1;

  const upThr   = browBaseline + BROW_DELTA_UP;
  const downThr = browBaseline + BROW_DELTA_DOWN;
  const now = performance.now();

  if (browState === "LOW" && browNorm > upThr){
    browState = "HIGH"; highStartTs = now;
    postAndRow('cejas', 1, "Cejas", "Levantadas");
  } else if (browState === "HIGH" && (now - highStartTs) >= BROW_MIN_HIGH_MS && browNorm < downThr){
    browState = "LOW";
    contadorCejas++; $cCejas.textContent = contadorCejas;
    postAndRow('cejas', 0, "Cejas", "Neutras");
  }
}

// ==================== MediaPipe ====================
async function startFaceMesh(){
  await initRegistros();

  const faceMesh=new FaceMesh({
    locateFile:(f)=>`https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh@0.4/${f}`
  });
  faceMesh.setOptions({ maxNumFaces:1, refineLandmarks:true, minDetectionConfidence:0.5, minTrackingConfidence:0.5 });

  faceMesh.onResults((results)=>{
    drawFrame(results.image);
    const lms=results.multiFaceLandmarks||[];
    if (lms.length) onLandmarks(lms);
  });

  async function frameLoop(){
    await faceMesh.send({image: video});
    requestAnimationFrame(frameLoop);
  }
  frameLoop();
}

// ==================== Inicio ====================
(async()=>{
  await initCamera();
  await startFaceMesh();
})();

// ==================== Botones ====================
btnLast5.addEventListener("click", async ()=>{
  tablaExtra.classList.remove("d-none");
  tablaExtra.innerHTML = "<p class='text-center text-muted'>Cargando...</p>";
  try {
    const [ojos, cejas, boca] = await Promise.all([api.last5.ojos(), api.last5.cejas(), api.last5.boca()]);
    tablaExtra.innerHTML = `
      <div class="card mb-3"><div class="card-body"><h6>👀 Últimos 5 Ojos</h6>${crearTabla(ojos)}</div></div>
      <div class="card mb-3"><div class="card-body"><h6>😏 Últimos 5 Cejas</h6>${crearTabla(cejas)}</div></div>
      <div class="card"><div class="card-body"><h6>👄 Últimos 5 Boca</h6>${crearTabla(boca)}</div></div>
    `;
  } catch(e){ tablaExtra.innerHTML="<p class='text-danger'>Error cargando datos</p>"; }
});

btnProm.addEventListener("click", async ()=>{
  tablaExtra.classList.remove("d-none");
  tablaExtra.innerHTML = "<p class='text-center text-muted'>Cargando...</p>";
  try {
    const [ojos, cejas, boca] = await Promise.all([api.avg.ojos(), api.avg.cejas(), api.avg.boca()]);
    tablaExtra.innerHTML = `
      <div class="card mb-3"><div class="card-body"><h6>👀 Promedio Ojos Hoy</h6><p>${Number(ojos.promedio||0).toFixed(3)}</p></div></div>
      <div class="card mb-3"><div class="card-body"><h6>😏 Promedio Cejas Hoy</h6><p>${Number(cejas.promedio||0).toFixed(3)}</p></div></div>
      <div class="card"><div class="card-body"><h6>👄 Promedio Boca Hoy</h6><p>${Number(boca.promedio||0).toFixed(3)}</p></div></div>
    `;
  } catch(e){ tablaExtra.innerHTML="<p class='text-danger'>Error cargando datos</p>"; }
});

// ==================== Helper ====================
function crearTabla(datos){
  if(!datos.length) return "<p class='text-muted'>Sin registros</p>";
  let rows = datos.map(r=>`
    <tr><td>${r.estatus==1?"Activo":"Inactivo"}</td><td><small>${r.fecha_hora}</small></td></tr>
  `).join("");
  return `<table class="table table-sm table-striped text-center"><thead><tr><th>Estatus</th><th>Fecha/Hora</th></tr></thead><tbody>${rows}</tbody></table>`;
}
