/* js/features.js - THEM CHUC NANG MOI O DAY (chi sua file nay)
   Moi chuc nang la 1 khoi addFeature({...}) tu chua: giao dien (html) + mau rieng (css) + logic.
   Khong can sua Index.html / Style.css / App.js.

   Cac truong cua 1 khoi:
     id     : ten khong dau, khong trung nhau (vd "soSanh")
     tab    : hien o tab nao - "overview"(mac dinh) | "trans" | "envelopes" | "cats" | "stats" | "settings"
     css    : (tuy chon) CSS rieng cua chuc nang nay
     html   : c => "<div class='card'>...</div>"   (ve lai moi lan app cap nhat)
     after  : (tuy chon) (box, c) => {...}  chay sau khi ve xong, de gan su kien
   Bien c (du lieu san de dung):
     c.month, c.txs (giao dich thang dang xem, da loc theo quyen), c.totalIn, c.totalOut,
     c.prevMonth, c.prevTxs, c.prevIn, c.prevOut, c.DB, c.fmt (dinh dang tien)
   Ham nut bam goi tu html (onclick="...") viet ngay trong file nay, o ngoai khoi addFeature.
*/
const FEATURES = [];

function addFeature(f){
  FEATURES.push(f);
  if(f.css){ const s = document.createElement("style"); s.textContent = f.css; document.head.appendChild(s); }
}

function featCtx(){
  const month = currentMonth();
  const parts = month.split("-").map(Number);
  const prevMonth = monthStr(new Date(parts[0], parts[1] - 2, 1));
  const txs = txInMonth(month).filter(canSeeTx);
  const prevTxs = txInMonth(prevMonth).filter(canSeeTx);
  const sum = (list, type) => list.filter(t => t.type === type).reduce((s, t) => s + t.amount, 0);
  return { month, txs, totalIn: sum(txs, "Thu"), totalOut: sum(txs, "Chi"),
           prevMonth, prevTxs, prevIn: sum(prevTxs, "Thu"), prevOut: sum(prevTxs, "Chi"), DB, fmt };
}

function featDraw(f, c){
  const host = document.getElementById("tab-" + (f.tab || "overview"));
  if(!host) return;
  let box = document.getElementById("feat-" + f.id);
  if(!box){ box = document.createElement("div"); box.id = "feat-" + f.id; host.appendChild(box); }
  box.innerHTML = f.html(c);
  if(f.after) f.after(box, c);
}

// Moc vao render() cua App.js: moi lan app cap nhat thi cac chuc nang cung duoc ve lai
(function(){
  const baseRender = render;
  render = function(){
    baseRender.apply(this, arguments);
    let c; try{ c = featCtx(); }catch(e){ console.error("features: loi du lieu", e); return; }
    FEATURES.forEach(f => { try{ featDraw(f, c); }catch(e){ console.error("features: loi o chuc nang '" + f.id + "'", e); } });
  };
})();

/* ===================== CAC CHUC NANG ===================== */

/* VI DU (dang chay that o Trang chu): so chi tieu voi thang truoc.
   Khong can thi xoa ca khoi addFeature nay, app van chay binh thuong. */
addFeature({
  id: "soSanh",
  tab: "overview",
  css: ".ss-up{color:var(--red);font-weight:800}.ss-down{color:var(--green);font-weight:800}.ss-row{display:flex;justify-content:space-between;font-size:13px;padding:6px 0}",
  html: c => {
    let verdict;
    if(!c.totalOut) verdict = `<span class="note">Tháng này chưa có khoản chi nào để so sánh.</span>`;
    else if(!c.prevOut) verdict = `<span class="note">Chưa có chi tiêu tháng ${c.prevMonth} để so sánh.</span>`;
    else {
      const d = c.totalOut - c.prevOut;
      verdict = d <= 0 ? `<span class="ss-down">▼ Chi ít hơn ${fmt(-d)} 🎉</span>` : `<span class="ss-up">▲ Chi nhiều hơn ${fmt(d)}</span>`;
    }
    return `<div class="card"><div class="card-head"><h3>📈 So với tháng trước <span>${c.prevMonth} → ${c.month}</span></h3></div>
      <div class="ss-row"><span>Tháng trước</span><b>${fmt(c.prevOut)}</b></div>
      <div class="ss-row"><span>Tháng này</span><b>${fmt(c.totalOut)}</b></div>
      <div class="ss-row">${verdict}</div></div>`;
  }
});
