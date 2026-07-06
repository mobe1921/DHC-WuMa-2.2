const CSV_URL=window.PRODUCT_CSV_URL;
let products=[],entries=[],activeFilter="Alle",activeView="cash";

const fallbackProducts=[
 {kategorie:"Getränke",produkt:"Bier",preis:3.5,icon:"🍺",reihenfolge:1},
 {kategorie:"Getränke",produkt:"Weizenbier",preis:3.8,icon:"🍺",reihenfolge:2},
 {kategorie:"Wein",produkt:"Riesling",preis:4.5,icon:"🍷",reihenfolge:10},
 {kategorie:"Wein",produkt:"Schorle",preis:3.5,icon:"🍷",reihenfolge:11},
 {kategorie:"Alkoholfrei",produkt:"Cola",preis:3,icon:"🥤",reihenfolge:20},
 {kategorie:"Alkoholfrei",produkt:"Wasser",preis:2.5,icon:"💧",reihenfolge:21},
 {kategorie:"Essen",produkt:"Bratwurst",preis:4.5,icon:"🌭",reihenfolge:30},
 {kategorie:"Essen",produkt:"Steak",preis:8,icon:"🥩",reihenfolge:31},
 {kategorie:"Essen",produkt:"Pommes",preis:3,icon:"🍟",reihenfolge:32},
 {kategorie:"Pfand",produkt:"Pfand",preis:4,icon:"➕",reihenfolge:90},
 {kategorie:"Pfand",produkt:"Pfand zurück",preis:-4,icon:"➖",reihenfolge:91}
];

const el={
 total:document.getElementById("total"),
 status:document.getElementById("status"),
 filters:document.getElementById("filters"),
 productArea:document.getElementById("productArea"),
 cartView:document.getElementById("cartView"),
 cashView:document.getElementById("cashView"),
 cartList:document.getElementById("cartList"),
 cartCount:document.getElementById("cartCount"),
 refreshBtn:document.getElementById("refreshBtn"),
 undoBtn:document.getElementById("undoBtn"),
 resetBtn:document.getElementById("resetBtn"),
 cashTab:document.getElementById("cashTab"),
 listTab:document.getElementById("listTab")
};

function euro(v){return v.toLocaleString("de-DE",{style:"currency",currency:"EUR"})}
function esc(s){return String(s).replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[m]))}
function norm(h){return String(h).trim().toLowerCase().replaceAll(" ","")}
function parsePrice(v){return Number(String(v??"").replace("€","").replaceAll(".","").replace(",",".").trim())||0}

function parseCSV(text){
 const rows=[];let row=[],cell="",quote=false;
 for(let i=0;i<text.length;i++){
  const c=text[i],n=text[i+1];
  if(c=='"'&&quote&&n=='"'){cell+='"';i++}
  else if(c=='"'){quote=!quote}
  else if(c==","&&!quote){row.push(cell);cell=""}
  else if((c=="\n"||c=="\r")&&!quote){
   if(c=="\r"&&n=="\n")i++;
   row.push(cell);cell="";
   if(row.some(v=>v.trim()!==""))rows.push(row);
   row=[];
  }else cell+=c;
 }
 row.push(cell);
 if(row.some(v=>v.trim()!==""))rows.push(row);
 return rows;
}

function rowsToProducts(rows){
 if(!rows.length)return[];
 const headers=rows[0].map(norm);
 const idx=name=>headers.indexOf(norm(name));
 return rows.slice(1).map(r=>{
  const get=name=>r[idx(name)]??"";
  const active=String(get("Aktiv")).trim().toLowerCase();
  return{
   aktiv:!["false","nein","0","no"].includes(active),
   kategorie:get("Kategorie")||"Produkte",
   produkt:get("Produkt")||"Ohne Name",
   preis:parsePrice(get("Preis")),
   icon:get("Icon")||"⬜",
   farbe:get("Farbe")||"",
   reihenfolge:Number(get("Reihenfolge"))||999
  }
 }).filter(p=>p.aktiv!==false).sort((a,b)=>a.reihenfolge-b.reihenfolge);
}

async function loadProducts(force=false){
 el.status.textContent=force?"Aktualisiere Produkte …":"Produkte werden geladen …";
 try{
  const res=await fetch(CSV_URL+(CSV_URL.includes("?")?"&":"?")+"t="+Date.now(),{cache:"no-store"});
  if(!res.ok)throw new Error("CSV nicht erreichbar");
  const text=await res.text();
  const loaded=rowsToProducts(parseCSV(text));
  if(!loaded.length)throw new Error("Keine Produkte");
  products=loaded;
  localStorage.setItem("dhc_products",JSON.stringify(products));
  el.status.textContent="Produkte aktuell · "+new Date().toLocaleTimeString("de-DE",{hour:"2-digit",minute:"2-digit"});
 }catch(e){
  const saved=localStorage.getItem("dhc_products");
  products=saved?JSON.parse(saved):fallbackProducts;
  el.status.textContent=saved?"Offline-Daten geladen":"Beispieldaten geladen";
 }
 render();
}

function colorFor(p){
 const cat=String(p.kategorie).toLowerCase();
 const c=String(p.farbe||"").toLowerCase();
 const map={blue:"#2563eb",red:"#dc2626",green:"#16a34a",yellow:"#eab308",gold:"#f59e0b",orange:"#f97316",brown:"#92400e",gray:"#64748b",grey:"#64748b"};
 if(map[c])return map[c];
 if(cat.includes("wein"))return "#16a34a";
 if(cat.includes("essen"))return "#f97316";
 if(cat.includes("pfand"))return "#64748b";
 if(cat.includes("alkohol"))return "#eab308";
 if(cat.includes("geträn")||cat.includes("getraen"))return "#2563eb";
 return "#93c5fd";
}

function catIcon(c){
 const s=String(c).toLowerCase();
 if(s==="alle")return"▦";
 if(s.includes("wein"))return"🍷";
 if(s.includes("essen"))return"🍴";
 if(s.includes("pfand"))return"◎";
 if(s.includes("alkohol"))return"🥤";
 if(s.includes("geträn")||s.includes("getraen"))return"🍺";
 return"•";
}

function renderFilters(){
 const cats=["Alle",...Array.from(new Set(products.map(p=>p.kategorie)))];
 el.filters.innerHTML=cats.map(c=>`<button class="filter-btn ${activeFilter===c?"active":""}" data-filter="${esc(c)}">${catIcon(c)} ${esc(c)}</button>`).join("");
 el.filters.querySelectorAll("button").forEach(btn=>{
  btn.onclick=()=>{activeFilter=btn.dataset.filter;render()}
 });
}

function renderProducts(){
 const visible=activeFilter==="Alle"?products:products.filter(p=>p.kategorie===activeFilter);
 const counts={};entries.forEach(e=>counts[e.produkt]=(counts[e.produkt]||0)+1);
 el.productArea.innerHTML=visible.map(p=>{
  const count=counts[p.produkt]||0;
  return `<button class="tile" data-name="${esc(p.produkt)}" style="--tile-color:${colorFor(p)}">
   <div class="icon">${p.icon}</div>
   <div><div class="name">${esc(p.produkt)}</div><div class="price">${euro(p.preis)}</div></div>
   <div class="count" style="visibility:${count?"visible":"hidden"}">${count}</div>
  </button>`;
 }).join("");
 el.productArea.querySelectorAll(".tile").forEach(btn=>{
  const p=visible.find(x=>x.produkt===btn.dataset.name);
  btn.onclick=()=>addEntry(p);
 });
}

function renderCart(){
 const total=entries.reduce((s,e)=>s+e.preis,0);
 el.total.textContent=euro(total);
 el.cartCount.textContent=entries.length+" Positionen";
 const grouped={};
 entries.forEach(e=>{
  const key=e.produkt+"|"+e.preis;
  grouped[key]??={name:e.produkt,price:e.preis,count:0};
  grouped[key].count++;
 });
 const rows=Object.values(grouped);
 el.cartList.innerHTML=rows.length
  ? rows.map(r=>`<div class="cart-row"><span>${r.count}× ${esc(r.name)}</span><strong>${euro(r.count*r.price)}</strong></div>`).join("")+
    `<div class="cart-row cart-total"><span>Gesamt</span><strong>${euro(total)}</strong></div>`
  : `<div class="cart-row"><span>Noch keine Positionen</span><strong>${euro(0)}</strong></div>`;
}

function render(){
 renderFilters();
 renderProducts();
 renderCart();
 setView(activeView);
 if(activeView==="cash")el.status.textContent=entries.length+" Positionen";
}

function addEntry(p){
 if(!p)return;
 entries.push({...p});
 if(navigator.vibrate)navigator.vibrate(15);
 render();
}

function setView(view){
 activeView=view;
 const list=view==="list";
 el.cashView.hidden=list;
 el.cartView.hidden=!list;
 el.cashTab.classList.toggle("active",!list);
 el.listTab.classList.toggle("active",list);
}

el.refreshBtn.onclick=()=>loadProducts(true);
el.undoBtn.onclick=()=>{entries.pop();render()};
el.resetBtn.onclick=()=>{if(entries.length&&confirm("Aktuelle Rechnung wirklich zurücksetzen?")){entries=[];render()}};
el.cashTab.onclick=()=>setView("cash");
el.listTab.onclick=()=>setView("list");

if("serviceWorker"in navigator){
 window.addEventListener("load",()=>navigator.serviceWorker.register("service-worker.js"));
}
loadProducts();
