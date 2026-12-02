/* KHU CHUC NANG (js/app.js) - CHI SUA NUT BAM / TINH TOAN O DAY - GIU NGUYEN TEN HAM + ID CU */
let curType="Chi", curTab="overview", editId=null;
const $=id=>document.getElementById(id);
const fmt=n=>new Intl.NumberFormat("vi-VN").format(n||0)+" ₫";
const monthOf=d=>(d||"").slice(0,7);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad2=n=>String(n).padStart(2,"0");
const monthStr=d=>d.getFullYear()+"-"+pad2(d.getMonth()+1);
const todayStr=()=>{ const d=new Date(); return monthStr(d)+"-"+pad2(d.getDate()); };
const toNum=s=>parseInt(String(s==null?"":s).replace(/\D/g,""))||0;
function setSel(el,val){ if(val==null) return; if(![...el.options].some(o=>o.value===val)) el.add(new Option(val,val)); el.value=val; }
function currentMonth(){ return $("monthPicker").value || monthStr(new Date()); }
function updateOverviewVisibility(){
  // Hero + Thu nhập + Thao tác nhanh + Banner CHỈ hiện ở Trang chủ
  const show = curTab==="overview";
  document.querySelectorAll(".hero, .income-grid, .quick-grid, .banner, .sec-title").forEach(el=>{ el.style.display = show ? "" : "none"; });
  // Greeting vẫn giữ, nhưng thu gọn khi ở tab khác cho gọn
  const g = document.querySelector(".greeting"); if(g) g.style.display = show ? "" : "none";
}


// ===== MỤC TIÊU HŨ TIỀN: MUA ĐIỆN THOẠI / MUA XE / ... =====
// Mỗi hũ có: goalName, goalAmount, goalSaved, goalDate. Không có mục tiêu thì để goalAmount = 0.
function setEnvelopeGoal(id){
  const e=DB.envelopes.find(x=>x.id===id); if(!e) return;
  const name=prompt("Mục tiêu của hũ '"+e.name+"' là gì?\nVD: Mua điện thoại, Mua xe, Du lịch...", e.goalName||("Mua "+e.name));
  if(name===null) return;
  const amount=toNum(prompt("Cần bao nhiêu tiền để đạt mục tiêu? (VND, chỉ nhập số)\nVD: 15000000", e.goalAmount||"")||"0")||0;
  if(!amount) return alert("Nhập số tiền mục tiêu!");
  const date=prompt("Muốn đạt vào ngày nào? (để trống nếu chưa biết)\nĐịnh dạng: 2026-12-31", e.goalDate||"")||"";
  e.goalName=name; e.goalAmount=amount; if(!e.goalSaved) e.goalSaved=0; e.goalDate=date;
  saveDB(); render();
}
function addToGoal(id){
  const e=DB.envelopes.find(x=>x.id===id); if(!e) return;
  if(!e.goalAmount) return setEnvelopeGoal(id);
  const n=toNum(prompt("Nạp thêm bao nhiêu vào mục tiêu '"+(e.goalName||e.name)+"'? (VND)\nĐã có: "+fmt(e.goalSaved||0)+" / "+fmt(e.goalAmount))||"0")||0;
  if(!n) return;
  e.goalSaved=(e.goalSaved||0)+n;
  // Tiền để dành KHÔNG phải chi tiêu: chỉ ghi vào nhật ký của mục tiêu, không tạo giao dịch, không trừ hạn mức hũ
  if(!e.goalLog) e.goalLog=[];
  e.goalLog.push({id:Date.now(),date:todayStr(),amount:n,by:isAdminUser()?"Admin":((getCurrentUser()||{}).name||"")});
  saveDB(); render();
  if(e.goalSaved>=e.goalAmount) alert("🎉 CHÚC MỪNG! Đã đạt mục tiêu '"+(e.goalName||e.name)+"' - "+fmt(e.goalSaved)+"!");
  else alert("Đã nạp "+fmt(n)+" vào mục tiêu. Còn thiếu "+fmt(e.goalAmount-e.goalSaved)+" nữa là đạt!");
}
function withdrawFromGoal(id){
  const e=DB.envelopes.find(x=>x.id===id); if(!e||!e.goalAmount) return;
  const saved=e.goalSaved||0; if(!saved) return alert("Chưa có tiền để dành để rút lại!");
  const n=Math.min(saved,toNum(prompt("Rút lại bao nhiêu từ mục tiêu '"+(e.goalName||e.name)+"'? (VND)\nĐang có: "+fmt(saved))));
  if(!n) return;
  e.goalSaved=saved-n; if(!e.goalLog) e.goalLog=[];
  e.goalLog.push({id:Date.now(),date:todayStr(),amount:-n,by:isAdminUser()?"Admin":((getCurrentUser()||{}).name||"")});
  saveDB(); render(); alert("Đã rút lại "+fmt(n)+". Còn để dành "+fmt(e.goalSaved)+".");
}
// Dữ liệu cũ: các khoản "Để dành mục tiêu" từng bị ghi là Chi -> chuyển vào nhật ký của mục tiêu (không mất thông tin)
function migrateGoalSavings(){
  const old=DB.transactions.filter(t=>t.cat==="Để dành mục tiêu" && DB.envelopes.some(e=>e.name===t.envelope));
  if(!old.length) return;
  old.forEach(t=>{ const e=DB.envelopes.find(x=>x.name===t.envelope); if(!e.goalLog) e.goalLog=[]; e.goalLog.push({id:t.id,date:t.date,amount:t.amount,by:t.person}); });
  const ids=new Set(old.map(t=>t.id));
  DB.transactions=DB.transactions.filter(t=>!ids.has(t.id));
  saveDB();
}
function delEnvelopeGoal(id){
  const e=DB.envelopes.find(x=>x.id===id); if(!e) return;
  if(!confirm("Xóa mục tiêu của hũ '"+e.name+"' ? Tiền đã để dành vẫn giữ nguyên.")) return;
  e.goalName=""; e.goalAmount=0; e.goalSaved=0; e.goalDate=""; e.goalLog=[];
  saveDB(); render();
}
function goalProgressHTML(e){
  if(!e.goalAmount) return `<button class="mini-btn" onclick="setEnvelopeGoal(${e.id})">🎯 Đặt mục tiêu</button>`;
  const saved=e.goalSaved||0; const p=Math.min(100,Math.round(saved/e.goalAmount*100));
  const remain=e.goalAmount-saved;
  const dateTxt=e.goalDate ? `<small style="display:block;color:var(--muted)">🎯 Hạn: ${esc(e.goalDate)}</small>` : "";
  const done = saved>=e.goalAmount ? `<div style="color:var(--green);font-weight:800;font-size:12px;margin-top:4px">🎉 ĐÃ ĐẠT MỤC TIÊU!</div>` : `<small style="display:block;color:var(--pink);font-weight:700">Còn thiếu ${fmt(Math.max(0,remain))}</small>`;
  return `<div style="margin-top:10px;border-top:1px dashed var(--pink-dash);padding-top:8px">
    <div style="display:flex;justify-content:space-between;align-items:center"><b>🎯 ${esc(e.goalName||e.name)}</b><span style="font-size:11px;background:var(--pink-soft);padding:4px 8px;border-radius:999px;font-weight:800;color:var(--pink)">${p}%</span></div>
    <small style="display:block">${fmt(saved)} / ${fmt(e.goalAmount)}</small>
    ${dateTxt}
    <div class="env-progress" style="margin-top:6px"><div style="--w:${p}%;width:${p}%;background:linear-gradient(90deg,var(--pink),var(--violet))"></div></div>
    ${done}
    <div class="tx-actions" style="margin-top:6px"><button class="mini-btn" onclick="addToGoal(${e.id})">+ Nạp tiền</button><button class="mini-btn" onclick="withdrawFromGoal(${e.id})">Rút lại</button><button class="mini-btn" onclick="setEnvelopeGoal(${e.id})">Sửa mục tiêu</button><button class="mini-btn" onclick="delEnvelopeGoal(${e.id})">Xóa mục tiêu</button></div>
  </div>`;
}

// ===== MAT KHAU DANG NHAP =====
// Lưu dạng hash đơn giản, không lưu mật khẩu gốc. Mức khóa gia đình, không phải bảo mật ngân hàng.
// Nếu quên mật khẩu: xóa dữ liệu web của trang (Site settings -> Clear) hoặc nhập 123456 nếu chưa đổi.
function hashPass(s){ let h=5381; s=String(s||""); for(let i=0;i<s.length;i++){ h=((h<<5)+h + s.charCodeAt(i))>>>0; } return "h"+h.toString(36); }
function getStoredPassHash(){ return localStorage.getItem("chiTieuPassHash") || hashPass("123456"); }
function isLoggedIn(){ return sessionStorage.getItem("chiTieuLoggedIn")==="1" || localStorage.getItem("chiTieuRemember")==="1"; }
function checkLogin(){
  const scr=$("loginScreen"); if(!scr) return true;
  if(isLoggedIn()){ scr.classList.add("hidden"); document.body.classList.remove("locked"); return true; }
  scr.classList.remove("hidden"); document.body.classList.add("locked");
  setTimeout(()=>{ const el=$("loginPass"); if(el) el.focus(); },200);
  return false;
}
function doLogin(){
  const v=$("loginPass").value||"";
  const okMain = hashPass(v)===getStoredPassHash();
  const issued = getIssuedPass().find(x=>x.hash===hashPass(v));
  const okIssued = !!issued;
  if(okMain || okIssued){
    if($("rememberLogin") && $("rememberLogin").checked) localStorage.setItem("chiTieuRemember","1"); else { localStorage.removeItem("chiTieuRemember"); localStorage.removeItem("chiTieuCurrentUser"); }
    if(okMain) setCurrentUser({name:"Admin", role:"admin", person:"all"});
    else setCurrentUser({name:issued.name, role:issued.role||"user", person:issued.person||"wife"});
    if($("rememberLogin") && $("rememberLogin").checked) localStorage.setItem("chiTieuRemember","1");
    sessionStorage.setItem("chiTieuLoggedIn","1");
    $("loginError").classList.add("hidden"); $("loginPass").value="";
    $("loginScreen").classList.add("hidden"); document.body.classList.remove("locked");
    render(); updateOverviewVisibility();
  } else {
    const e=$("loginError"); e.classList.remove("hidden"); e.classList.remove("shake"); void e.offsetWidth; e.classList.add("shake");
    $("loginPass").value=""; $("loginPass").focus();
  }
}
function toggleLoginPass(){ const el=$("loginPass"); if(el) el.type = el.type==="password" ? "text" : "password"; }
function logout(){
  sessionStorage.removeItem("chiTieuLoggedIn"); localStorage.removeItem("chiTieuRemember"); clearCurrentUser();
  $("loginScreen").classList.remove("hidden"); document.body.classList.add("locked");
  $("loginPass").value=""; $("loginPass").focus();
}
function changePassword(){
  const oldP=$("oldPass").value||"", np=$("newPass").value||"", np2=$("newPass2").value||"";
  if(hashPass(oldP)!==getStoredPassHash()) return alert("Mật khẩu cũ không đúng!");
  if(np.length<4) return alert("Mật khẩu mới ít nhất 4 ký tự!");
  if(np!==np2) return alert("Nhập lại mật khẩu mới chưa khớp!");
  localStorage.setItem("chiTieuPassHash", hashPass(np));
  $("oldPass").value=""; $("newPass").value=""; $("newPass2").value="";
  alert("Đã đổi mật khẩu thành công! Lần sau đăng nhập bằng mật khẩu mới.");
}



// ===== PHAN QUYEN: ADMIN THAY HET, NGUOI KHAC CHI THAY CUA MINH + CHUNG =====
function getCurrentUser(){ try{ return JSON.parse(sessionStorage.getItem("chiTieuCurrentUser")||"null") || JSON.parse(localStorage.getItem("chiTieuCurrentUser")||"null"); }catch(e){ return null; } }
function setCurrentUser(u){ sessionStorage.setItem("chiTieuCurrentUser", JSON.stringify(u)); if(localStorage.getItem("chiTieuRemember")==="1") localStorage.setItem("chiTieuCurrentUser", JSON.stringify(u)); }
function clearCurrentUser(){ sessionStorage.removeItem("chiTieuCurrentUser"); localStorage.removeItem("chiTieuCurrentUser"); }
function isAdminUser(){ const u=getCurrentUser(); return !u || u.role==="admin"; }
function canSeeTx(t){
  if(isAdminUser()) return true;
  const u=getCurrentUser(); if(!u) return true;
  if(u.person==="all") return true;
  const myName = u.person==="husband" ? DB.names.husband : DB.names.wife;
  const mine = [myName, u.person==="husband" ? "Chồng" : "Vợ"];
  return mine.includes(t.person) || t.person==="Chung";
}

// ===== ADMIN - CẤP MẬT KHẨU =====
function getIssuedPass(){ try{ return JSON.parse(localStorage.getItem("chiTieuIssuedPass")||"[]"); }catch(e){ return []; } }
function saveIssuedPass(list){ localStorage.setItem("chiTieuIssuedPass", JSON.stringify(list)); }
function unlockAdmin(){
  if(hashPass($("adminPass").value||"")===getStoredPassHash()){
    $("adminError").classList.add("hidden");
    $("adminPanel").classList.remove("hidden"); $("adminLocked").classList.add("hidden");
    renderIssuedPass();
  } else {
    const e=$("adminError"); e.classList.remove("hidden"); e.classList.remove("shake"); void e.offsetWidth; e.classList.add("shake");
    $("adminPass").value=""; $("adminPass").focus();
  }
}
function lockAdmin(){ $("adminPanel").classList.add("hidden"); $("adminLocked").classList.remove("hidden"); $("adminPass").value=""; }
function createLoginPassword(){
  const name=($("newUserName").value||"").trim();
  const pw=$("newUserPass").value||"";
  if(!name) return alert("Nhập tên người dùng!");
  if(pw.length<4) return alert("Mật khẩu cấp ít nhất 4 ký tự!");
  const list=getIssuedPass();
  if(list.some(x=>x.name===name)) return alert("Tên này đã có rồi, đổi tên khác!");
  const person = $("newUserPerson") ? $("newUserPerson").value : "wife";
  list.push({id:Date.now(), name:name, hash:hashPass(pw), person:person, role: person==="all" ? "admin" : "user", createdAt:new Date().toLocaleDateString("vi-VN")});
  saveIssuedPass(list);
  $("newUserName").value=""; $("newUserPass").value="";
  renderIssuedPass();
  alert("Đã cấp mật khẩu cho "+name+" là: "+pw+"\nNhớ gửi mật khẩu này cho người đó!");
}
function delIssuedPass(id){
  if(!confirm("Xóa mật khẩu này? Người đó sẽ không đăng nhập được nữa.")) return;
  saveIssuedPass(getIssuedPass().filter(x=>x.id!==id));
  renderIssuedPass();
}
function renderIssuedPass(){
  const el=$("issuedPassList"); if(!el) return;
  const list=getIssuedPass();
    const labelP = p => p==="husband" ? "Chỉ thấy Chồng + Chung" : p==="wife" ? "Chỉ thấy Vợ + Chung" : p==="all" ? "Thấy tất cả (như Admin)" : "Chỉ thấy của mình + Chung";
  el.innerHTML = list.length ? list.map(x=>`<div class="cat-row"><span>👤 <b>${esc(x.name)}</b><small style="display:block;color:var(--muted)">${labelP(x.person||"wife")} • Cấp ngày ${x.createdAt}</small></span><button class="mini-btn" onclick="delIssuedPass(${x.id})">Xóa</button></div>`).join("") : `<p class="note">Chưa cấp mật khẩu nào.</p>`;
}

function init(){
  migrateGoalSavings();
  const now=monthStr(new Date());
  if(!$("monthPicker").value) $("monthPicker").value=now;
  $("monthPicker").onchange=render;
  $("monthPicker2").onchange=()=>{ if($("monthPicker2").value) $("monthPicker").value=$("monthPicker2").value; render(); };
  $("allMonths").onchange=render;
  // Hiệu ứng macOS: stagger cho các thẻ khi mở app
  document.querySelectorAll(".anim").forEach((el,i)=>{ el.style.animationDelay=(i*0.07)+"s"; });
  if(!checkLogin()) return;
  render();
  updateOverviewVisibility();
}
function showTab(tab,btn){
  curTab=tab;
  // Ẩn hết tab, hiện đúng tab được bấm - Trang chủ đã nằm trong tab-overview nên tự ẩn theo
  document.querySelectorAll(".tab-page").forEach(el=>{ el.classList.add("hidden"); el.classList.remove("tab-enter"); });
  const cur = $("tab-"+tab);
  if(cur){ cur.classList.remove("hidden"); void cur.offsetWidth; cur.classList.add("tab-enter"); }
  const navMap = {overview:"overview", trans:"trans", envelopes:"envelopes", settings:"settings", cats:"settings", stats:"settings"};
  const want = navMap[tab] || "overview";
  document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active", b.dataset.tab===want));
  window.scrollTo({top:0,behavior:"smooth"});
  render();
  // Sau render() giữ lại đúng tab đang mở
  document.querySelectorAll(".tab-page").forEach(el=>{ el.classList.add("hidden"); });
  if(cur){ cur.classList.remove("hidden"); cur.classList.add("tab-enter"); }
}
// ĐÃ BỎ listener trùng: chỉ dùng onclick trong HTML để tránh gọi showTab 2 lần
function openModal(type){
  editId=null; if(type) setType(type); else setType("Chi");
  $("modalTitle").textContent="Thêm giao dịch";
  $("fDate").value=todayStr();
  $("fAmount").value=""; $("fNote").value="";
  fillSelects(); $("modal").classList.remove("hidden"); setTimeout(()=>$("fAmount").focus(),350);
}
function openIncomeModal(who){
  if(!isAdminUser()){ const _u=getCurrentUser(); const _mine=(_u&&_u.person==="husband")?"Chồng":"Vợ"; if(who!==_mine) return alert("Bạn chỉ được sửa thu nhập của chính mình!"); }
  const amount=prompt("Nhập thu nhập mới của "+who+" (VND, chỉ nhập số):");
  if(amount===null) return; const n=parseInt(String(amount).replace(/\D/g,""))||0;
  const d=currentMonth(); const cat = who==="Chồng" ? "Lương chồng" : "Lương vợ"; const pn = who==="Chồng" ? DB.names.husband : DB.names.wife;
  DB.transactions = DB.transactions.filter(t=>!(t.type==="Thu"&&(t.person===who||t.person===pn)&&monthOf(t.date)===d&&t.cat===cat));
  if(n) DB.transactions.push({id:Date.now(),type:"Thu",person:pn,cat:cat,amount:n,date:d+"-05",note:"Thu nhập "+who,envelope:""});
  saveDB(); render(); alert("Đã cập nhật thu nhập "+who+": "+fmt(n));
}
function closeModal(){ $("modal").classList.add("hidden"); }
function setType(t){ curType=t; $("btnThu").className = t==="Thu" ? "active-thu" : ""; $("btnChi").className = t==="Chi" ? "active-chi" : ""; fillSelects(); }
function fillSelects(){
  const cats = DB.categories[curType]||[];
  $("fCat").innerHTML = cats.map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join("") || `<option>Khác</option>`;
  $("fEnvelope").innerHTML = `<option value="">— Không chọn hũ —</option>` + DB.envelopes.map(e=>`<option value="${esc(e.name)}">${esc(e.name)}</option>`).join("");
  const fc=$("filterCat"); if(fc){ const cur=fc.value; fc.innerHTML=`<option value="">Tất cả danh mục</option>`+[...new Set(DB.transactions.filter(t=>canSeeTx(t)).map(t=>t.cat))].map(c=>`<option value="${esc(c)}">${esc(c)}</option>`).join(""); fc.value=cur; }
  const fpn=$("filterPerson"); if(fpn){ const _cp=fpn.value; fpn.innerHTML=`<option value="">Tất cả người</option><option value="${esc(DB.names.husband)}">${esc(DB.names.husband)}</option><option value="${esc(DB.names.wife)}">${esc(DB.names.wife)}</option><option value="Chung">Chung</option>`; if([...fpn.options].some(o=>o.value===_cp)) fpn.value=_cp; }
  if(isAdminUser()){ $("fPerson").innerHTML = `<option value="${esc(DB.names.husband)}">${esc(DB.names.husband)}</option><option value="${esc(DB.names.wife)}">${esc(DB.names.wife)}</option><option value="Chung">Chung</option>`; }
  else { const _u=getCurrentUser(); const _my = _u && _u.person==="husband" ? DB.names.husband : DB.names.wife; $("fPerson").innerHTML = `<option value="${esc(_my)}">${esc(_my)}</option><option value="Chung">Chung</option>`; }
}
function saveTx(){
  const amount=parseInt($("fAmount").value)||0; if(!amount) return alert("Nhập số tiền!");
  let _person=$("fPerson").value;
  if(!isAdminUser()){ const _u=getCurrentUser(); _person = _person==="Chung" ? "Chung" : (_u && _u.person==="husband" ? DB.names.husband : _u && _u.person==="wife" ? DB.names.wife : _person); }
  const tx={id:editId||Date.now(),type:curType,person:_person,cat:$("fCat").value,amount:amount,date:$("fDate").value||todayStr(),note:$("fNote").value||"",envelope:$("fEnvelope").value||""};
  if(editId){ const i=DB.transactions.findIndex(t=>t.id===editId); if(i>=0) DB.transactions[i]=tx; } else DB.transactions.push(tx);
  saveDB(); closeModal(); render();
}
function editTx(id){ const t=DB.transactions.find(x=>x.id===id); if(!t) return; editId=id; setType(t.type); $("modalTitle").textContent="Sửa giao dịch"; fillSelects(); setSel($("fPerson"),t.person); setSel($("fCat"),t.cat); if(t.envelope) setSel($("fEnvelope"),t.envelope); else $("fEnvelope").value=""; $("fAmount").value=t.amount; $("fDate").value=t.date; $("fNote").value=t.note; $("modal").classList.remove("hidden"); }
function delTx(id){ if(!confirm("Xóa giao dịch này?")) return; DB.transactions=DB.transactions.filter(t=>t.id!==id); saveDB(); render(); }
function addEnvelope(){ const name=prompt("Tên hũ mới:"); if(!name) return; const limit=toNum(prompt("Hạn mức hũ (VND):")); DB.envelopes.push({id:Date.now(),name:name,icon:"🏦",limit:limit}); saveDB(); render(); }
function editEnvelope(id){ const e=DB.envelopes.find(x=>x.id===id); if(!e) return; const name=prompt("Tên hũ:",e.name); if(name===null) return; const _lim=prompt("Hạn mức (VND):",e.limit); const limit=_lim===null ? e.limit : toNum(_lim); const newName=(name||"").trim()||e.name; if(newName!==e.name){ DB.transactions.forEach(t=>{ if(t.envelope===e.name) t.envelope=newName; }); } e.name=newName; e.limit=limit; saveDB(); render(); }
function delEnvelope(id){ if(!confirm("Xóa hũ này? Giao dịch cũ vẫn giữ nguyên.")) return; DB.envelopes=DB.envelopes.filter(e=>e.id!==id); saveDB(); render(); }
function addCategory(type){ const name=prompt("Tên danh mục "+type+" mới:"); if(!name) return; if(!DB.categories[type]) DB.categories[type]=[]; DB.categories[type].push(name); saveDB(); render(); }
function delCategory(type,name){ if(!confirm("Xóa danh mục "+name+"?")) return; DB.categories[type]=DB.categories[type].filter(c=>c!==name); saveDB(); render(); }
function saveNames(){
  const oldH=DB.names.husband, oldW=DB.names.wife;
  const newH=($("nameHusband").value||"").trim()||"Chồng", newW=($("nameWife").value||"").trim()||"Vợ";
  if(newH===newW) return alert("Tên chồng và tên vợ không được trùng nhau!");
  if(newH==="Chung"||newW==="Chung") return alert("Không đặt tên là \"Chung\" vì trùng với mục chi chung!");
  DB.transactions.forEach(t=>{ if(t.person===oldH) t.person=newH; else if(t.person===oldW) t.person=newW; });
  DB.names.husband=newH; DB.names.wife=newW; saveDB(); render(); alert("Đã lưu tên!");
}
function exportData(){ if(!isAdminUser()) return alert("Chỉ Admin mới xuất được dữ liệu!"); const blob=new Blob([JSON.stringify(DB,null,2)],{type:"application/json"}); const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="chi-tieu-backup.json"; a.click(); }
function importData(ev){ if(!isAdminUser()){ ev.target.value=""; return alert("Chỉ Admin mới nhập được dữ liệu!"); } const f=ev.target.files[0]; if(!f) return; const r=new FileReader(); r.onload=()=>{ try{ const _x=JSON.parse(r.result); if(!_x||!_x.names||!_x.categories||!Array.isArray(_x.transactions)||!Array.isArray(_x.envelopes)) throw new Error("bad"); DB=_x; migrateGoalSavings(); saveDB(); render(); alert("Đã nhập dữ liệu!"); }catch(e){ alert("File không đúng định dạng!"); } }; r.readAsText(f); ev.target.value=""; }
function resetData(){ if(!isAdminUser()) return alert("Chỉ Admin mới xóa được dữ liệu!"); if(!confirm("Xóa hết về mặc định? Nên bấm Xuất JSON để sao lưu trước!")) return; DB=JSON.parse(JSON.stringify(DEFAULT_DATA)); saveDB(); render(); }
function txInMonth(m){ return DB.transactions.filter(t=>monthOf(t.date)===m); }
function render(){
  const m=currentMonth(); $("monthLabelTop").textContent=m; $("monthPicker2").value=m; $("nameHusband").value=DB.names.husband; $("nameWife").value=DB.names.wife;
  let txs=txInMonth(m);
  txs = txs.filter(t=>canSeeTx(t));
  const _who=$("whoLogin"); if(_who){ const u=getCurrentUser(); _who.textContent = u ? (u.role==="admin" ? "👑 Đang đăng nhập: Admin - Thấy tất cả" : "👤 Đang đăng nhập: "+u.name+" - Chỉ thấy của mình + Chung") : ""; }
  const incH=txs.filter(t=>t.type==="Thu"&&(t.person==="Chồng"||t.person===DB.names.husband)).reduce((s,t)=>s+t.amount,0);
  const incW=txs.filter(t=>t.type==="Thu"&&(t.person==="Vợ"||t.person===DB.names.wife)).reduce((s,t)=>s+t.amount,0);
  const totalIn=txs.filter(t=>t.type==="Thu").reduce((s,t)=>s+t.amount,0);
  const totalOut=txs.filter(t=>t.type==="Chi").reduce((s,t)=>s+t.amount,0);
  const bal=totalIn-totalOut;
  $("incHusband").textContent=fmt(incH); $("incWife").textContent=fmt(incW);
  $("incHusbandLbl").textContent="THU NHẬP CỦA "+DB.names.husband.toUpperCase(); $("incWifeLbl").textContent="THU NHẬP CỦA "+DB.names.wife.toUpperCase();
  $("incHusbandCount").textContent=txs.filter(t=>t.type==="Thu"&&(t.person==="Chồng"||t.person===DB.names.husband)).length+" khoản thu";
  $("incWifeCount").textContent=txs.filter(t=>t.type==="Thu"&&(t.person==="Vợ"||t.person===DB.names.wife)).length+" khoản thu";
  $("totalIn").textContent=fmt(totalIn); $("totalOut").textContent=fmt(totalOut); $("balance").textContent=fmt(bal);
  $("monthLabel1").textContent="Tháng "+m; $("expenseRatio").textContent= totalIn? Math.round(totalOut/totalIn*100)+"% thu nhập" : "Chưa có thu";
  const bar=$("balanceBar"); const pct= totalIn? Math.max(4,Math.min(100,bal/totalIn*100)) : 50; bar.style.setProperty("--w",pct+"%"); bar.style.width=pct+"%";
  $("balanceNote").textContent = bal>=0 ? "Tiết kiệm tốt ✨" : "Đang vượt chi ⚠️";
  const top=[...txs.filter(t=>t.type==="Chi")].sort((a,b)=>b.amount-a.amount).slice(0,3);
  $("top3").innerHTML = top.length? top.map(t=>`<div class="tx-item"><div class="tx-ic">${CAT_ICONS[t.cat]||"💰"}</div><div><b>${esc(t.note||t.cat)}</b><small>${t.date} • ${esc(t.cat)}</small></div><div class="tx-amt">${fmt(t.amount)}</div></div>`).join("") : `<p class="note">Chưa có khoản chi nào tháng này.</p>`;
  const envHTML = DB.envelopes.map(e=>{
    const spent=txs.filter(t=>t.type==="Chi"&&t.envelope===e.name).reduce((s,t)=>s+t.amount,0);
    const p=e.limit? Math.min(100,Math.round(spent/e.limit*100)):0;
    return `<div class="env-card"><div style="display:flex;justify-content:space-between"><span style="font-size:22px">${e.icon||"🏦"}</span><span style="font-size:11px;background:var(--pink-soft);padding:4px 8px;border-radius:999px;font-weight:800;color:var(--pink)">${p}%</span></div><b>${esc(e.name)}</b><small style="display:block">${fmt(spent)} / ${fmt(e.limit)}</small><div class="env-progress"><div style="--w:${p}%;width:${p}%"></div></div><div class="tx-actions"><button class="mini-btn" onclick="editEnvelope(${e.id})">Sửa</button><button class="mini-btn" onclick="delEnvelope(${e.id})">Xóa</button></div>${goalProgressHTML(e)}</div>`;
  }).join("");
  $("envelopeOverview").innerHTML=envHTML; $("envelopeList").innerHTML=envHTML || `<p class="note">Chưa có hũ nào.</p>`;
  const q=($("searchTx").value||"").toLowerCase(); const fc=$("filterCat").value; const fp=$("filterPerson").value; const ft=$("filterType").value;
  let list=[...(($("allMonths")&&$("allMonths").checked)?DB.transactions.filter(canSeeTx):txs)].sort((a,b)=>b.date.localeCompare(a.date));
  if(q) list=list.filter(t=>(t.note+" "+t.cat).toLowerCase().includes(q));
  if(fc) list=list.filter(t=>t.cat===fc); if(fp) list=list.filter(t=>t.person===fp); if(ft) list=list.filter(t=>t.type===ft);
  $("txList").innerHTML = list.length? list.map(t=>`<div class="tx-item"><div class="tx-ic">${CAT_ICONS[t.cat]||(t.type==="Thu"?"💰":"💸")}</div><div><b>${esc(t.note||t.cat)}</b><small>${t.date} • ${esc(t.person)} • ${esc(t.cat)}${t.envelope?" • "+esc(t.envelope):""}</small></div><div class="tx-amt ${t.type==="Thu"?"green":"red"}">${t.type==="Thu"?"+":"-"}${fmt(t.amount)}<small>${t.type}</small></div><div class="tx-actions"><button class="mini-btn" onclick="editTx(${t.id})">Sửa</button><button class="mini-btn" onclick="delTx(${t.id})">Xóa</button></div></div>`).join("") : `<p class="note">Chưa có giao dịch nào.</p>`;
  $("catIn").innerHTML=(DB.categories.Thu||[]).map(c=>`<div class="cat-row"><span>💰 ${esc(c)}</span><button class="mini-btn" onclick="delCategory('Thu',${esc(JSON.stringify(c))})">Xóa</button></div>`).join("");
  $("catOut").innerHTML=(DB.categories.Chi||[]).map(c=>`<div class="cat-row"><span>${CAT_ICONS[c]||"💸"} ${esc(c)}</span><button class="mini-btn" onclick="delCategory('Chi',${esc(JSON.stringify(c))})">Xóa</button></div>`).join("");
  const months=[]; const now=new Date(); for(let i=11;i>=0;i--){ const d=new Date(now.getFullYear(),now.getMonth()-i,1); months.push(monthStr(d)); }
  const stats=months.map(mm=>{ const tt=DB.transactions.filter(t=>canSeeTx(t)&&monthOf(t.date)===mm); return {m:mm,inn:tt.filter(t=>t.type==="Thu").reduce((s,t)=>s+t.amount,0), out:tt.filter(t=>t.type==="Chi").reduce((s,t)=>s+t.amount,0)}; });
  const maxV=Math.max(1,...stats.map(s=>Math.max(s.inn,s.out)));
  $("chartMonthFallback").innerHTML = stats.map((s,idx)=>`<div class="bar-wrap"><div style="display:flex;gap:2px;align-items:flex-end;justify-content:center;height:110px"><div class="bar bar-in" style="--h:${Math.max(4,s.inn/maxV*100)}%;height:${Math.max(4,s.inn/maxV*100)}%;width:10px;animation-delay:${idx*0.05}s"></div><div class="bar bar-out" style="--h:${Math.max(4,s.out/maxV*100)}%;height:${Math.max(4,s.out/maxV*100)}%;width:10px;animation-delay:${idx*0.07}s"></div></div><small>${s.m.slice(5)}</small></div>`).join("");
  const catMap={}; txs.filter(t=>t.type==="Chi").forEach(t=>catMap[t.cat]=(catMap[t.cat]||0)+t.amount);
  const catEntries=Object.entries(catMap).sort((a,b)=>b[1]-a[1]); const catTotal=catEntries.reduce((s,e)=>s+e[1],0); let catAcc=0;
  const catStops=catEntries.map((e,i)=>{ const a=catAcc/catTotal*100; catAcc+=e[1]; return `var(--chart${i%8+1}) ${a}% ${catAcc/catTotal*100}%`; }).join(",");
  $("catLegend").innerHTML = catTotal ? `<div class="donut-wrap"><div class="donut" style="background:conic-gradient(${catStops})"><div class="donut-hole"><small>Tổng chi</small><b>${fmt(catTotal)}</b></div></div></div>`+catEntries.map((e,i)=>`<span><i class="dot-c" style="background:var(--chart${i%8+1})"></i>${CAT_ICONS[e[0]]||"•"} ${esc(e[0])}: <b>${fmt(e[1])}</b> (${Math.round(e[1]/catTotal*100)}%)</span>`).join("") : `<span>Chưa có chi tiêu</span>`;
  const allMonths={}; DB.transactions.filter(t=>canSeeTx(t)).forEach(t=>{ const mm=monthOf(t.date); if(!allMonths[mm]) allMonths[mm]={inn:0,out:0}; if(t.type==="Thu") allMonths[mm].inn+=t.amount; else allMonths[mm].out+=t.amount; });
  const arr=Object.entries(allMonths).map(([m,v])=>({m,...v,save:v.inn-v.out}));
  if(arr.length){ $("bestIn").textContent = [...arr].sort((a,b)=>b.inn-a.inn)[0].m+" • "+fmt(Math.max(...arr.map(a=>a.inn))); $("bestOut").textContent=[...arr].sort((a,b)=>b.out-a.out)[0].m+" • "+fmt(Math.max(...arr.map(a=>a.out))); $("bestSave").textContent=[...arr].sort((a,b)=>b.save-a.save)[0].m+" • "+fmt(Math.max(...arr.map(a=>a.save))); }
  $("monthTable").innerHTML=`<table><tr><th>Tháng</th><th>Thu</th><th>Chi</th><th>Còn lại</th></tr>${Object.entries(allMonths).sort().reverse().map(([m,v])=>`<tr><td>${esc(m)}</td><td>${fmt(v.inn)}</td><td style="color:var(--red)">${fmt(v.out)}</td><td style="font-weight:800">${fmt(v.inn-v.out)}</td></tr>`).join("")}</table>`;
  fillSelects();
  renderIssuedPass();
}
document.addEventListener("DOMContentLoaded",init);
// Đóng modal khi bấm ra ngoài
document.addEventListener("click",e=>{ if(e.target.id==="modal") closeModal(); });
