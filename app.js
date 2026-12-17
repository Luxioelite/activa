(() => {
"use strict";
const DAYS=["Lunes","Martes","Miércoles","Jueves","Viernes","Sábado","Domingo"];
const SHORT=["LUN","MAR","MIÉ","JUE","VIE","SÁB","DOM"];
const CATEGORIES=["Todas","Física","Intelectual","Creativa","Entorno","Bienestar"];
const DEFAULT=[
["Caminata","Física","Caminar al aire libre a ritmo cómodo, prestando atención al entorno."],
["Movilidad y estiramientos","Física","Movimientos suaves de articulaciones y estiramientos cómodos, sin forzar."],
["Yoga suave","Física","Secuencia breve de posturas sencillas y respiración fluida."],
["Baile libre","Física","Poner música y moverse libremente durante veinte minutos."],
["Bicicleta","Física","Paseo tranquilo en bicicleta, en un recorrido seguro y conocido."],
["Lectura","Intelectual","Leer un capítulo o unas páginas de un libro elegido."],
["Práctica de idioma","Intelectual","Repasar vocabulario, escuchar un diálogo o practicar expresiones de un idioma."],
["Escritura o diario","Intelectual","Escribir libremente ideas, preguntas o una breve reflexión."],
["Juegos mentales","Intelectual","Resolver sudoku, crucigramas, rompecabezas o retos de lógica."],
["Microaprendizaje","Intelectual","Estudiar un concepto concreto mediante una lección, artículo o vídeo breve."],
["Dibujo de observación","Creativa","Dibujar un objeto cercano atendiendo a sus formas, proporciones y detalles."],
["Collage","Creativa","Componer una imagen con recortes, texturas, formas o imágenes propias."],
["Experimentación 3D","Creativa","Crear una pequeña forma, composición o prueba en una herramienta 3D."],
["Práctica musical","Creativa","Escuchar con atención, practicar un instrumento o explorar ritmos."],
["Ordenar el espacio","Entorno","Dedicar veinte minutos a despejar y organizar una zona concreta."],
["Cuidado de plantas","Entorno","Revisar las plantas, retirar hojas secas y atender sus necesidades."],
["Planificación del día","Entorno","Revisar compromisos y elegir las tres prioridades realistas del día."],
["Desayuno consciente","Bienestar","Desayunar sin pantallas, prestando atención al momento y al ritmo."],
["Respiración o meditación","Bienestar","Realizar una práctica breve y cómoda de respiración o atención plena."],
["Fotografía de observación","Bienestar","Buscar y fotografiar un detalle interesante de la luz, las formas o el entorno."]
].map((x,i)=>({id:"base-"+i,name:x[0],category:x[1],description:x[2]}));
const KEY="activa-v4";
const $=s=>document.querySelector(s);
const safeRead=()=>{try{return JSON.parse(localStorage.getItem(KEY)||"null")}catch{return null}};
function dateKey(d=new Date()){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`}
function fresh(){return{activities:DEFAULT,plans:Array.from({length:7},()=>[null,null,null]),datePlans:{},reflections:{},history:[],reflectionEntries:[]}}
let state=safeRead()||fresh();
if(!Array.isArray(state.activities)||!Array.isArray(state.plans))state=fresh();
state.plans=Array.from({length:7},(_,i)=>Array.isArray(state.plans?.[i])?[...state.plans[i],null,null,null].slice(0,3):[null,null,null]);
state.datePlans=state.datePlans&&typeof state.datePlans==="object"?state.datePlans:{};
// Conserva las selecciones semanales anteriores al migrarlas a las fechas de esta semana.
if(!Object.keys(state.datePlans).length){const now=new Date(),monday=new Date(now);monday.setDate(now.getDate()-(now.getDay()+6)%7);state.plans.forEach((ids,i)=>{const d=new Date(monday);d.setDate(monday.getDate()+i);state.datePlans[dateKey(d)]=ids.slice()});if(!state.plans.some(x=>x.some(Boolean))){const d=new Date(monday);state.datePlans[dateKey(d)]=["base-1","base-8","base-16"]}}
state.reflections=state.reflections||{};
state.history=Array.isArray(state.history)?state.history:[];
state.reflectionEntries=Array.isArray(state.reflectionEntries)?state.reflectionEntries:[];
let selectedDate=dateKey(),filter="Todas",toastTimer=null;
function currentPlan(){if(!Array.isArray(state.datePlans[selectedDate]))state.datePlans[selectedDate]=[null,null,null];return state.datePlans[selectedDate]}
function weekdayName(date){const d=new Date(date+"T12:00:00");return DAYS[(d.getDay()+6)%7]}
function shiftDate(amount){const d=new Date(selectedDate+"T12:00:00");d.setDate(d.getDate()+amount);selectedDate=dateKey(d);renderAll()}
let timer={running:false,remaining:1200,index:0,interval:null};
function save(){try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){notify("No se pudo guardar en este navegador.")}}
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function getActivity(id){return state.activities.find(a=>a.id===id)}
function notify(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("show"),2300)}
function init(){
  renderAll();
  document.addEventListener("click",handleClick);
  $("#start-routine").addEventListener("click",startRoutine);
  $("#add-activity").addEventListener("click",()=>$("#activity-dialog").showModal());
  $("#save-reflection").addEventListener("click",saveReflection);
  $("#export-history").addEventListener("click",exportHistory);
  $("#plan-date").addEventListener("change",e=>{if(e.target.value){selectedDate=e.target.value;renderAll()}});
  $("#today-date").addEventListener("click",()=>{selectedDate=dateKey();renderAll()});
  $("#clear-selection").addEventListener("click",()=>{state.datePlans[selectedDate]=[null,null,null];save();renderAll()});
  $("#play-timer").addEventListener("click",toggleTimer);
  $("#activity-form").addEventListener("submit",addActivity);
  $("#reflection").addEventListener("input",()=>$("#saved-note").textContent="Cambios sin guardar");
  $("#install-btn").addEventListener("click",installApp);
  window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();window.installPrompt=e;$("#install-btn").hidden=false});
  registerSW();
}
function renderAll(){renderDatePicker();renderWeekStrip();renderSlots();renderFilters();renderActivities();loadReflection();renderHistory()}
function renderDatePicker(){const input=$("#plan-date");input.value=selectedDate;input.setAttribute("aria-label","Seleccionar fecha para planificar actividades")}
function renderWeekStrip(){const d=new Date(selectedDate+"T12:00:00"),monday=new Date(d);monday.setDate(d.getDate()-(d.getDay()+6)%7);const names=["L","M","X","J","V","S","D"];$("#week-strip").innerHTML=names.map((n,i)=>{const x=new Date(monday);x.setDate(monday.getDate()+i);const key=dateKey(x),count=(state.datePlans[key]||[]).filter(Boolean).length;return `<button type="button" class="week-day ${key===selectedDate?"active":""}" data-action="select-date" data-date="${key}"><span>${n}</span><strong>${x.getDate()}</strong><i class="${count===3?"planned":""}"></i></button>`}).join("")}
function renderSlots(){
  const ids=currentPlan();
  $("#routine-slots").innerHTML=ids.map((id,i)=>{const a=id&&getActivity(id);return `<article class="routine-card ${a?"filled":""}">
    <div class="routine-card-top"><span>BLOQUE 0${i+1} · 20 MIN</span><span class="routine-card-number">0${i+1}</span></div>
    ${a?`<div><h3>${esc(a.name)}</h3><small>${esc(a.category)}</small></div><button type="button" class="remove-slot" data-action="remove-slot" data-slot="${i}">Quitar ×</button>`:`<p class="empty-slot">Elige una actividad abajo</p>`}
  </article>`}).join("");
  const selected=ids.filter(Boolean).length;
  const count=selected*20;
  $("#selected-count").textContent=`${selected} / 3 seleccionadas`;
  $("#progress-bar").style.width=(count/60*100)+"%";
  $("#start-routine").disabled=ids.filter(Boolean).length!==3;
  $("#start-routine").style.opacity=$("#start-routine").disabled?".5":"1";
  $("#routine-status").textContent=selected===3?"Rutina completa: 60 minutos listos.":`Has seleccionado ${selected} de 3 actividades.`;
}
function renderFilters(){
  $("#filters").innerHTML=CATEGORIES.map(c=>`<button type="button" class="filter ${filter===c?"active":""}" data-action="filter" data-filter="${c}">${c}</button>`).join("");
}
function renderActivities(){
  const chosen=currentPlan().filter(Boolean);
  const items=state.activities.filter(a=>filter==="Todas"||a.category===filter);
  $("#activity-grid").innerHTML=items.map(a=>{
    const selected=chosen.includes(a.id),full=chosen.length===3&&!selected;
    return `<button type="button" class="activity-card ${selected?"selected":""} ${full?"disabled":""}" data-action="activity" data-id="${esc(a.id)}" ${full?"disabled":""}>
      <span class="card-top"><span><i class="category-dot"></i>${esc(a.category)}</span><span>20 MIN</span></span>
      <span class="card-title">${esc(a.name)}</span><span class="card-desc">${esc(a.description||"Actividad personalizada.")}</span>
      <span class="card-bottom"><span>${selected?"✓ EN TU RUTINA":full?"RUTINA COMPLETA":"+ AÑADIR"}</span><span>${selected?"−":"＋"}</span></span>
    </button>`;
  }).join("");
}
function loadReflection(){const key=selectedDate;const entry=state.reflectionEntries.find(x=>x.key===key);$("#reflection").value=entry?.text??"";$("#saved-note").textContent="Se guarda en este dispositivo.";renderReflectionArchive()}
function renderReflectionArchive(){
  const entries=[...state.reflectionEntries].sort((a,b)=>b.date.localeCompare(a.date));
  const legacy=[];
  const all=[...entries,...legacy];
  $("#reflection-list").innerHTML=all.length?all.slice(0,20).map(x=>`<article class="reflection-entry"><div><strong>${x.date?new Date(x.date+"T12:00:00").toLocaleDateString("es-ES",{day:"numeric",month:"long",year:"numeric"}):"Nota anterior"} · ${esc(x.day)}</strong><p>${esc(x.text)}</p></div></article>`).join(""):'<p class="history-empty">Todavía no has guardado ninguna reflexión.</p>';
}

function toggleActivity(id){
  const ids=currentPlan(),idx=ids.indexOf(id);
  if(idx>=0)ids[idx]=null;
  else{const empty=ids.indexOf(null);if(empty<0){notify("Tu rutina ya tiene tres actividades.");return}ids[empty]=id}
  save();renderSlots();renderActivities();
}
function handleClick(e){
  const b=e.target.closest("[data-action]");if(!b)return;
  const action=b.dataset.action;
  if(action==="prev-date")shiftDate(-1);
  if(action==="next-date")shiftDate(1);
  if(action==="select-date"){selectedDate=b.dataset.date;renderAll()}
  if(action==="filter"){filter=b.dataset.filter;renderFilters();renderActivities()}
  if(action==="activity")toggleActivity(b.dataset.id);
  if(action==="remove-slot"){currentPlan()[Number(b.dataset.slot)]=null;save();renderSlots();renderActivities()}
  if(action==="close-timer")closeTimer();
  if(action==="reset-timer")resetTimer();
  if(action==="next-timer")nextTimer();
  if(action==="complete-block")completeCurrentBlock();
  if(action==="close-dialog")$("#activity-dialog").close();
}
function addActivity(e){
  e.preventDefault();
  const name=$("#new-name").value.trim();if(!name){notify("Escribe un nombre para la actividad.");return}
  state.activities.push({id:"custom-"+Date.now(),name,category:$("#new-category").value,description:$("#new-description").value.trim()});
  save();$("#activity-form").reset();$("#activity-dialog").close();filter="Todas";renderFilters();renderActivities();notify("Actividad añadida a tu biblioteca.");
}
function startRoutine(){
  if(currentPlan().filter(Boolean).length!==3){notify("Selecciona tres actividades para empezar.");return}
  clearInterval(timer.interval);timer.running=false;timer.index=0;timer.remaining=1200;$("#timer-panel").hidden=false;showTimer();$("#timer-panel").scrollIntoView({behavior:"smooth",block:"center"});toggleTimer();
}
function showTimer(){
  const a=getActivity(currentPlan()[timer.index]);
  $("#timer-step").textContent=`BLOQUE ${timer.index+1} DE 3`;
  $("#timer-activity").textContent=a?.name||"Tu actividad";
  $("#timer-description").textContent=a?.description||"Veinte minutos para ti.";
  updateClock();
  $("#play-timer").innerHTML=(timer.running?"Pausar":"Empezar")+" <span>"+(timer.running?"Ⅱ":"▶")+"</span>";
}
function updateClock(){const m=Math.floor(timer.remaining/60),s=timer.remaining%60;$("#timer-clock").textContent=`${String(m).padStart(2,"0")}:${String(s).padStart(2,"0")}`}
function toggleTimer(){
  if(timer.running){clearInterval(timer.interval);timer.running=false;showTimer();return}
  if(timer.remaining<=0)timer.remaining=1200;
  timer.running=true;showTimer();
  timer.interval=setInterval(()=>{
    timer.remaining--;updateClock();
    if(timer.remaining<=0){clearInterval(timer.interval);timer.running=false;recordCurrentActivity();showTimer();notify(timer.index===2?"¡Has completado y registrado tus 60 minutos!":"Bloque terminado y registrado. Pasa al siguiente cuando quieras.")}
  },1000);
}
function resetTimer(){clearInterval(timer.interval);timer.running=false;timer.remaining=1200;showTimer()}
function nextTimer(){clearInterval(timer.interval);timer.running=false;if(timer.index<2){timer.index++;timer.remaining=1200;showTimer()}else{timer.index=0;timer.remaining=1200;showTimer();notify("Rutina terminada. ¡Buen trabajo!")}}
function todayKey(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`}
function recordCurrentActivity(){
  const id=currentPlan()[timer.index],a=getActivity(id);if(!a)return;
  const date=selectedDate;
  const exists=state.history.some(x=>x.date===date&&x.block===timer.index&&x.activityId===id);
  if(!exists)state.history.push({date,day:weekdayName(date),block:timer.index,activityId:id,name:a.name,category:a.category,minutes:20});
  save();renderHistory();
}
function completeCurrentBlock(){
  clearInterval(timer.interval);timer.running=false;recordCurrentActivity();
  if(timer.index<2){timer.index++;timer.remaining=1200;showTimer();notify("Actividad registrada. Continúa con el siguiente bloque.")}
  else{timer.remaining=0;showTimer();notify("¡Has completado y registrado tus 60 minutos!")}
}
function renderHistory(){
  const list=[...state.history].sort((a,b)=>b.date.localeCompare(a.date)||a.block-b.block);
  const dates=new Set(list.map(x=>x.date));const mins=list.reduce((n,x)=>n+(x.minutes||20),0);
  $("#history-summary").innerHTML=`<div><strong>${dates.size}</strong><span>días activos</span></div><div><strong>${list.length}</strong><span>actividades realizadas</span></div><div><strong>${mins}</strong><span>minutos registrados</span></div>`;
  const counts=Object.fromEntries(CATEGORIES.slice(1).map(c=>[c,list.filter(x=>x.category===c).length]));const max=Math.max(1,...Object.values(counts));
  $("#category-stats").innerHTML=Object.entries(counts).map(([name,n])=>`<div class="category-stat"><span>${name}</span><div class="category-track"><i style="width:${n/max*100}%"></i></div><strong>${n}</strong></div>`).join("");
  if(!list.length){$("#history-list").innerHTML='<p class="history-empty">Todavía no hay actividades registradas. Inicia tu rutina y marca cada bloque como realizado al terminarlo.</p>';return}
  const groups={};list.forEach(x=>(groups[x.date]??=[]).push(x));
  $("#history-list").innerHTML=Object.entries(groups).slice(0,30).map(([date,items])=>`<div class="history-day"><div class="history-date">${new Date(date+"T12:00:00").toLocaleDateString("es-ES",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}</div>${items.map(x=>`<div class="history-item"><span class="history-check">✓</span><span><strong>${esc(x.name)}</strong><small>${esc(x.category)} · Bloque ${x.block+1}</small></span><em>${x.minutes} min</em></div>`).join("")}</div>`).join("");
}
function exportHistory(){
  if(!state.history.length){notify("Todavía no hay registros para exportar.");return}
  const rows=[["Fecha","Día","Bloque","Actividad","Categoría","Minutos"],...state.history.map(x=>[x.date,x.day,x.block+1,x.name,x.category,x.minutes||20])];
  const csv=rows.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\n");
  const blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="activa-progreso.csv";a.click();URL.revokeObjectURL(url);
}
function closeTimer(){clearInterval(timer.interval);timer.running=false;$("#timer-panel").hidden=true}
function saveReflection(){const text=$("#reflection").value.trim();if(!text){notify("Escribe una reflexión antes de guardarla.");return}const date=selectedDate,key=date;const entry={key,date,day:weekdayName(date),text};const i=state.reflectionEntries.findIndex(x=>x.key===key);if(i>=0)state.reflectionEntries[i]=entry;else state.reflectionEntries.push(entry);save();renderReflectionArchive();$("#saved-note").textContent="Nota guardada ✓";notify("Reflexión guardada en tu diario.")}
async function installApp(){if(!window.installPrompt){notify("Para instalar: usa el menú del navegador y elige «Instalar aplicación».");return}window.installPrompt.prompt();await window.installPrompt.userChoice;window.installPrompt=null;$("#install-btn").hidden=true}
async function registerSW(){if("serviceWorker"in navigator&&location.protocol.startsWith("http")){try{await navigator.serviceWorker.register("./service-worker.js")}catch(e){console.warn("SW",e)}}}
window.addEventListener("error",e=>{console.error(e.error||e.message);notify("Ha ocurrido un error. Recarga la página para continuar.")});
document.addEventListener("DOMContentLoaded",init);
})();