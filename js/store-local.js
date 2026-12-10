/* Xưởng Minh Bạch · store-local.js — lưu dữ liệu trong trình duyệt (bản dùng thử) */
const KEY='xmb_v1';
const blank=()=>({v:1,mau:false,caiDat:{tenCS:'Cơ sở của tôi',maNM:'A',diaChi:'',nguoi:'Thủ kho'},vatTu:[],sanPham:[],doiTac:[],congThuc:{},lo:[],me:[],gd:[],nhatKy:[]});
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const load=()=>{try{const t=localStorage.getItem(KEY);if(t){const o=JSON.parse(t);if(o&&o.v===1)return o}}catch(e){}return null};
const log=(hd,ct)=>{S.nhatKy.unshift({t:new Date().toLocaleString('vi-VN'),u:S.caiDat.nguoi,hd,ct});if(S.nhatKy.length>500)S.nhatKy.length=500};
/* ===== Nghiệp vụ (kiểm tra quy tắc ngay trên trình duyệt) ===== */
function nhapNL(o){
  if(!o.vtId||!o.nccId)throw'Chọn vật tư và nhà cung cấp.';
  if(!(o.sl>0))throw'Số lượng phải lớn hơn 0.';
  if(o.hsd&&o.nsx&&o.hsd<o.nsx)throw'Hạn sử dụng đang trước ngày sản xuất.';
  const p=`NL-${S.caiDat.maNM}-${yymmdd(o.ngay)}-`;
  const l={id:uid(),ma:p+nn(p),loai:'NL',vtId:o.vtId,nccId:o.nccId,loNcc:o.loNcc||'',nsx:o.nsx||'',hsd:o.hsd||'',ngay:o.ngay,trangThai:'cho_kcs',kcs:null};
  S.lo.push(l);S.gd.push({id:uid(),ngay:o.ngay,loai:'NHAP',loId:l.id,sl:o.sl,doiTacId:o.nccId,ghiChu:o.ghiChu||''});
  log('Nhập nguyên liệu',`${l.ma} · ${vt(o.vtId).ten} · ${fmt(o.sl)} ${vt(o.vtId).dvt}`);return l;
}
function kcsLo(id,kq,ghi,ngay){
  const l=lo(id);if(!l||l.trangThai!=='cho_kcs')throw'Lô này không ở trạng thái chờ KCS.';
  l.trangThai=kq==='dat'?'dat':'khoa';l.kcs={kq,ghi:ghi||'',ngay:ngay||today(),nguoi:S.caiDat.nguoi};
  log('KCS',`${l.ma} · ${kq==='dat'?'Đạt':'Không đạt'}${ghi?' · '+ghi:''}`);
}
function taoMe(o){
  if(!o.spId)throw'Chọn sản phẩm.';if(!(o.slKH>0))throw'Nhập sản lượng kế hoạch.';
  const vao=o.vao.filter(v=>v.sl>0);if(!vao.length)throw'Mẻ phải có ít nhất một lô nguyên liệu (không cho phép lô "mồ côi").';
  const dung={};for(const v of vao){dung[v.loId]=(dung[v.loId]||0)+v.sl}
  for(const id in dung){const l=lo(id);if(l.trangThai!=='dat')throw`Lô ${l.ma} chưa đạt KCS.`;if(dung[id]>ton(id)+1e-9)throw`Lô ${l.ma} chỉ còn ${fmt(ton(id))} ${dvtHang(l)}.`}
  const p=`ME-${S.caiDat.maNM}${o.dc}-${yymmdd(o.ngay)}-C${o.ca}-`;
  const m={id:uid(),ma:p+nn(p),spId:o.spId,slKH:o.slKH,ngay:o.ngay,ca:o.ca,dc:o.dc,vao,trangThai:'mo',loTpId:null,slTT:0};
  S.me.push(m);for(const v of vao)S.gd.push({id:uid(),ngay:o.ngay,loai:'XUAT_SX',loId:v.loId,sl:-v.sl,meId:m.id});
  log('Mở mẻ sản xuất',`${m.ma} · ${sp(o.spId).ten} · KH ${fmt(o.slKH)} · ${vao.length} lô NL`);return m;
}
function hoanThanhMe(id,slTT,nsx){
  const m=by('me',id);if(!m||m.trangThai!=='mo')throw'Mẻ không còn mở.';if(!(slTT>0))throw'Nhập sản lượng thực tế.';
  const s=sp(m.spId);const p=`${S.caiDat.maNM}${yymmdd(nsx)}C${m.ca}`;
  const l={id:uid(),ma:p+nn(p),loai:'TP',spId:m.spId,meId:m.id,nsx,hsd:addDays(nsx,+s.hsdNgay||180),ngay:nsx,trangThai:'cho_kcs',kcs:null};
  S.lo.push(l);S.gd.push({id:uid(),ngay:nsx,loai:'NHAP_TP',loId:l.id,sl:slTT,meId:m.id});
  m.trangThai='dong';m.loTpId=l.id;m.slTT=slTT;
  log('Hoàn thành mẻ',`${m.ma} → lô TP ${l.ma} · ${fmt(slTT)} ${s.dvt}`);return l;
}
function xuatBan(o){
  if(!o.khId)throw'Chọn khách hàng.';if(!o.dong.length)throw'Chưa có dòng hàng.';
  for(const d of o.dong){const l=lo(d.loId);if(l.trangThai!=='dat')throw`Lô ${l.ma} chưa được phép xuất.`;if(d.sl>ton(l.id))throw`Lô ${l.ma} không đủ tồn.`}
  for(const d of o.dong)S.gd.push({id:uid(),ngay:o.ngay,loai:'XUAT_BAN',loId:d.loId,sl:-d.sl,doiTacId:o.khId,soPhieu:o.soPhieu});
  log('Xuất bán',`${o.soPhieu} · ${dt(o.khId).ten} · ${o.dong.length} dòng lô`);
}
/* ===== Dữ liệu mẫu ===== */
function seed(){
  S=blank();S.mau=true;Object.assign(S.caiDat,{tenCS:'Xưởng Nước Giải Khát Suối Mây (mẫu)',maNM:'B',diaChi:'Đường số 3, KCN mẫu',nguoi:'Thủ kho'});
  const V=(ma,ten,dvt,loai)=>{const x={id:uid(),ma,ten,dvt,loai};S.vatTu.push(x);return x};
  const v1=V('VT01','Đường tinh luyện','kg','NL'),v2=V('VT02','Lá trà xanh sấy khô','kg','NL'),v3=V('VT03','Mật ong hoa cà phê','kg','NL'),v4=V('VT04','Nước cốt chanh','lít','NL'),v5=V('BB01','Chai PET 330ml','cái','BB'),v6=V('BB02','Nắp chai 28mm','cái','BB'),v7=V('BB03','Nhãn màng co','cái','BB');
  const P=(ma,ten,dvt,hsd,gtin)=>{const x={id:uid(),ma,ten,dvt,hsdNgay:hsd,gtin,ruiRo:'cao',soCB:''};S.sanPham.push(x);return x};
  const s1=P('SP01','Trà chanh mật ong 330ml','chai',270,'8930000000017'),s2=P('SP02','Trà xanh không đường 330ml','chai',270,'8930000000024');
  S.congThuc[s1.id]=[{vtId:v1.id,dm:0.025},{vtId:v2.id,dm:0.002},{vtId:v3.id,dm:0.008},{vtId:v4.id,dm:0.01},{vtId:v5.id,dm:1},{vtId:v6.id,dm:1},{vtId:v7.id,dm:1}];
  S.congThuc[s2.id]=[{vtId:v2.id,dm:0.0025},{vtId:v5.id,dm:1},{vtId:v6.id,dm:1},{vtId:v7.id,dm:1}];
  const D=(ma,ten,loai,sdt)=>{const x={id:uid(),ma,ten,loai,sdt};S.doiTac.push(x);return x};
  const n1=D('NCC01','Công ty Đường Bình Minh (mẫu)','NCC','0280 000 001'),n2=D('NCC02','HTX Chè Đồi Sương (mẫu)','NCC','0263 000 002'),n3=D('NCC03','Trại ong Hoa Rừng (mẫu)','NCC','0900 000 003'),n4=D('NCC04','Bao bì Phú Tín (mẫu)','NCC','0280 000 004'),n5=D('NCC05','Vườn chanh Tân Hòa (mẫu)','NCC','0900 000 005');
  const k1=D('KH01','Đại lý Phước Thịnh (mẫu)','KH','0900 000 101'),k2=D('KH02','Tạp hóa Cô Ba (mẫu)','KH','0900 000 102');
  D('KH03','Căng tin Trường Hoa Mai (mẫu)','KH','0900 000 103');
  const t=today(),d10=addDays(t,-10),d9=addDays(t,-9),d3=addDays(t,-3),d2=addDays(t,-2),d1=addDays(t,-1);
  const a=nhapNL({vtId:v1.id,nccId:n1.id,loNcc:'BM-2611-07',nsx:addDays(t,-40),hsd:addDays(t,500),sl:500,ngay:d10});
  const b=nhapNL({vtId:v2.id,nccId:n2.id,loNcc:'DS-T11',nsx:addDays(t,-30),hsd:addDays(t,330),sl:40,ngay:d10});
  const c=nhapNL({vtId:v3.id,nccId:n3.id,loNcc:'HR-25',nsx:addDays(t,-20),hsd:addDays(t,25),sl:60,ngay:d10});
  const d=nhapNL({vtId:v4.id,nccId:n5.id,loNcc:'',nsx:d10,hsd:addDays(t,20),sl:80,ngay:d10});
  const e=nhapNL({vtId:v5.id,nccId:n4.id,loNcc:'PT-8821',nsx:addDays(t,-60),hsd:'',sl:12000,ngay:d9});
  const f=nhapNL({vtId:v6.id,nccId:n4.id,loNcc:'PT-8822',nsx:addDays(t,-60),hsd:'',sl:12000,ngay:d9});
  const g=nhapNL({vtId:v7.id,nccId:n4.id,loNcc:'PT-8830',nsx:addDays(t,-45),hsd:'',sl:12000,ngay:d9});
  for(const x of [a,b,c,d,e,f,g])kcsLo(x.id,'dat','Đúng quy cách, có CoA',d9);
  nhapNL({vtId:v3.id,nccId:n3.id,loNcc:'HR-31',nsx:d3,hsd:addDays(t,360),sl:50,ngay:d1});
  const m1=taoMe({spId:s1.id,slKH:3000,ngay:d3,ca:1,dc:1,vao:goiYFEFO(s1.id,3000,d3).flatMap(r=>r.rows)});
  const tp=hoanThanhMe(m1.id,2960,d3);kcsLo(tp.id,'dat','Brix, pH đạt; vi sinh đạt',d2);
  xuatBan({khId:k1.id,ngay:d2,soPhieu:'PX-'+yymmdd(d2)+'-01',dong:[{loId:tp.id,sl:1200}]});
  xuatBan({khId:k2.id,ngay:d1,soPhieu:'PX-'+yymmdd(d1)+'-01',dong:[{loId:tp.id,sl:480}]});
  taoMe({spId:s2.id,slKH:2000,ngay:t,ca:1,dc:2,vao:goiYFEFO(s2.id,2000,t).flatMap(r=>r.rows)});
  S.nhatKy.unshift({t:new Date().toLocaleString('vi-VN'),u:'Hệ thống',hd:'Nạp dữ liệu mẫu',ct:'Xưởng nước giải khát giả định để bấm thử'});
}


/* ===== Giao diện lưu trữ chung (DB) — bản dùng thử ===== */
window.DB={
  kind:'local',label:'Bản dùng thử · dữ liệu lưu trên máy này',
  async init(){S=load();if(!S){seed();save()}return true},
  _w(fn){const r=fn();save();return r},
  async nhapNL(o){return this._w(()=>nhapNL(o).ma)},
  async kcsLo(id,kq,ghi){return this._w(()=>kcsLo(id,kq,ghi))},
  async taoMe(o){return this._w(()=>taoMe(o).ma)},
  async hoanThanhMe(id,sl,nsx){return this._w(()=>hoanThanhMe(id,sl,nsx).ma)},
  async xuatBan(o){return this._w(()=>{const sp='PX-'+yymmdd(o.ngay)+'-'+pad(new Set(S.gd.filter(g=>g.loai==='XUAT_BAN'&&g.ngay===o.ngay).map(g=>g.soPhieu)).size+1);xuatBan({...o,soPhieu:sp});return sp})},
  async thuHoi(ids){return this._w(()=>{ids.forEach(i=>lo(i).trangThai='thu_hoi');log('Thu hồi',ids.map(i=>lo(i).ma).join(', '))})},
  async themVatTu(o){return this._w(()=>{if(S.vatTu.some(v=>v.ma===o.ma))throw'Mã đã tồn tại';const x={id:uid(),...o};S.vatTu.push(x);log('Thêm vật tư',o.ma);return x.id})},
  async themSanPham(o){return this._w(()=>{if(S.sanPham.some(v=>v.ma===o.ma))throw'Mã đã tồn tại';const x={id:uid(),ruiRo:'cao',...o};S.sanPham.push(x);log('Thêm sản phẩm',o.ma);return x.id})},
  async themDoiTac(o){return this._w(()=>{if(S.doiTac.some(v=>v.ma===o.ma))throw'Mã đã tồn tại';const x={id:uid(),...o};S.doiTac.push(x);log('Thêm đối tác',o.ma);return x.id})},
  async themCT(spId,vtId,dm){return this._w(()=>{(S.congThuc[spId]=S.congThuc[spId]||[]).push({vtId,dm});log('Sửa công thức',sp(spId).ten)})},
  async xoaCT(spId,i){return this._w(()=>{S.congThuc[spId].splice(i,1);log('Sửa công thức',sp(spId).ten)})},
  async luuCaiDat(o){return this._w(()=>{Object.assign(S.caiDat,o);log('Đổi cài đặt',S.caiDat.tenCS)})},
  async reset(kieu){if(kieu==='mau')seed();else{S=blank();log('Khởi tạo','Dữ liệu trống')}save()},
  async restore(txt){const o=JSON.parse(txt);if(!o||o.v!==1||!Array.isArray(o.lo))throw'Dữ liệu không hợp lệ';S=o;log('Khôi phục dữ liệu','Từ bản sao lưu');save()},
  linkTraCuu(){return ''}
};
