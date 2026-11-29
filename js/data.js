// ============================================
// 📦 FILE DỮ LIỆU DUY NHẤT - SỬA SỐ TIỀN Ở ĐÂY
// Đã gắn Google Sheet để lưu chung cho cả nhà
// ============================================
const SHEET_API_URL = "https://script.google.com/macros/s/AKfycbyuIrsxY6-15ageuyQ-mzhUB-UVraQeJaF6LKf517MX1udGlXqZc3X85yMrq6v0civQiA/exec";
let _saveTimer = null;

async function loadFromSheet() {
  if (!SHEET_API_URL || SHEET_API_URL.includes('DAN_LINK')) return;
  try {
    const res = await fetch(SHEET_API_URL);
    const json = await res.json();
    if (json.ok && json.data && json.data.tx) {
      state = json.data;
      localStorage.setItem('gd_chitieu_v2', JSON.stringify(state));
      if (typeof render === 'function') render();
    }
  } catch (e) { console.log('Dùng dữ liệu offline', e); }
}

let state = JSON.parse(localStorage.getItem('gd_chitieu_v2')||'null');
if(!state){
  state={names:{husband:'Chồng',wife:'Vợ'},categories:{Thu:['Lương','Thưởng','Kinh doanh','Khác'],Chi:['Xăng xe','Tiền học cho con','Tiền mua sắm','Ăn uống','Điện nước','Nhà cửa','Khác']},envelopes:[{id:'xang',name:'Xăng xe',budget:1500000,color:'#f59e0b'},{id:'hoc',name:'Tiền học cho con',budget:3000000,color:'#8b5cf6'},{id:'mua',name:'Tiền mua sắm',budget:2000000,color:'#ec4899'},{id:'an',name:'Ăn uống',budget:4000000,color:'#10b981'},{id:'dien',name:'Điện nước',budget:1200000,color:'#3b82f6'},{id:'tk',name:'Tiết kiệm',budget:3000000,color:'#0f766e'}],tx:[]};
  const demo=[
    {type:'Thu',person:'Chồng',cat:'Lương',amount:15000000,date:'2026-09-05',note:'Lương tháng 9',env:''},
    {type:'Thu',person:'Vợ',cat:'Lương',amount:12000000,date:'2026-09-05',note:'Lương tháng 9',env:''},
    {type:'Chi',person:'Chung',cat:'Xăng xe',amount:1200000,date:'2026-09-10',note:'Đổ xăng',env:'xang'},
    {type:'Chi',person:'Chung',cat:'Tiền học cho con',amount:2800000,date:'2026-09-12',note:'Học phí',env:'hoc'},
    {type:'Thu',person:'Chồng',cat:'Lương',amount:15500000,date:'2026-10-05',note:'Lương tháng 10',env:''},
    {type:'Thu',person:'Vợ',cat:'Lương',amount:12500000,date:'2026-10-05',note:'Lương tháng 10',env:''},
    {type:'Chi',person:'Chung',cat:'Tiền mua sắm',amount:1800000,date:'2026-10-15',note:'Mua sắm',env:'mua'},
    {type:'Thu',person:'Chồng',cat:'Lương',amount:16000000,date:'2026-11-05',note:'Lương tháng 11',env:''},
    {type:'Thu',person:'Vợ',cat:'Lương',amount:13000000,date:'2026-11-05',note:'Lương tháng 11',env:''},
    {type:'Chi',person:'Chung',cat:'Xăng xe',amount:900000,date:'2026-11-08',note:'Xăng xe',env:'xang'},
    {type:'Chi',person:'Chung',cat:'Tiền học cho con',amount:2500000,date:'2026-11-10',note:'Học thêm',env:'hoc'},
  ];
  demo.forEach((d,i)=>{d.id=Date.now()+i; state.tx.push(d)});
  if (typeof save === 'function') save(); else localStorage.setItem('gd_chitieu_v2', JSON.stringify(state));
}
