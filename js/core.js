/* Xưởng Minh Bạch · core.js — tiện ích và hàm đọc dữ liệu dùng chung (bản dùng thử và bản Supabase) */
/* ===== Tiện ích ===== */
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const dstr=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today=()=>dstr(new Date());
const pd=s=>{const [y,m,d]=String(s).split('-').map(Number);return new Date(y,m-1,d)};
const addDays=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return dstr(d)};
const diffDays=(a,b)=>Math.round((pd(a)-pd(b))/864e5);
const vnd=s=>s?s.split('-').reverse().join('/'):'';
const yymmdd=s=>s.slice(2).replace(/-/g,'');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const fmt=n=>(Math.round((+n||0)*1000)/1000).toLocaleString('vi-VN',{maximumFractionDigits:3});
const pnum=s=>{s=String(s??'').trim().replace(/\./g,'').replace(',','.');const n=parseFloat(s);return isNaN(n)?0:n};
const fmtInput=el=>{let v=el.value.replace(/[^\d,]/g,'');const [i,...rest]=v.split(',');const ip=(i||'').replace(/^0+(?=\d)/,'').replace(/\B(?=(\d{3})+(?!\d))/g,'.');el.value=rest.length?ip+','+rest.join('').slice(0,3):ip};

let S={v:1,mau:false,caiDat:{tenCS:'',maNM:'A',diaChi:'',nguoi:''},vatTu:[],sanPham:[],doiTac:[],congThuc:{},lo:[],me:[],gd:[],nhatKy:[]};
/* ===== Dữ liệu ===== */
const by=(arr,id)=>S[arr].find(x=>x.id===id);
const vt=id=>by('vatTu',id)||{ten:'?',dvt:''};
const sp=id=>by('sanPham',id)||{ten:'?',dvt:''};
const dt=id=>by('doiTac',id)||{ten:'—'};
const lo=id=>by('lo',id);
const ton=id=>S.gd.reduce((s,g)=>g.loId===id?s+g.sl:s,0);
const tenHang=l=>l.loai==='NL'?vt(l.vtId).ten:sp(l.spId).ten;
const dvtHang=l=>l.loai==='NL'?vt(l.vtId).dvt:sp(l.spId).dvt;
const nn=(prefix)=>pad(S.lo.concat(S.me).filter(x=>x.ma.startsWith(prefix)).length+1);
const ST={cho_kcs:['Chờ KCS','b-wait'],dat:['Đạt','b-ok'],khoa:['Không đạt · khóa','b-bad'],thu_hoi:['Thu hồi','b-bad'],mo:['Đang chạy','b-info'],dong:['Hoàn thành','b-ok']};
const badge=s=>`<span class="bd ${ST[s][1]}">${ST[s][0]}</span>`;
const hetHan=l=>l.hsd&&diffDays(l.hsd,today())<0;


/* ===== Hàm đọc: gợi ý FEFO, truy vết ===== */
function goiYFEFO(spId,slKH,ngay){
  const ct=S.congThuc[spId]||[];const out=[];
  for(const d of ct){
    let can=Math.round(d.dm*slKH*1000)/1000;
    const los=S.lo.filter(l=>l.loai==='NL'&&l.vtId===d.vtId&&l.trangThai==='dat'&&ton(l.id)>0&&!(l.hsd&&l.hsd<ngay)).sort((a,b)=>(a.hsd||'9999').localeCompare(b.hsd||'9999'));
    const rows=[];for(const l of los){if(can<=0)break;const lay=Math.min(can,ton(l.id));rows.push({loId:l.id,sl:Math.round(lay*1000)/1000});can-=lay}
    out.push({vtId:d.vtId,can:Math.round(d.dm*slKH*1000)/1000,thieu:Math.max(0,Math.round(can*1000)/1000),rows});
  }
  return out;
}
function phanBoXuat(spId,sl,ngay){
  const los=S.lo.filter(l=>l.loai==='TP'&&l.spId===spId&&l.trangThai==='dat'&&ton(l.id)>0&&!(l.hsd&&l.hsd<ngay)).sort((a,b)=>a.hsd.localeCompare(b.hsd));
  const rows=[];let con=sl;for(const l of los){if(con<=0)break;const lay=Math.min(con,ton(l.id));rows.push({loId:l.id,sl:lay});con-=lay}
  return {rows,thieu:Math.max(0,con)};
}
function truyNguoc(l){ /* lô TP -> mẻ -> lô NL -> NCC */
  const m=by('me',l.meId);if(!m)return null;
  return {me:m,vao:m.vao.map(v=>({lo:lo(v.loId),sl:v.sl}))};
}
function truyXuoi(l){ /* lô NL -> mẻ -> lô TP -> khách */
  const tps=l.loai==='TP'?[l]:S.me.filter(m=>m.vao.some(v=>v.loId===l.id)).map(m=>m.loTpId?lo(m.loTpId):{ma:'(mẻ '+m.ma+' đang chạy)',chuaXong:true,meMa:m.ma});
  return tps.map(t=>{if(t.chuaXong)return {tp:t,giao:[],ton:0};const g={};for(const x of S.gd)if(x.loId===t.id&&x.loai==='XUAT_BAN'){const k=x.doiTacId;g[k]=g[k]||{kh:dt(k),sl:0,ngay:[]};g[k].sl-=x.sl;g[k].ngay.push(x.ngay)}return {tp:t,giao:Object.values(g),ton:ton(t.id)}});
}
