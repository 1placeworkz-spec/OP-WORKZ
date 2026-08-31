const STORAGE_KEY = "opw_businesses_v1";
const REVIEW_KEY = "opw_reviews_v1";
const ADMIN_KEY = "opw_admin_session";
const ADMIN_PASSWORD = "OPWadmin123"; // Temporary prototype password. Change before public launch.

const defaultBusinesses = [
  {
    id:"demo-1", name:"Demo Furniture Works", category:"Furniture",
    location:"Add your city / area", phone:"+91 00000 00000", whatsapp:"",
    image:"", description:"Replace this demo listing with your first real business."
  }
];

function getBusinesses(){
  const raw=localStorage.getItem(STORAGE_KEY);
  if(!raw){ localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultBusinesses)); return defaultBusinesses; }
  try{return JSON.parse(raw)||[]}catch(e){return []}
}
function saveBusinesses(items){localStorage.setItem(STORAGE_KEY,JSON.stringify(items))}
function getReviews(){
  try{return JSON.parse(localStorage.getItem(REVIEW_KEY))||{} }catch(e){return {}}
}
function saveReviews(r){localStorage.setItem(REVIEW_KEY,JSON.stringify(r))}

function initHome(){
  const grid=document.getElementById("businessGrid");
  if(!grid)return;
  document.getElementById("year").textContent=new Date().getFullYear();
  const cats=[...new Set(getBusinesses().map(b=>b.category).filter(Boolean))].sort();
  const filter=document.getElementById("categoryFilter");
  cats.forEach(c=>{const o=document.createElement("option");o.value=c;o.textContent=c;filter.appendChild(o)});
  document.getElementById("searchInput").addEventListener("input",renderBusinesses);
  filter.addEventListener("change",renderBusinesses);
  renderBusinesses();
}
function renderBusinesses(){
  const grid=document.getElementById("businessGrid"), empty=document.getElementById("emptyState");
  if(!grid)return;
  const q=(document.getElementById("searchInput").value||"").toLowerCase();
  const cat=document.getElementById("categoryFilter").value;
  const all=getBusinesses();
  const items=all.filter(b=>(!cat||b.category===cat)&&(!q||[b.name,b.category,b.location,b.description].join(" ").toLowerCase().includes(q)));
  document.getElementById("resultCount").textContent=`${items.length} business${items.length===1?"":"es"}`;
  empty.classList.toggle("hidden",items.length!==0);
  grid.innerHTML=items.map(cardHTML).join("");
}
function cardHTML(b){
  const reviews=getReviews()[b.id]||[];
  const avg=reviews.length?(reviews.reduce((s,r)=>s+r.rating,0)/reviews.length).toFixed(1):"New";
  return `<article class="card">
    <div class="card-img">${b.image?`<img src="${esc(b.image)}" alt="">`:`<div class="placeholder">⌂</div>`}</div>
    <div class="card-body">
      <span class="tag">${esc(b.category)}</span><h3>${esc(b.name)}</h3>
      <div class="muted">📍 ${esc(b.location)}</div>
      <p>${esc(b.description)}</p>
      <div>⭐ <b>${avg}</b> ${reviews.length?`(${reviews.length} review${reviews.length===1?"":"s"})`:""}</div>
      <div class="card-actions">
        <button class="btn" onclick="openBusiness('${b.id}')">View & Review</button>
        ${b.phone?`<a class="btn secondary" href="tel:${esc(b.phone)}">Call</a>`:""}
        ${b.whatsapp?`<a class="btn secondary" target="_blank" href="https://wa.me/${esc(b.whatsapp)}">WhatsApp</a>`:""}
      </div>
    </div>
  </article>`;
}
function openBusiness(id){
  const b=getBusinesses().find(x=>x.id===id); if(!b)return;
  const reviews=getReviews()[id]||[];
  document.getElementById("modalContent").innerHTML=`
    <p class="eyebrow">${esc(b.category)}</p><h2>${esc(b.name)}</h2>
    <p class="muted">📍 ${esc(b.location)}</p><p>${esc(b.description)}</p>
    <hr>
    <h3>Rate this work</h3>
    <div id="stars" style="font-size:30px;cursor:pointer">☆ ☆ ☆ ☆ ☆</div>
    <textarea id="reviewText" rows="4" placeholder="Write your comment..." style="margin-top:12px;width:100%;background:#0f1317;border:1px solid #3b424a;color:#fff;border-radius:8px;padding:12px"></textarea>
    <button class="btn" style="margin-top:12px" onclick="submitReview('${b.id}')">Submit Review</button>
    <p id="reviewMsg" class="muted"></p>
    <h3>Reviews</h3>
    <div>${reviews.length?reviews.slice().reverse().map(r=>`<div style="padding:12px 0;border-bottom:1px solid #30363d"><b>${"★".repeat(r.rating)}${"☆".repeat(5-r.rating)}</b><p>${esc(r.comment)}</p><small class="muted">${new Date(r.date).toLocaleDateString()}</small></div>`).join(""):"No reviews yet."}</div>`;
  let selected=0;
  document.getElementById("stars").onclick=(e)=>{
    const rect=e.currentTarget.getBoundingClientRect();
    selected=Math.max(1,Math.min(5,Math.ceil((e.clientX-rect.left)/(rect.width/5))));
    e.currentTarget.textContent="★ ".repeat(selected)+"☆ ".repeat(5-selected);
    e.currentTarget.style.color="#d9b66c";
  };
  document.getElementById("modal").classList.remove("hidden");
  window.currentRating=()=>selected;
}
function submitReview(id){
  const rating=window.currentRating?window.currentRating():0, comment=document.getElementById("reviewText").value.trim();
  if(!rating||!comment){document.getElementById("reviewMsg").textContent="Please choose a rating and write a comment.";return}
  const all=getReviews(); all[id]=all[id]||[]; all[id].push({rating,comment,date:new Date().toISOString()}); saveReviews(all);
  document.getElementById("reviewMsg").textContent="Thank you! Your review has been added on this device.";
  setTimeout(()=>{closeModal();renderBusinesses()},700);
}
function closeModal(){document.getElementById("modal").classList.add("hidden")}

function initAdmin(){
  if(!document.getElementById("loginBox"))return;
  if(sessionStorage.getItem(ADMIN_KEY)==="1")showAdmin();
  document.getElementById("businessForm").addEventListener("submit",saveBusinessFromForm);
  renderAdmin();
}
function login(){
  const p=document.getElementById("adminPassword").value;
  if(p===ADMIN_PASSWORD){sessionStorage.setItem(ADMIN_KEY,"1");showAdmin()}
  else document.getElementById("loginError").textContent="Incorrect password.";
}
function logout(){sessionStorage.removeItem(ADMIN_KEY);location.reload()}
function showAdmin(){document.getElementById("loginBox").classList.add("hidden");document.getElementById("adminPanel").classList.remove("hidden");renderAdmin()}
function renderAdmin(){
  const list=document.getElementById("adminBusinesses"); if(!list)return;
  const bs=getBusinesses(), rs=getReviews();
  document.getElementById("businessStat").textContent=bs.length;
  document.getElementById("reviewStat").textContent=Object.values(rs).reduce((n,a)=>n+a.length,0);
  list.innerHTML=bs.length?bs.map(b=>`<div class="admin-row"><div><h3>${esc(b.name)}</h3><div class="muted">${esc(b.category)} • ${esc(b.location)}</div></div><div class="admin-actions"><button class="small-btn" onclick="editBusiness('${b.id}')">Edit</button><button class="small-btn danger" onclick="deleteBusiness('${b.id}')">Delete</button></div></div>`).join(""):"No businesses yet.";
}
function saveBusinessFromForm(e){
  e.preventDefault();
  const id=document.getElementById("businessId").value;
  const b={id:id||("b-"+Date.now()),name:document.getElementById("name").value.trim(),category:document.getElementById("category").value.trim(),location:document.getElementById("location").value.trim(),phone:document.getElementById("phone").value.trim(),whatsapp:document.getElementById("whatsapp").value.trim(),image:document.getElementById("image").value.trim(),description:document.getElementById("description").value.trim()};
  const all=getBusinesses(), idx=all.findIndex(x=>x.id===b.id);
  if(idx>=0)all[idx]=b;else all.push(b);
  saveBusinesses(all); resetForm(); renderAdmin(); alert("Business saved.");
}
function editBusiness(id){
  const b=getBusinesses().find(x=>x.id===id);if(!b)return;
  for(const k of ["name","category","location","phone","whatsapp","image","description"])document.getElementById(k).value=b[k]||"";
  document.getElementById("businessId").value=b.id;
  document.getElementById("formTitle").textContent="Edit Business";
  document.getElementById("cancelEdit").classList.remove("hidden");
  window.scrollTo({top:0,behavior:"smooth"});
}
function resetForm(){
  document.getElementById("businessForm").reset();document.getElementById("businessId").value="";
  document.getElementById("formTitle").textContent="Add Business";document.getElementById("cancelEdit").classList.add("hidden");
}
function deleteBusiness(id){
  if(!confirm("Delete this business?"))return;
  saveBusinesses(getBusinesses().filter(b=>b.id!==id));
  const r=getReviews();delete r[id];saveReviews(r);renderAdmin();
}
function esc(v){return String(v??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[m]))}

initHome();
initAdmin();
