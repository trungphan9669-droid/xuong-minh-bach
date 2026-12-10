/* Xưởng Minh Bạch · store-cloud.js — lưu dữ liệu trên Supabase (bản đầy đủ).
   Dùng lại toàn bộ hàm nghiệp vụ của store-local.js, chỉ thay chỗ lưu:
   mỗi lần ghi gửi cả sổ lô lên máy chủ kèm số phiên bản để tránh ghi đè. */
(function(){
const C=window.XMB_CONFIG||{};
if(!window.supabase||!C.url||!C.anonKey||C.anonKey.startsWith('__'))throw new Error('Chưa cấu hình Supabase trong js/config.js');
const sb=window.supabase.createClient(C.url,C.anonKey);
let csId=null,ver=0,user=null,dsCoSo=[],booted=false;
const msg=e=>{const m=(e&&(e.message||e.error_description))||String(e);return m.replace(/^XUNG_DOT:\s*/,'')};

function congKhai(){
  const nccOn=!!S.caiDat.congKhaiNcc;
  return S.lo.filter(l=>l.loai==='TP').map(l=>{
    const s=sp(l.spId);const t=truyNguoc(l);
    return {ma:l.ma,thong_tin:{
      coSo:S.caiDat.tenCS||'',diaChi:S.caiDat.diaChi||'',
      sanPham:s.ten,dvt:s.dvt||'',gtin:s.gtin||'',soCB:s.soCB||'',
      nsx:l.nsx||'',hsd:l.hsd||'',trangThai:l.trangThai,
      kcs:l.kcs?{kq:l.kcs.kq,ngay:l.kcs.ngay}:null,
      nguyenLieu:t?t.vao.filter(v=>v.lo).map(v=>{const x=v.lo;const o={ten:vt(x.vtId).ten,loai:vt(x.vtId).loai||'',ngayNhap:x.ngay};if(nccOn){o.ncc=dt(x.nccId).ten;o.loNcc=x.loNcc||''}return o}):[]
    }};
  });
}

async function tai(){
  const {data,error}=await sb.from('xmb_du_lieu').select('du_lieu,phien_ban').eq('co_so_id',csId).single();
  if(error)throw error;S=data.du_lieu;ver=data.phien_ban;
}
async function luu(){
  const {data,error}=await sb.rpc('xmb_luu',{p_co_so:csId,p_du_lieu:S,p_phien_ban:ver,p_cong_khai:congKhai()});
  if(error){const m=msg(error);if(/dữ liệu vừa được người khác cập nhật/.test(m)){await tai();throw {taiLai:true,m:'Dữ liệu vừa được người khác cập nhật. Mình đã tải bản mới nhất, bạn thao tác lại nhé.'}}throw m}
  ver=data;
}
/* Ghi: chạy nghiệp vụ trên bản sao, lưu lên máy chủ; lỗi thì trả lại trạng thái cũ */
async function ghi(fn){
  const truoc=JSON.stringify(S);let r;
  try{r=fn();await luu();return r}catch(e){if(e&&e.taiLai)throw e.m;S=JSON.parse(truoc);throw typeof e==='string'?e:msg(e)}
}

/* ===== Màn hình đăng nhập / chọn cơ sở ===== */
const card=h=>{$('#view').innerHTML=`<div class="card" style="max-width:460px;margin:40px auto">${h}</div>`;document.getElementById('nav').innerHTML='';const v=document.querySelector('.side .ver');if(v)v.textContent='Bản đầy đủ · Supabase'};
function manDangNhap(tb){
  card(`<h2>Đăng nhập Xưởng Minh Bạch</h2><p class="mute small">Bản đầy đủ lưu dữ liệu trên máy chủ, dùng được trên nhiều máy. Muốn thử trước? <a href="index.html">Mở bản dùng thử</a>.</p>
  ${tb?`<p class="small" style="color:var(--bad,#c0392b)">${esc(tb)}</p>`:''}
  <form id="fDN"><label>Email<input id="dnEmail" type="email" required autocomplete="email"></label>
  <label>Mật khẩu<input id="dnPass" type="password" required minlength="8" autocomplete="current-password"></label>
  <div class="row" style="margin-top:12px;gap:8px"><button class="btn p" type="submit">Đăng nhập</button><button class="btn" type="button" data-act="dangKy">Tạo tài khoản mới</button></div>
  <p class="small" style="margin-top:10px"><a href="#" data-act="quenMK">Quên mật khẩu?</a></p></form>`);
}
function manTaoCoSo(){
  card(`<h2>Tạo cơ sở đầu tiên</h2><p class="mute small">Đăng nhập: ${esc(user.email)}</p>
  <form id="fCS"><label>Tên cơ sở / xưởng<input id="csTen" required maxlength="200" placeholder="VD: Xưởng nước giải khát Suối Mây"></label>
  <label style="display:flex;gap:8px;align-items:center;margin-top:10px"><input type="checkbox" id="csMau" style="width:auto"> Nạp dữ liệu mẫu để bấm thử</label>
  <div class="row" style="margin-top:12px;gap:8px"><button class="btn p" type="submit">Tạo cơ sở</button><button class="btn" type="button" data-act="dangXuat">Đăng xuất</button></div></form>`);
}
async function vaoCoSo(id){csId=id;try{localStorage.setItem('xmb_cs',id)}catch(e){}await tai();if(!booted){booted=true;window.addEventListener('hashchange',render)}render()}
async function sauDangNhap(){
  const {data:{user:u}}=await sb.auth.getUser();user=u;if(!user){manDangNhap();return false}
  const {data,error}=await sb.from('xmb_co_so').select('id,ten').order('tao_luc');if(error)throw error;dsCoSo=data||[];
  if(!dsCoSo.length){manTaoCoSo();return false}
  let nho=null;try{nho=localStorage.getItem('xmb_cs')}catch(e){}
  await vaoCoSo((dsCoSo.find(c=>c.id===nho)||dsCoSo[0]).id);return true;
}

const goc=window.DB;
window.DB={
  kind:'cloud',get label(){return 'Bản đầy đủ · '+(user?user.email:'')},
  async init(){await sauDangNhap();return false},
  async nhapNL(o){return ghi(()=>nhapNL(o).ma)},
  async kcsLo(id,kq,g){return ghi(()=>kcsLo(id,kq,g))},
  async taoMe(o){return ghi(()=>taoMe(o).ma)},
  async hoanThanhMe(id,sl,nsx){return ghi(()=>hoanThanhMe(id,sl,nsx).ma)},
  async xuatBan(o){return ghi(()=>{const so='PX-'+yymmdd(o.ngay)+'-'+pad(new Set(S.gd.filter(g=>g.loai==='XUAT_BAN'&&g.ngay===o.ngay).map(g=>g.soPhieu)).size+1);xuatBan({...o,soPhieu:so});return so})},
  async thuHoi(ids){return ghi(()=>{ids.forEach(i=>lo(i).trangThai='thu_hoi');log('Thu hồi',ids.map(i=>lo(i).ma).join(', '))})},
  async themVatTu(o){return ghi(()=>{if(S.vatTu.some(v=>v.ma===o.ma))throw'Mã đã tồn tại';const x={id:uid(),...o};S.vatTu.push(x);log('Thêm vật tư',o.ma);return x.id})},
  async themSanPham(o){return ghi(()=>{if(S.sanPham.some(v=>v.ma===o.ma))throw'Mã đã tồn tại';const x={id:uid(),ruiRo:'cao',...o};S.sanPham.push(x);log('Thêm sản phẩm',o.ma);return x.id})},
  async themDoiTac(o){return ghi(()=>{if(S.doiTac.some(v=>v.ma===o.ma))throw'Mã đã tồn tại';const x={id:uid(),...o};S.doiTac.push(x);log('Thêm đối tác',o.ma);return x.id})},
  async themCT(spId,vtId,dm){return ghi(()=>{(S.congThuc[spId]=S.congThuc[spId]||[]).push({vtId,dm});log('Sửa công thức',sp(spId).ten)})},
  async xoaCT(spId,i){return ghi(()=>{S.congThuc[spId].splice(i,1);log('Sửa công thức',sp(spId).ten)})},
  async luuCaiDat(o){return ghi(()=>{Object.assign(S.caiDat,o);log('Đổi cài đặt',S.caiDat.tenCS)})},
  async reset(kieu){const ten=S.caiDat.tenCS;return ghi(()=>{if(kieu==='mau')seed();else{S=blank();S.caiDat.tenCS=ten;log('Khởi tạo','Dữ liệu trống')}S.caiDat.nguoi=user.email})},
  async restore(txt){const o=JSON.parse(txt);if(!o||o.v!==1||!Array.isArray(o.lo))throw'Dữ liệu không hợp lệ';return ghi(()=>{S=o;log('Khôi phục dữ liệu','Từ bản sao lưu')})},
  linkTraCuu(l){if(!l||l.loai!=='TP')return '';const u=new URL('tra-cuu.html',location.href);u.search='';u.hash='';u.searchParams.set('cs',csId);u.searchParams.set('lo',l.ma);return u.toString()},
  viewDuLieu(){
    return head('Dữ liệu &amp; cài đặt','Dữ liệu lưu trên máy chủ Supabase. Mọi người được thêm vào cơ sở đều thấy cùng một sổ lô.')+
    `<div class="card"><h2>Tài khoản</h2><p>Đăng nhập: <b>${esc(user.email)}</b></p>
    ${dsCoSo.length>1?`<label>Cơ sở đang dùng<select id="csChon">${dsCoSo.map(c=>`<option value="${esc(c.id)}"${c.id===csId?' selected':''}>${esc(c.ten)}</option>`).join('')}</select></label>`:''}
    <div class="row" style="gap:8px;margin-top:12px"><button class="btn" data-act="csMoi">Tạo cơ sở khác</button><button class="btn" data-act="dangXuat">Đăng xuất</button></div></div>`+
    `<div class="card"><h2>Cài đặt cơ sở</h2><form id="fCD">
      <label>Tên cơ sở<input id="cdTen" value="${esc(S.caiDat.tenCS)}"></label>
      <label>Mã nhà máy (1 chữ, dùng trong mã lô)<input id="cdMa" maxlength="2" value="${esc(S.caiDat.maNM)}"></label>
      <label>Địa chỉ<input id="cdDc" value="${esc(S.caiDat.diaChi)}"></label>
      <label>Tên người thao tác<input id="cdNg" value="${esc(S.caiDat.nguoi)}"></label>
      <label style="display:flex;gap:8px;align-items:center"><input type="checkbox" id="cdNcc" style="width:auto"${S.caiDat.congKhaiNcc?' checked':''}> Hiện tên nhà cung cấp và lô NCC trên trang tra cứu công khai</label>
      <button class="btn p" style="margin-top:10px">Lưu cài đặt</button></form></div>`+
    `<div class="card"><h2>Sao lưu</h2><div class="row" style="gap:8px"><button class="btn" data-act="bkFile">Tải file sao lưu (.json)</button><button class="btn" data-act="bkCopy">Sao chép dữ liệu</button><button class="btn" data-act="csv">Sao chép sổ giao dịch (CSV)</button></div>
    <p class="small mute" style="margin-top:10px">Khôi phục từ file sao lưu</p><input type="file" id="rsFile" accept=".json,application/json">
    <div class="row" style="gap:8px;margin-top:12px"><button class="btn d" data-act="trong">Xóa hết, bắt đầu dùng thật</button><button class="btn" data-act="mau">Nạp dữ liệu mẫu</button></div></div>`;
  },
  async onSubmit(f){
    if(f==='fDN'){try{const {error}=await sb.auth.signInWithPassword({email:val('dnEmail').trim(),password:val('dnPass')});if(error)throw error;await sauDangNhap()}catch(e){manDangNhap(/Invalid login/i.test(msg(e))?'Sai email hoặc mật khẩu.':/not confirmed/i.test(msg(e))?'Email chưa được xác nhận. Hãy bấm đường dẫn trong thư Supabase gửi tới.':msg(e))}}
    if(f==='fCS'){const ten=val('csTen').trim();const mau=document.getElementById('csMau').checked;
      try{if(mau)seed();else S=blank();S.mau=mau;S.caiDat.tenCS=ten;S.caiDat.nguoi=user.email;
        const {data,error}=await sb.rpc('xmb_tao_co_so',{p_ten:ten,p_du_lieu:S});if(error)throw error;
        dsCoSo.push({id:data,ten});await vaoCoSo(data);toast('Đã tạo cơ sở '+ten)}catch(e){toast(msg(e))}}
  },
  async onAct(a){
    if(a==='dangKy'){const email=val('dnEmail').trim(),pw=val('dnPass');if(!email||pw.length<8)return toast('Nhập email và mật khẩu từ 8 ký tự');
      const {data,error}=await sb.auth.signUp({email,password:pw,options:{emailRedirectTo:location.href.split('#')[0]}});
      if(error)return manDangNhap(msg(error));if(data.session){await sauDangNhap()}else manDangNhap('Đã gửi thư xác nhận tới '+email+'. Bấm đường dẫn trong thư rồi quay lại đăng nhập.')}
    if(a==='quenMK'){const email=val('dnEmail').trim();if(!email)return toast('Nhập email trước');const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.href.split('#')[0]});toast(error?msg(error):'Đã gửi thư đặt lại mật khẩu')}
    if(a==='dangXuat'){await sb.auth.signOut();location.hash='';location.reload()}
    if(a==='csMoi'){manTaoCoSo()}
  }
};
document.addEventListener('change',async e=>{if(e.target.id==='csChon'){try{await vaoCoSo(e.target.value);toast('Đã chuyển cơ sở')}catch(err){toast(msg(err))}}});
/* Đặt lại mật khẩu từ thư */
sb.auth.onAuthStateChange(async(ev)=>{if(ev==='PASSWORD_RECOVERY'){const pw=prompt('Nhập mật khẩu mới (từ 8 ký tự):');if(pw&&pw.length>=8){const {error}=await sb.auth.updateUser({password:pw});toast(error?msg(error):'Đã đổi mật khẩu')}}});
})();
