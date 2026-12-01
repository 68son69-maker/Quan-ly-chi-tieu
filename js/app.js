/* js/app.js - CHI SUA NUT BAM / TINH TOAN O DAY - GIU NGUYEN TEN HAM + ID CU */
let curType="Chi", curTab="overview", editId=null;
const $=id=>document.getElementById(id);
const fmt=n=>new Intl.NumberFormat("vi-VN").format(n||0)+" ₫";
const monthOf=d=>(d||"").slice(0,7);
function currentMonth(){ return $("monthPicker").value || new Date().toISOString().slice(0,7); }
function init(){
  const now=new Date().toISOString().slice(0,7);
  if(!$("monthPicker").value) $("monthPicker").value=now;
  $("monthPicker").onchange=render;
  // Hiệu ứng macOS: stagger cho các thẻ khi mở app
  document.querySelectorAll(".anim").forEach((el,i)=>{ el.style.animationDelay=(i*0.07)+"s"; });
  render();
}
function showTab(tab,btn){
  curTab=tab;
  ["overview","trans","envelopes","cats","stats","settings"].forEach(t=>{ const el=$("tab-"+t); if(el){ el.classList.toggle("hidden",t!==tab); if(t===tab){ el.classList.remove("tab-enter"); void el.offsetWidth; el.classList.add("tab-enter"); } } });
  document.querySelectorAll(".nav-item").forEach(b=>b.classList.toggle("active", b.dataset.tab===tab));
  // Nếu bấm Thêm ở bottom nav -> mở Cài đặt, nhưng nút Danh mục/Thống kê trong Quick vẫn chạy đúng vì chúng gọi showTab('cats'/'stats')
  window.scrollTo({top:0,behavior:"smooth"});
  render();
}
function openModal(type){
  editId=null; if(type) setType(type); else setType("Chi");
  $("modalTitle").textContent="Thêm giao dịch";
  $("fDate").value=new Date().toISOString().slice(0,10);
  $("fAmount").value=""; $("fNote").value="";
  fillSelects(); $("modal").classList.remove("hidden"); setTimeout(()=>$("fAmount").focus(),350);
}
function openIncomeModal(who){
  const amount=prompt("Nhập thu nhập mới của "+who+" (VND, chỉ nhập số):");
  if(amount===null) return; const n=parseInt(String(amount).replace(/\D/g,""))||0;
  const d=currentMonth(); const cat = who==="Chồng" ? "Lương chồng" : "Lương vợ";
  DB.transactions = DB.transactions.filter(t=>!(t.type==="Thu"&&t.person===who&&monthOf(t.date)===d&&t.cat===cat));
  DB.transactions.push({id:Date.now(),type:"Thu",person:who,cat:cat,amount:n,date:d+"-05",note:"Thu nhập "+who,envelope:""});
  saveDB(); render(); alert("Đã cập nhật thu nhập "+who+": "+fmt(n));
}
function closeModal(){ $("modal").classList.add("hidden"); }
function setType(t){ curType=t; $("btnThu").className = t==="Thu" ? "active-thu" : ""; $("btnChi").className = t==="Chi" ? "active-chi" : ""; fillSelects(); }
function fillSelects(){
  const cats = DB.categories[curType]||[];
  $("fCat").innerHTML = cats.map(c=>`<option>${c}</option>`).join("") || `<option>Khác</option>`;
  $("fEnvelope").innerHTML = `<option value="">— Không chọn hũ —</option>` + DB.envelopes.map(e=>`<option>${e.name}</option>`).join("");
  const fc=$("filterCat"); if(fc){ const cur=fc.value; fc.innerHTML=`<option value="">Tất cả danh mục</option>`+[...new Set(DB.transactions.map(t=>t.cat))].map(c=>`<option>${c}</option>`).join(""); fc.value=cur; }
  $("fPerson").innerHTML = `<option>${DB.names.husband}</option><option>${DB.names.wife}</option><option>Chung</option>`;
}
function saveTx(){
  const amount=parseInt($("fAmount").value)||0; if(!amount) return alert("Nhập số tiền!");
  const tx={id:editId||Date.now(),type:curType,person:$("fPerson").value,cat:$("fCat").value,amount:amount,date:$("fDate").value||new Date().toISOString().slice(0,10),note:$("fNote").value||"",envelope:$("fEnvelope").value||""};
  if(editId){ const i=DB.transactions.findIndex(t=>t.id===editId); if(i>=0) DB.transactions[i]=tx; } else DB.transactions.push(tx);
  saveDB(); closeModal(); render();
}
function editTx(id){ const t=DB.transactions.find(x=>x.id===id); if(!t) return; editId=id; setType(t.type); $("modalTitle").textContent="Sửa giao dịch"; $("fPerson").value=t.person; fillSelects(); $("fCat").value=t.cat; $("fEnvelope").value=t.envelope||""; $("fAmount").value=t.amount; $("fDate").value=t.date; $("fNote").value=t.note; $("modal").classList.remove("hidden"); }
function delTx(id){ if(!confirm("Xóa giao dịch này?")) return; DB.transactions=DB.transactions.filter(t=>t.id!==id); saveDB(); render(); }
function addEnvelope(){ const name=prompt("Tên hũ mới:"); if(!name) return; const limit=parseInt(prompt("Hạn mức hũ (VND):")||"0")||0; DB.envelopes.push({id:Date.now(),name:name,icon:"🏦",limit:limit}); saveDB(); render(); }
function editEnvelope(id){ const e=DB.envelopes.find(x=>x.id===id); if(!e) return; const name=prompt("Tên hũ:",e.name); if(name===null) return; const limit=parseInt(prompt("Hạn mức (VND):",e.limit)||"0")||0; e.name=name; e.limit=limit; saveDB(); render(); }
function delEnvelope(id){ if(!confirm("Xóa hũ này? Giao dịch cũ vẫn giữ nguyên.")) return; DB.envelopes=DB.envelopes.filter(e=>e.id!==id); saveDB(); render(); }
function addCategory(type){ const name=prompt("Tên danh mục "+type+" mới:"); if(!name) return; if(!DB.categories[type]) DB.categories[type]=[]; DB.categories[type].push(name); saveDB(); render(); }
function delCategory(type,name){ if(!confirm("Xóa danh mục "+name+"?")) return; DB.categories[type]=DB.categories[type].filter(c=>c!==name); saveDB(); render(); }
function saveNames(){ DB.names.husband=$("nameHusband").value||"Chồng"; DB.names.wife=$("nameWife").value||"Vợ"; saveDB(); render(); alert("Đã lưu tên!"); }
function exportData(){ const blob=new Blob([JSON.stringify(DB,null,2)],{type:"application/json"}); const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="chi-tieu-backup.json"; a.click(); }
function importData(ev){ const f=ev.target.files[0]; if(!f) return; const r=new FileReader(); r.onload=()=>{ try{ DB=JSON.parse(r.result); saveDB(); render(); alert("Đã nhập dữ liệu!"); }catch(e){ alert("File không đúng định dạng!"); } }; r.readAsText(f); }
function resetData(){ if(!confirm("Xóa hết về mặc định?")) return; DB=JSON.parse(JSON.stringify(DEFAULT_DATA)); saveDB(); render(); }
function txInMonth(m){ return DB.transactions.filter(t=>monthOf(t.date)===m); }
function render(){
  const m=currentMonth(); $("monthLabelTop").textContent=m; $("nameHusband").value=DB.names.husband; $("nameWife").value=DB.names.wife;
  const txs=txInMonth(m);
  const incH=txs.filter(t=>t.type==="Thu"&&(t.person==="Chồng"||t.person===DB.names.husband)).reduce((s,t)=>s+t.amount,0);
  const incW=txs.filter(t=>t.type==="Thu"&&(t.person==="Vợ"||t.person===DB.names.wife)).reduce((s,t)=>s+t.amount,0);
  const totalIn=txs.filter(t=>t.type==="Thu").reduce((s,t)=>s+t.amount,0);
  const totalOut=txs.filter(t=>t.type==="Chi").reduce((s,t)=>s+t.amount,0);
  const bal=totalIn-totalOut;
  $("incHusband").textContent=fmt(incH); $("incWife").textContent=fmt(incW);
  $("incHusbandCount").textContent=txs.filter(t=>t.type==="Thu"&&(t.person==="Chồng"||t.person===DB.names.husband)).length+" khoản thu";
  $("incWifeCount").textContent=txs.filter(t=>t.type==="Thu"&&(t.person==="Vợ"||t.person===DB.names.wife)).length+" khoản thu";
  $("totalIn").textContent=fmt(totalIn); $("totalOut").textContent=fmt(totalOut); $("balance").textContent=fmt(bal);
  $("monthLabel1").textContent="Tháng "+m; $("expenseRatio").textContent= totalIn? Math.round(totalOut/totalIn*100)+"% thu nhập" : "Chưa có thu";
  const bar=$("balanceBar"); const pct= totalIn? Math.max(4,Math.min(100,bal/totalIn*100)) : 50; bar.style.setProperty("--w",pct+"%"); bar.style.width=pct+"%";
  $("balanceNote").textContent = bal>=0 ? "Tiết kiệm tốt ✨" : "Đang vượt chi ⚠️";
  const top=[...txs.filter(t=>t.type==="Chi")].sort((a,b)=>b.amount-a.amount).slice(0,3);
  $("top3").innerHTML = top.length? top.map(t=>`<div class="tx-item"><div class="tx-ic">${CAT_ICONS[t.cat]||"💰"}</div><div><b>${t.note||t.cat}</b><small>${t.date} • ${t.cat}</small></div><div class="tx-amt">${fmt(t.amount)}</div></div>`).join("") : `<p class="note">Chưa có khoản chi nào tháng này.</p>`;
  const envHTML = DB.envelopes.map(e=>{
    const spent=txs.filter(t=>t.type==="Chi"&&t.envelope===e.name).reduce((s,t)=>s+t.amount,0);
    const p=e.limit? Math.min(100,Math.round(spent/e.limit*100)):0;
    return `<div class="env-card"><div style="display:flex;justify-content:space-between"><span style="font-size:22px">${e.icon||"🏦"}</span><span style="font-size:11px;background:#FFF0F6;padding:4px 8px;border-radius:999px;font-weight:800;color:#FF2D78">${p}%</span></div><b>${e.name}</b><small style="display:block">${fmt(spent)} / ${fmt(e.limit)}</small><div class="env-progress"><div style="--w:${p}%;width:${p}%"></div></div><div class="tx-actions"><button class="mini-btn" onclick="editEnvelope(${e.id})">Sửa</button><button class="mini-btn" onclick="delEnvelope(${e.id})">Xóa</button></div></div>`;
  }).join("");
  $("envelopeOverview").innerHTML=envHTML; $("envelopeList").innerHTML=envHTML || `<p class="note">Chưa có hũ nào.</p>`;
  const q=($("searchTx").value||"").toLowerCase(); const fc=$("filterCat").value; const fp=$("filterPerson").value; const ft=$("filterType").value;
  let list=[...txs].sort((a,b)=>b.date.localeCompare(a.date));
  if(q) list=list.filter(t=>(t.note+" "+t.cat).toLowerCase().includes(q));
  if(fc) list=list.filter(t=>t.cat===fc); if(fp) list=list.filter(t=>t.person===fp); if(ft) list=list.filter(t=>t.type===ft);
  $("txList").innerHTML = list.length? list.map(t=>`<div class="tx-item"><div class="tx-ic">${CAT_ICONS[t.cat]||(t.type==="Thu"?"💰":"💸")}</div><div><b>${t.note||t.cat}</b><small>${t.date} • ${t.person} • ${t.cat}${t.envelope?" • "+t.envelope:""}</small></div><div class="tx-amt ${t.type==="Thu"?"green":"red"}">${t.type==="Thu"?"+":"-"}${fmt(t.amount)}<small>${t.type}</small></div><div class="tx-actions"><button class="mini-btn" onclick="editTx(${t.id})">Sửa</button><button class="mini-btn" onclick="delTx(${t.id})">Xóa</button></div></div>`).join("") : `<p class="note">Chưa có giao dịch nào.</p>`;
  $("catIn").innerHTML=(DB.categories.Thu||[]).map(c=>`<div class="cat-row"><span>💰 ${c}</span><button class="mini-btn" onclick="delCategory('Thu','${c}')">Xóa</button></div>`).join("");
  $("catOut").innerHTML=(DB.categories.Chi||[]).map(c=>`<div class="cat-row"><span>${CAT_ICONS[c]||"💸"} ${c}</span><button class="mini-btn" onclick="delCategory('Chi','${c}')">Xóa</button></div>`).join("");
  const months=[]; const now=new Date(); for(let i=11;i>=0;i--){ const d=new Date(now.getFullYear(),now.getMonth()-i,1); months.push(d.toISOString().slice(0,7)); }
  const stats=months.map(mm=>{ const tt=DB.transactions.filter(t=>monthOf(t.date)===mm); return {m:mm,inn:tt.filter(t=>t.type==="Thu").reduce((s,t)=>s+t.amount,0), out:tt.filter(t=>t.type==="Chi").reduce((s,t)=>s+t.amount,0)}; });
  const maxV=Math.max(1,...stats.map(s=>Math.max(s.inn,s.out)));
  $("chartMonthFallback").innerHTML = stats.map((s,idx)=>`<div class="bar-wrap"><div style="display:flex;gap:2px;align-items:flex-end;justify-content:center;height:110px"><div class="bar bar-in" style="--h:${Math.max(4,s.inn/maxV*100)}%;height:${Math.max(4,s.inn/maxV*100)}%;width:10px;animation-delay:${idx*0.05}s"></div><div class="bar bar-out" style="--h:${Math.max(4,s.out/maxV*100)}%;height:${Math.max(4,s.out/maxV*100)}%;width:10px;animation-delay:${idx*0.07}s"></div></div><small>${s.m.slice(5)}</small></div>`).join("");
  const catMap={}; txs.filter(t=>t.type==="Chi").forEach(t=>catMap[t.cat]=(catMap[t.cat]||0)+t.amount);
  $("catLegend").innerHTML = Object.entries(catMap).map(([k,v])=>`<span>${CAT_ICONS[k]||"•"} ${k}: <b>${fmt(v)}</b></span>`).join("") || `<span>Chưa có chi tiêu</span>`;
  const allMonths={}; DB.transactions.forEach(t=>{ const mm=monthOf(t.date); if(!allMonths[mm]) allMonths[mm]={inn:0,out:0}; if(t.type==="Thu") allMonths[mm].inn+=t.amount; else allMonths[mm].out+=t.amount; });
  const arr=Object.entries(allMonths).map(([m,v])=>({m,...v,save:v.inn-v.out}));
  if(arr.length){ $("bestIn").textContent = [...arr].sort((a,b)=>b.inn-a.inn)[0].m+" • "+fmt(Math.max(...arr.map(a=>a.inn))); $("bestOut").textContent=[...arr].sort((a,b)=>b.out-a.out)[0].m+" • "+fmt(Math.max(...arr.map(a=>a.out))); $("bestSave").textContent=[...arr].sort((a,b)=>b.save-a.save)[0].m+" • "+fmt(Math.max(...arr.map(a=>a.save))); }
  $("monthTable").innerHTML=`<table><tr><th>Tháng</th><th>Thu</th><th>Chi</th><th>Còn lại</th></tr>${Object.entries(allMonths).sort().reverse().map(([m,v])=>`<tr><td>${m}</td><td>${fmt(v.inn)}</td><td style="color:#FF1744">${fmt(v.out)}</td><td style="font-weight:800">${fmt(v.inn-v.out)}</td></tr>`).join("")}</table>`;
  fillSelects();
}
document.addEventListener("DOMContentLoaded",init);
// Đóng modal khi bấm ra ngoài
document.addEventListener("click",e=>{ if(e.target.id==="modal") closeModal(); });
