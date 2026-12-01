/* js/data.js - Hũ tiền có thêm: goalName (tên mục tiêu), goalAmount (mục tiêu cần đạt), goalSaved (đã để dành), goalDate (ngày muốn đạt) - CHI SUA SO TIEN / HU / DANH MUC O DAY - GIU NGUYEN CAU TRUC CU */
const DEFAULT_DATA = {
  names:{husband:"Chồng",wife:"Vợ"},
  categories:{Thu:["Lương chồng","Lương vợ","Thưởng","Khác"],Chi:["Ăn uống","Xăng xe","Học phí","Mua sắm","Điện nước","Giải trí"]},
  envelopes:[{id:1,name:"Xăng xe",icon:"⛽",limit:1500000},{id:2,name:"Học phí",icon:"🎓",limit:3000000},{id:3,name:"Mua sắm",icon:"🛍️",limit:2000000},{id:4,name:"Ăn uống",icon:"🍜",limit:4000000}],
  transactions:[
    {id:1,type:"Thu",person:"Chồng",cat:"Lương chồng",amount:15000000,date:"2026-11-05",note:"Lương tháng 11",envelope:""},
    {id:2,type:"Thu",person:"Vợ",cat:"Lương vợ",amount:12000000,date:"2026-11-05",note:"Lương tháng 11",envelope:""},
    {id:3,type:"Chi",person:"Chung",cat:"Ăn uống",amount:850000,date:"2026-11-10",note:"Đi chợ tuần",envelope:"Ăn uống"},
    {id:4,type:"Chi",person:"Chồng",cat:"Xăng xe",amount:500000,date:"2026-11-12",note:"Đổ xăng",envelope:"Xăng xe"}
  ]
};
let DB = JSON.parse(localStorage.getItem("chiTieuDB")||"null") || JSON.parse(JSON.stringify(DEFAULT_DATA));
function saveDB(){ localStorage.setItem("chiTieuDB", JSON.stringify(DB)); }
const CAT_ICONS={ "Ăn uống":"🍜","Xăng xe":"⛽","Học phí":"🎓","Mua sắm":"🛍️","Điện nước":"💡","Giải trí":"🎬","Lương chồng":"💼","Lương vợ":"💼","Thưởng":"🎁","Khác":"💰" };
const CAT_COLORS={ "Ăn uống":"#FFE9F0","Xăng xe":"#FFF0C8","Học phí":"#EDE2FF","Mua sắm":"#DCEEFF","Điện nước":"#D9F7E8","Giải trí":"#FFE8D6" };
