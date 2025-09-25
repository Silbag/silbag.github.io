const LS_KEY = "ristoDiary.v1";
const $ = (q) => document.querySelector(q);
const today = () => new Date().toISOString().slice(0,10);
const uid = () => crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);

const EMPTY = {
  id: "",
  date: today(),
  name: "",
  address: "",
  phone: "",
  price: "",
  tags: "",
  rating: 0,
  review: "",
  images: [],
  receipt: [],
  businessCard: [],
};

let entries = [];
let draft = {...EMPTY, id: uid()};

function readLS(){ try { return JSON.parse(localStorage.getItem(LS_KEY)) || []; } catch { return []; } }
function writeLS(data){ try { localStorage.setItem(LS_KEY, JSON.stringify(data)); } catch {} }

function setRating(value){
  draft.rating = value;
  $("#ratingValue").textContent = `${value}/10`;
  renderStars(value);
}
function renderStars(value){
  const r = $("#rating");
  r.innerHTML = "";
  for(let i=1;i<=10;i++){
    const s = document.createElement("span");
    s.className = "star" + (i<=value ? " active":"");
    s.textContent = "★";
    s.title = `Set ${i}/10`;
    s.onclick = ()=> setRating(i);
    r.appendChild(s);
  }
}

async function filesToDataURL(files){
  const arr = [];
  for (const f of files){
    arr.push(await new Promise((res,rej)=>{
      const reader = new FileReader();
      reader.onload = ()=> res(reader.result);
      reader.onerror = rej;
      reader.readAsDataURL(f);
    }));
  }
  return arr;
}

function resetDraft(){
  draft = {...EMPTY, id: uid(), date: today()};
  $("#date").value = draft.date;
  $("#price").value = "";
  $("#name").value = "";
  $("#phone").value = "";
  $("#address").value = "";
  $("#tags").value = "";
  $("#review").value = "";
  setRating(0);
  $("#bcInput").value = "";
  $("#rcInput").value = "";
  $("#imgInput").value = "";
}

function saveDraft(){
  draft.date = $("#date").value || draft.date;
  draft.price = $("#price").value.trim();
  draft.name = $("#name").value.trim();
  draft.phone = $("#phone").value.trim();
  draft.address = $("#address").value.trim();
  draft.tags = $("#tags").value.trim();
  draft.review = $("#review").value.trim();
  const idx = entries.findIndex(e => e.id === draft.id);
  if (idx >= 0) entries[idx] = draft;
  else entries.unshift(draft);
  writeLS(entries);
  renderList();
}

function deleteEntry(id){
  entries = entries.filter(e => e.id !== id);
  writeLS(entries);
  renderList();
}

function editEntry(e){
  draft = JSON.parse(JSON.stringify(e));
  $("#date").value = draft.date;
  $("#price").value = draft.price;
  $("#name").value = draft.name;
  $("#phone").value = draft.phone;
  $("#address").value = draft.address;
  $("#tags").value = draft.tags;
  $("#review").value = draft.review;
  setRating(draft.rating || 0);
  window.scrollTo({top:0, behavior:"smooth"});
}

function viewAttachment(src, label){
  if (src.startsWith("data:application/pdf")) {
    const blob = b64ToBlob(src);
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank");
  } else {
    const w = window.open();
    w.document.write(`<img style="max-width:100%;height:auto" src="${src}" alt="${label}"/>`);
  }
}
function b64ToBlob(dataUrl){
  const arr = dataUrl.split(',');
  const mime = arr[0].match(/:(.*?);/)[1];
  const bstr = atob(arr[1]);
  let n = bstr.length; const u8 = new Uint8Array(n);
  while(n--) u8[n] = bstr.charCodeAt(n);
  return new Blob([u8], {type:mime});
}

function renderList(){
  const q = $("#search").value.trim().toLowerCase();
  const minRating = Number($("#ratingFilter").value || 0);
  const sortKey = $("#sortKey").value;
  let list = [...entries];
  if (q) list = list.filter(e =>
    (e.name||"").toLowerCase().includes(q) ||
    (e.address||"").toLowerCase().includes(q) ||
    (e.tags||"").toLowerCase().includes(q) ||
    (e.review||"").toLowerCase().includes(q)
  );
  if (minRating>0) list = list.filter(e => (e.rating||0) >= minRating);
  switch (sortKey){
    case "dateAsc": list.sort((a,b)=> (a.date||"").localeCompare(b.date||"")); break;
    case "ratingDesc": list.sort((a,b)=> (b.rating||0)-(a.rating||0)); break;
    case "nameAsc": list.sort((a,b)=> (a.name||"").localeCompare(b.name||"")); break;
    default: list.sort((a,b)=> (b.date||"").localeCompare(a.date||""));
  }
  const mount = $("#list");
  mount.innerHTML = "";
  if (list.length===0){
    const none = document.createElement("div");
    none.className = "small";
    none.textContent = "Nessun elemento. Aggiungi la prima recensione con 'Salva'.";
    mount.appendChild(none);
    return;
  }
  for (const e of list){
    const card = document.createElement("div");
    card.className = "card";
    const head = document.createElement("div");
    head.className = "entry-head";
    const title = document.createElement("div");
    title.innerHTML = `<strong>${e.name || "(Senza nome)"}</strong> <span class="small" style="margin-left:6px;">${e.date||""}</span>`;
    const actions = document.createElement("div");
    const editBtn = document.createElement("button");
    editBtn.className = "btn"; editBtn.textContent = "Modifica";
    editBtn.onclick = () => editEntry(e);
    const delBtn = document.createElement("button");
    delBtn.className = "btn"; delBtn.textContent = "Elimina";
    delBtn.onclick = () => { if (confirm("Eliminare questa scheda?")) deleteEntry(e.id); };
    actions.append(editBtn, delBtn);
    head.append(title, actions);
    card.appendChild(head);

    // meta
    const meta = document.createElement("div");
    meta.className = "small";
    const parts = [];
    if (e.address) parts.push(e.address);
    if (e.phone) parts.push(e.phone);
    if (e.price) parts.push(`€ ${e.price}`);
    meta.textContent = parts.join(" • ");
    card.appendChild(meta);

    // rating
    const rating = document.createElement("div");
    rating.className = "small";
    rating.textContent = `Voto: ${e.rating||0}/10`;
    card.appendChild(rating);

    // tags
    if (e.tags){
      const wrap = document.createElement("div");
      const tags = e.tags.split(",").map(t=>t.trim()).filter(Boolean);
      for (const t of tags){
        const b = document.createElement("span");
        b.className = "badge";
        b.textContent = t;
        wrap.appendChild(b);
      }
      card.appendChild(wrap);
    }

    // review
    if (e.review){
      const p = document.createElement("p");
      p.textContent = e.review;
      card.appendChild(p);
    }

    // attachments grid
    const grid = document.createElement("div");
    grid.className = "grid";
    const imgs = [
      ...(e.businessCard||[]).map(x=>({src:x,label:"Biglietto"})),
      ...(e.receipt||[]).map(x=>({src:x,label:"Scontrino"})),
      ...(e.images||[]).map(x=>({src:x,label:"Foto"})),
    ];
    for (const it of imgs){
      const a = document.createElement("a");
      a.href = "javascript:void(0)";
      a.onclick = ()=> viewAttachment(it.src, it.label);
      if (it.src.startsWith("data:application/pdf")){
        a.textContent = `PDF allegato (${it.label})`;
        a.className = "small";
        grid.appendChild(a);
      } else {
        const im = document.createElement("img");
        im.src = it.src; im.alt = it.label; im.className = "thumb";
        a.appendChild(im);
        grid.appendChild(a);
      }
    }
    if (imgs.length) card.appendChild(grid);

    mount.appendChild(card);
  }
}

async function handleFiles(input, key){
  const files = input.files;
  if (!files || !files.length) return;
  const arr = await filesToDataURL(files);
  draft[key] = [...(draft[key]||[]), ...arr];
  input.value = "";
}

function exportJSON(){
  const data = JSON.stringify(entries, null, 2);
  const blob = new Blob([data], {type:"application/json"});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `RistoDiary-${today()}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function importJSON(file){
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (Array.isArray(data)) {
        entries = data;
        writeLS(entries);
        renderList();
      } else alert("File non valido");
    } catch (e) { alert("Impossibile leggere il file"); }
  };
  reader.readAsText(file);
}

function init(){
  entries = readLS();
  $("#date").value = today();
  renderStars(0);
  renderList();

  $("#bcInput").addEventListener("change", e => handleFiles(e.target, "businessCard"));
  $("#rcInput").addEventListener("change", e => handleFiles(e.target, "receipt"));
  $("#imgInput").addEventListener("change", e => handleFiles(e.target, "images"));
  $("#saveBtn").addEventListener("click", saveDraft);
  $("#newBtn").addEventListener("click", resetDraft);
  $("#search").addEventListener("input", renderList);
  $("#ratingFilter").addEventListener("change", renderList);
  $("#sortKey").addEventListener("change", renderList);
  $("#exportBtn").addEventListener("click", exportJSON);
  $("#importInput").addEventListener("change", (e)=>{
    const f = e.target.files && e.target.files[0];
    if (f) importJSON(f);
    e.target.value = "";
  });
}

window.addEventListener("DOMContentLoaded", init);