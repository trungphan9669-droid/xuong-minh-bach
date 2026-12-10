/* Xưởng Minh Bạch · ui.js — giao diện dùng chung; mọi thao tác ghi đi qua window.DB */
/* ===== Giao diện chung ===== */
const VIEWS=[['tong-quan','Tổng quan'],['nhap-nl','Nhập nguyên liệu'],['san-xuat','Sản xuất'],['kho-tp','Kho thành phẩm'],['truy-xuat','Truy xuất · thu hồi'],['tem','Tem QR'],['danh-muc','Danh mục'],['du-lieu','Dữ liệu · cài đặt'],['gioi-thieu','Giới thiệu']];
let cur='tong-quan',sub={};
function toast(m){const t=document.createElement('div');t.className='toast';t.textContent=m;document.body.append(t);setTimeout(()=>{t.style.opacity=0;setTimeout(()=>t.remove(),300)},2600)}
function ask(msg,ok='Đồng ý',danger){return new Promise(res=>{const w=document.createElement('div');w.className='dlg';w.innerHTML=`<div role="dialog" aria-modal="true"><p>${msg}</p><div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn" data-x="0">Hủy</button><button class="btn ${danger?'d':'p'}" data-x="1">${esc(ok)}</button></div></div>`;document.body.append(w);w.querySelector('[data-x="1"]').focus();w.onclick=e=>{const b=e.target.closest('[data-x]');if(b||e.target===w){w.remove();res(b&&b.dataset.x==='1')}}})}
async function run(fn,msg){try{await fn();if(msg)toast(msg);render()}catch(e){toast(typeof e==='string'?e:(e&&e.message)||'Có lỗi xảy ra')}}
const opt=(arr,sel,lab)=>arr.map(x=>`<option value="${esc(x.id)}"${x.id===sel?' selected':''}>${esc(lab(x))}</option>`).join('');
const val=id=>{const el=document.getElementById(id);return el?el.value:''};
function nav(){const ver=document.querySelector('.side .ver');if(ver)ver.textContent='v0.3.0 · '+DB.label;const cho=S.lo.filter(l=>l.trangThai==='cho_kcs').length;document.getElementById('nav').innerHTML=VIEWS.map(([k,t])=>`<a href="#${k}" class="${k===cur?'on':''}">${t}${k==='tong-quan'&&cho?`<span class="n">${cho}</span>`:''}</a>`).join('')}
function head(t,p,extra=''){return `<div class="head"><div><h1>${t}</h1>${p?`<p class="mute">${p}</p>`:''}</div>${extra}</div>`}
function sampleNote(){return S.mau?`<div class="note small"><b>Đang dùng dữ liệu mẫu</b> của một xưởng nước giải khát giả định để bạn bấm thử. Khi sẵn sàng dùng thật, vào <a href="#du-lieu">Dữ liệu · cài đặt</a> và chọn “Bắt đầu với dữ liệu trống”.</div>`:''}

/* ===== Màn hình ===== */
const R={};
R['tong-quan']=()=>{
  const t=today();const cho=S.lo.filter(l=>l.trangThai==='cho_kcs'),mo=S.me.filter(m=>m.trangThai==='mo');
  const sap=S.lo.filter(l=>l.hsd&&ton(l.id)>0&&!['khoa','thu_hoi'].includes(l.trangThai)&&diffDays(l.hsd,t)<=30).sort((a,b)=>a.hsd.localeCompare(b.hsd));
  const khoa=S.lo.filter(l=>['khoa','thu_hoi'].includes(l.trangThai)&&ton(l.id)>0);
  const viec=[...cho.map(l=>[`Kiểm tra KCS lô <span class="code">${esc(l.ma)}</span> · ${esc(tenHang(l))}`,l.loai==='NL'?'nhap-nl':'kho-tp']),...mo.map(m=>[`Đóng mẻ <span class="code">${esc(m.ma)}</span> · ${esc(sp(m.spId).ten)} (mở từ ${vnd(m.ngay)})`,'san-xuat']),...sap.map(l=>[`Lô <span class="code">${esc(l.ma)}</span> ${diffDays(l.hsd,t)<0?'<b>đã hết hạn</b>':'còn '+diffDays(l.hsd,t)+' ngày'} · tồn ${fmt(ton(l.id))} ${esc(dvtHang(l))}`,l.loai==='NL'?'nhap-nl':'kho-tp'])];
  return head(esc(S.caiDat.tenCS),'Mọi lô đều biết từ đâu đến, vào mẻ nào và đã giao cho ai.')+sampleNote()+
  `<div class="grid g4" style="margin-bottom:18px">
   <a class="kpi ${cho.length?'hot':''}" href="#nhap-nl"><b>${cho.length}</b><span>lô chờ KCS</span></a>
   <a class="kpi" href="#san-xuat"><b>${mo.length}</b><span>mẻ đang chạy</span></a>
   <a class="kpi ${sap.length?'hot':''}" href="#kho-tp"><b>${sap.length}</b><span>lô hết hạn trong 30 ngày</span></a>
   <a class="kpi" href="#truy-xuat"><b>${khoa.length}</b><span>lô đang khóa còn tồn</span></a></div>
  <div class="grid g2"><div class="card"><h2>Việc cần xử lý</h2>${viec.length?`<ul style="padding-left:1.2em;margin:0">${viec.map(([v,h])=>`<li style="margin:.45em 0"><a href="#${h}" style="color:var(--ink)">${v}</a></li>`).join('')}</ul>`:'<p class="empty">Không còn việc tồn đọng.</p>'}</div>
  <div class="card"><h2>Hoạt động gần đây</h2>${S.nhatKy.slice(0,8).map(n=>`<div style="padding:6px 0;border-bottom:1px solid var(--line)"><b>${esc(n.hd)}</b> <span class="mute small">· ${esc(n.t)}</span><div class="small">${esc(n.ct)}</div></div>`).join('')||'<p class="empty">Chưa có hoạt động.</p>'}</div></div>`;
};
R['nhap-nl']=()=>{
  const ncc=S.doiTac.filter(d=>d.loai==='NCC');const q=(sub.qNL||'').toLowerCase();
  const rows=S.lo.filter(l=>l.loai==='NL').filter(l=>!q||(l.ma+tenHang(l)+dt(l.nccId).ten+l.loNcc).toLowerCase().includes(q)).sort((a,b)=>b.ngay.localeCompare(a.ngay)||b.ma.localeCompare(a.ma));
  return head('Nhập nguyên liệu, bao bì','Mỗi lần nhận hàng là một lô nội bộ mới. Phiếu nhập này chính là bản ghi truy xuất “một bước trước”.')+
  `<form class="card" id="fNL"><div class="grid g3">
   <label class="f">Vật tư<select id="nlVt" required><option value="">Chọn…</option>${opt(S.vatTu,sub.nlVt,x=>`${x.ma} · ${x.ten} (${x.dvt})`)}</select></label>
   <label class="f">Nhà cung cấp<select id="nlNcc" required><option value="">Chọn…</option>${opt(ncc,sub.nlNcc,x=>x.ten)}</select></label>
   <label class="f">Số lượng<input id="nlSl" class="num" inputmode="decimal" placeholder="0" autocomplete="off"></label>
   <label class="f">Lô của nhà cung cấp<small>in trên bao bì, CoA</small><input id="nlLoNcc" autocomplete="off"></label>
   <label class="f">Ngày sản xuất (NSX)<input id="nlNsx" type="date"></label>
   <label class="f">Hạn sử dụng (HSD)<input id="nlHsd" type="date"></label>
   <label class="f">Ngày nhận<input id="nlNgay" type="date" value="${today()}"></label>
   <label class="f" style="grid-column:span 2">Ghi chú<input id="nlGhi" placeholder="Số hóa đơn, biển số xe…"></label></div>
   <div class="row" style="margin-top:14px"><button class="btn p">Nhập kho &amp; tạo lô</button><span class="hint">Lô mới ở trạng thái “Chờ KCS”, chưa dùng được cho sản xuất.</span></div></form>
  <div class="card"><div class="row" style="justify-content:space-between;margin-bottom:8px"><h2 style="margin:0">Lô nguyên liệu (${rows.length})</h2><input id="qNL" placeholder="Tìm mã lô, tên, NCC…" value="${esc(sub.qNL||'')}" style="max-width:280px"></div>
  ${rows.length?`<div class="scroll"><table class="stack"><thead><tr><th>Mã lô</th><th>Vật tư</th><th>Nhà cung cấp · lô NCC</th><th>Ngày nhận</th><th>HSD</th><th class="r">Tồn</th><th>Trạng thái</th><th></th></tr></thead><tbody>
  ${rows.map(l=>`<tr><td class="code">${esc(l.ma)}</td><td>${esc(tenHang(l))}</td><td>${esc(dt(l.nccId).ten)}${l.loNcc?` · <span class="mute">${esc(l.loNcc)}</span>`:''}</td><td>${vnd(l.ngay)}</td><td>${l.hsd?(hetHan(l)?`<b style="color:var(--bad)">${vnd(l.hsd)}</b>`:vnd(l.hsd)):'—'}</td><td class="r">${fmt(ton(l.id))} ${esc(dvtHang(l))}</td><td>${badge(l.trangThai)}</td>
  <td><div class="row" style="flex-wrap:nowrap">${l.trangThai==='cho_kcs'?`<button class="btn s" data-act="kcsOk" data-id="${l.id}">Đạt</button><button class="btn s d" data-act="kcsNo" data-id="${l.id}">Không đạt</button>`:''}<button class="btn s" data-act="trace" data-id="${l.id}">Truy</button></div></td></tr>`).join('')}</tbody></table></div>`:'<p class="empty">Chưa có lô nào.</p>'}</div>`;
};
let draft=null;
R['san-xuat']=()=>{
  const sps=S.sanPham;if(!draft)draft={spId:sps[0]?.id||'',slKH:0,ngay:today(),ca:1,dc:1,goiY:[]};
  const mo=S.me.filter(m=>m.trangThai==='mo'),xong=S.me.filter(m=>m.trangThai==='dong').sort((a,b)=>b.ngay.localeCompare(a.ngay));
  const ct=S.congThuc[draft.spId]||[];
  const losOf=vtId=>S.lo.filter(l=>l.loai==='NL'&&l.vtId===vtId&&l.trangThai==='dat'&&ton(l.id)>0);
  const gy=draft.goiY.map((g,gi)=>`<tr><td><b>${esc(vt(g.vtId).ten)}</b><div class="small mute">cần ${fmt(g.can)} ${esc(vt(g.vtId).dvt)}${g.thieu?` · <b style="color:var(--bad)">thiếu ${fmt(g.thieu)}</b>`:''}</div></td><td>${g.rows.map((r,ri)=>`<div class="row" style="flex-wrap:nowrap;margin:3px 0"><select data-act="gyLo" data-g="${gi}" data-r="${ri}">${opt(losOf(g.vtId),r.loId,l=>`${l.ma} · tồn ${fmt(ton(l.id))}${l.hsd?' · HSD '+vnd(l.hsd):''}`)}</select><input class="num" data-act="gySl" data-g="${gi}" data-r="${ri}" value="${fmt(r.sl)}" style="width:120px"><button type="button" class="btn s d" data-act="gyDel" data-g="${gi}" data-r="${ri}" aria-label="Bỏ lô">×</button></div>`).join('')||'<span class="mute small">Chưa chọn lô</span>'}<button type="button" class="btn s" data-act="gyAdd" data-g="${gi}" ${losOf(g.vtId).length?'':'disabled'}>+ thêm lô</button></td></tr>`).join('');
  return head('Sản xuất theo mẻ','Mở mẻ = xuất nguyên liệu theo lô. Hệ thống tự gợi ý lô hết hạn trước dùng trước (FEFO) và không cho mở mẻ bằng lô chưa đạt KCS.')+sampleNote()+
  `<div class="card"><h2>Mở mẻ mới</h2><div class="grid g4">
   <label class="f">Sản phẩm<select id="meSp">${opt(sps,draft.spId,x=>x.ten)}</select></label>
   <label class="f">Sản lượng kế hoạch<input id="meSl" class="num" inputmode="decimal" value="${draft.slKH?fmt(draft.slKH):''}" placeholder="0"></label>
   <label class="f">Ngày<input id="meNgay" type="date" value="${draft.ngay}"></label>
   <div class="grid g2"><label class="f">Ca<select id="meCa">${[1,2,3].map(c=>`<option${c==draft.ca?' selected':''}>${c}</option>`).join('')}</select></label><label class="f">Dây chuyền<select id="meDc">${[1,2,3].map(c=>`<option${c==draft.dc?' selected':''}>${c}</option>`).join('')}</select></label></div></div>
   ${!ct.length?`<p class="note small">Sản phẩm này chưa có công thức. Vào <a href="#danh-muc">Danh mục</a> để khai báo định mức.</p>`:draft.slKH>0?`<div class="scroll" style="margin-top:14px"><table class="stack"><thead><tr><th>Nguyên liệu, bao bì</th><th>Lô xuất dùng · số lượng</th></tr></thead><tbody>${gy}</tbody></table></div>
   <div class="row" style="margin-top:14px"><button class="btn p" data-act="moMe">Mở mẻ &amp; xuất nguyên liệu</button><button class="btn" data-act="goiY">Gợi ý lại theo FEFO</button></div>`:'<p class="hint" style="margin-top:10px">Nhập sản lượng kế hoạch, hệ thống sẽ tính lượng nguyên liệu và chọn lô.</p>'}</div>
  <div class="card"><h2>Mẻ đang chạy (${mo.length})</h2>${mo.length?mo.map(m=>`<div class="node" style="margin-bottom:10px"><div class="row" style="justify-content:space-between"><div><span class="code">${esc(m.ma)}</span> · <b>${esc(sp(m.spId).ten)}</b> · KH ${fmt(m.slKH)} ${esc(sp(m.spId).dvt)} ${badge('mo')}<div class="small mute">${m.vao.map(v=>esc(lo(v.loId).ma)+' ('+fmt(v.sl)+')').join(', ')}</div></div>
  <div class="row"><input class="num" id="tt-${m.id}" placeholder="SL thực tế" style="width:140px"><button class="btn s p" data-act="dongMe" data-id="${m.id}">Hoàn thành mẻ</button></div></div></div>`).join(''):'<p class="empty">Không có mẻ nào đang chạy.</p>'}</div>
  <div class="card"><h2>Mẻ đã hoàn thành</h2>${xong.length?`<div class="scroll"><table class="stack"><thead><tr><th>Mã mẻ</th><th>Sản phẩm</th><th>Ngày · ca</th><th class="r">KH</th><th class="r">Thực tế</th><th class="r">Hiệu suất</th><th>Lô thành phẩm</th></tr></thead><tbody>${xong.map(m=>`<tr><td class="code">${esc(m.ma)}</td><td>${esc(sp(m.spId).ten)}</td><td>${vnd(m.ngay)} · ca ${m.ca}</td><td class="r">${fmt(m.slKH)}</td><td class="r">${fmt(m.slTT)}</td><td class="r">${fmt(m.slTT/m.slKH*100)}%</td><td><a class="code" href="#truy-xuat" data-act="trace" data-id="${m.loTpId}">${esc(lo(m.loTpId)?.ma)}</a></td></tr>`).join('')}</tbody></table></div>`:'<p class="empty">Chưa có mẻ hoàn thành.</p>'}</div>`;
};
let xb=null;
R['kho-tp']=()=>{
  const kh=S.doiTac.filter(d=>d.loai==='KH');if(!xb)xb={khId:'',ngay:today(),dong:[]};
  const tps=S.lo.filter(l=>l.loai==='TP').sort((a,b)=>b.ngay.localeCompare(a.ngay));
  const ds=S.sanPham.map(s=>[s,S.lo.filter(l=>l.loai==='TP'&&l.spId===s.id&&l.trangThai==='dat'&&!hetHan(l)).reduce((a,l)=>a+ton(l.id),0)]);
  return head('Kho thành phẩm &amp; xuất bán','Chỉ lô đã đạt KCS và còn hạn mới được xuất. Khi xuất, hệ thống tự chia theo lô hết hạn trước (FEFO) và ghi lại “một bước sau”.')+sampleNote()+
  `<div class="grid g2"><form class="card" id="fXB"><h2>Phiếu xuất bán</h2><div class="grid g2">
   <label class="f">Khách hàng, đại lý<select id="xbKh"><option value="">Chọn…</option>${opt(kh,xb.khId,x=>x.ten)}</select></label>
   <label class="f">Ngày xuất<input id="xbNgay" type="date" value="${xb.ngay}"></label>
   <label class="f">Sản phẩm<select id="xbSp">${ds.map(([s,t])=>`<option value="${s.id}">${esc(s.ten)} — sẵn ${fmt(t)}</option>`).join('')}</select></label>
   <label class="f">Số lượng<input id="xbSl" class="num" inputmode="decimal" placeholder="0"></label></div>
   <div class="row" style="margin-top:12px"><button class="btn">+ Thêm vào phiếu</button></div>
   ${xb.dong.length?`<table style="margin-top:12px"><thead><tr><th>Lô</th><th>Sản phẩm</th><th class="r">SL</th><th></th></tr></thead><tbody>${xb.dong.map((d,i)=>`<tr><td class="code">${esc(lo(d.loId).ma)}</td><td>${esc(tenHang(lo(d.loId)))}</td><td class="r">${fmt(d.sl)}</td><td><button type="button" class="btn s d" data-act="xbDel" data-i="${i}" aria-label="Xóa dòng">×</button></td></tr>`).join('')}</tbody></table>
   <div class="row" style="margin-top:12px"><button type="button" class="btn p" data-act="xbOk">Xác nhận xuất kho</button></div>`:''}</form>
  <div class="card"><h2>Tồn theo sản phẩm</h2>${ds.map(([s,t])=>`<div class="row" style="justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--line)"><span>${esc(s.ten)}</span><b>${fmt(t)} ${esc(s.dvt)}</b></div>`).join('')||'<p class="empty">Chưa có sản phẩm.</p>'}<p class="hint">Chỉ tính lô đạt KCS, còn hạn.</p></div></div>
  <div class="card"><h2>Lô thành phẩm</h2>${tps.length?`<div class="scroll"><table class="stack"><thead><tr><th>Mã lô</th><th>Sản phẩm</th><th>NSX</th><th>HSD</th><th class="r">Tồn</th><th>Trạng thái</th><th></th></tr></thead><tbody>${tps.map(l=>`<tr><td class="code">${esc(l.ma)}</td><td>${esc(tenHang(l))}</td><td>${vnd(l.nsx)}</td><td>${hetHan(l)?`<b style="color:var(--bad)">${vnd(l.hsd)}</b>`:vnd(l.hsd)}</td><td class="r">${fmt(ton(l.id))}</td><td>${badge(l.trangThai)}</td><td><div class="row" style="flex-wrap:nowrap">${l.trangThai==='cho_kcs'?`<button class="btn s" data-act="kcsOk" data-id="${l.id}">Đạt</button><button class="btn s d" data-act="kcsNo" data-id="${l.id}">Không đạt</button>`:''}<button class="btn s" data-act="tem" data-id="${l.id}">Tem</button><button class="btn s" data-act="trace" data-id="${l.id}">Truy</button></div></td></tr>`).join('')}</tbody></table></div>`:'<p class="empty">Chưa có lô thành phẩm.</p>'}</div>`;
};
R['truy-xuat']=()=>{
  const l=S.lo.find(x=>x.ma.toLowerCase()===(sub.tx||'').trim().toLowerCase());
  let body='<p class="empty">Nhập hoặc chọn một mã lô (nguyên liệu hoặc thành phẩm).</p>';
  if(sub.tx&&!l)body='<p class="empty">Không tìm thấy mã lô này.</p>';
  if(l){
    const t0=performance.now();const back=l.loai==='TP'?truyNguoc(l):null;const fw=truyXuoi(l);const ms=Math.max(1,Math.round(performance.now()-t0));
    const nodeLo=(x,main)=>`<div class="node ${main?'main':''}"><span class="code">${esc(x.ma)}</span> · <b>${esc(tenHang(x))}</b> ${badge(x.trangThai)}<div class="small mute">${x.loai==='NL'?'NCC: '+esc(dt(x.nccId).ten)+(x.loNcc?' · lô NCC '+esc(x.loNcc):'')+' · ':''}NSX ${vnd(x.nsx)||'—'} · HSD ${vnd(x.hsd)||'—'} · tồn ${fmt(ton(x.id))} ${esc(dvtHang(x))}${x.kcs?' · KCS '+vnd(x.kcs.ngay)+(x.kcs.ghi?': '+esc(x.kcs.ghi):''):''}</div></div>`;
    const kh=fw.flatMap(f=>f.giao.map(g=>({...g,lo:f.tp})));
    const tongGiao=kh.reduce((a,g)=>a+g.sl,0),tongTon=fw.reduce((a,f)=>a+f.ton,0);
    body=`<p class="small mute">Truy vết xong trong ${ms} ms.</p><div class="grid g2">
    <div class="card"><h2>Truy ngược</h2><div class="chain">${l.loai==='NL'?nodeLo(l,true)+'<div class="arrow">↑ nhận từ</div><div class="node"><b>'+esc(dt(l.nccId).ten)+'</b><div class="small mute">'+esc(dt(l.nccId).sdt||'')+'</div></div>':back?nodeLo(l,true)+`<div class="arrow">↑ sản xuất từ mẻ</div><div class="node"><span class="code">${esc(back.me.ma)}</span> · ngày ${vnd(back.me.ngay)} · ca ${back.me.ca} · dây chuyền ${back.me.dc}</div><div class="arrow">↑ dùng ${back.vao.length} lô nguyên liệu, bao bì</div>${back.vao.map(v=>`<div class="node"><span class="code">${esc(v.lo.ma)}</span> · ${esc(tenHang(v.lo))} · <b>${fmt(v.sl)} ${esc(dvtHang(v.lo))}</b><div class="small mute">${esc(dt(v.lo.nccId).ten)}${v.lo.loNcc?' · lô NCC '+esc(v.lo.loNcc):''}</div></div>`).join('')}`:'<p class="empty">Không có dữ liệu mẻ.</p>'}</div></div>
    <div class="card"><h2>Truy xuôi</h2><div class="chain">${l.loai==='NL'?`<div class="arrow">↓ đã đi vào ${fw.length} lô thành phẩm</div>`:''}${fw.map(f=>`${l.loai==='NL'?(f.tp.chuaXong?`<div class="node">${esc(f.tp.ma)}</div>`:nodeLo(f.tp)):''}${f.giao.length?`<div class="arrow">↓ đã giao</div>`+f.giao.map(g=>`<div class="node"><b>${esc(g.kh.ten)}</b> · ${fmt(g.sl)} ${esc(dvtHang(f.tp))}<div class="small mute">${esc(g.kh.sdt||'')} · ngày ${[...new Set(g.ngay)].map(vnd).join(', ')}</div></div>`).join(''):'<div class="arrow">↓ chưa giao cho ai</div>'}`).join('')||'<p class="empty">Lô chưa được dùng.</p>'}</div></div></div>
    <div class="card"><h2>Mô phỏng thu hồi</h2><p>Nếu lô <span class="code">${esc(l.ma)}</span> có vấn đề: <b>${fw.filter(f=>!f.tp.chuaXong).length}</b> lô thành phẩm bị ảnh hưởng, <b>${fmt(tongGiao)}</b> đơn vị đã giao cho <b>${new Set(kh.map(k=>k.kh.id)).size}</b> khách hàng, <b>${fmt(tongTon)}</b> đơn vị còn trong kho.</p>
    <div class="row"><button class="btn d" data-act="thuHoi" data-id="${l.id}">Khóa &amp; thu hồi các lô liên quan</button><button class="btn" data-act="copyTH" data-id="${l.id}">Sao chép danh sách khách cần thu hồi</button></div></div>`;
  }
  return head('Truy xuất &amp; thu hồi','Truy ngược về nguyên liệu và nhà cung cấp; truy xuôi tới từng khách hàng đã nhận. Mục tiêu: có danh sách thu hồi trong vài giây.')+
  `<div class="card"><div class="row"><input id="txIn" list="dsLo" placeholder="Ví dụ: ${esc(S.lo.find(x=>x.loai==='TP')?.ma||'NL-A-261210-01')}" value="${esc(sub.tx||'')}" style="max-width:340px"><datalist id="dsLo">${S.lo.map(x=>`<option value="${esc(x.ma)}">${esc(tenHang(x))}</option>`).join('')}</datalist><button class="btn p" data-act="txGo">Truy xuất</button></div></div>${body}`;
};
R['tem']=()=>{
  const tps=S.lo.filter(l=>l.loai==='TP');const l=lo(sub.temId)||tps[0];
  return head('Tem QR theo lô','Tem in theo từng lô thành phẩm. Quét QR bằng điện thoại sẽ đọc được thông tin sản phẩm, lô, ngày sản xuất, hạn dùng.')+
  (l?`<div class="card"><div class="row" style="margin-bottom:14px"><select id="temSel" style="max-width:360px">${opt(tps,l.id,x=>x.ma+' · '+tenHang(x))}</select><button class="btn" data-act="inTem">In tem</button><button class="btn" data-act="copyTem">Sao chép nội dung QR</button></div>
  <div class="tem" id="temBox"><div><div style="font-size:12px">${esc(S.caiDat.tenCS)}</div><b>${esc(tenHang(l))}</b><div style="margin-top:8px;font-size:14px">Lô: <b>${esc(l.ma)}</b><br>NSX: ${vnd(l.nsx)}<br>HSD: ${vnd(l.hsd)}${sp(l.spId).gtin?'<br>GTIN: '+esc(sp(l.spId).gtin):''}</div>${l.trangThai!=='dat'?`<div style="margin-top:8px;color:#b3261e;font-weight:700;font-size:13px">Lô chưa đạt KCS — chưa nên dán tem</div>`:''}</div><div class="qr" id="qr"></div></div>
  ${DB.linkTraCuu(l)?`<p class="small" style="margin-top:12px">QR dẫn tới trang tra cứu công khai: <a href="${esc(DB.linkTraCuu(l))}">${esc(DB.linkTraCuu(l))}</a></p>`:`<p class="hint">Bản dùng thử mã hóa thông tin dạng chữ trong QR. Bản đầy đủ (Supabase) mã hóa đường dẫn tới trang tra cứu công khai.</p>`}</div>`:'<p class="empty">Chưa có lô thành phẩm nào.</p>');
};
const temText=l=>DB.linkTraCuu(l)||`${S.caiDat.tenCS}\nSản phẩm: ${tenHang(l)}\nLô: ${l.ma}\nNSX: ${vnd(l.nsx)}\nHSD: ${vnd(l.hsd)}${sp(l.spId).gtin?'\nGTIN: '+sp(l.spId).gtin:''}`;
R['danh-muc']=()=>{
  const tab=sub.dm||'vt';
  const tabs=`<div class="tabs">${[['vt','Vật tư'],['sp','Sản phẩm & công thức'],['dt','Đối tác']].map(([k,t])=>`<button data-act="dmTab" data-k="${k}" class="${k===tab?'on':''}">${t}</button>`).join('')}</div>`;
  let b='';
  if(tab==='vt')b=`<form class="card" id="fVT"><h2>Thêm vật tư</h2><div class="grid g4"><label class="f">Mã<input id="vtMa" required></label><label class="f">Tên<input id="vtTen" required></label><label class="f">Đơn vị<input id="vtDvt" placeholder="kg, lít, cái" required></label><label class="f">Loại<select id="vtLoai"><option value="NL">Nguyên liệu</option><option value="BB">Bao bì</option></select></label></div><div class="row" style="margin-top:12px"><button class="btn p">Lưu vật tư</button></div></form>
  <div class="card"><table class="stack"><thead><tr><th>Mã</th><th>Tên</th><th>Đơn vị</th><th>Loại</th><th class="r">Tồn đạt KCS</th></tr></thead><tbody>${S.vatTu.map(v=>`<tr><td class="code">${esc(v.ma)}</td><td>${esc(v.ten)}</td><td>${esc(v.dvt)}</td><td>${v.loai==='NL'?'Nguyên liệu':'Bao bì'}</td><td class="r">${fmt(S.lo.filter(l=>l.vtId===v.id&&l.trangThai==='dat').reduce((a,l)=>a+ton(l.id),0))}</td></tr>`).join('')}</tbody></table></div>`;
  if(tab==='sp'){const s=by('sanPham',sub.ctSp)||S.sanPham[0];const ct=s?(S.congThuc[s.id]||[]):[];
  b=`<form class="card" id="fSP"><h2>Thêm sản phẩm</h2><div class="grid g3"><label class="f">Mã<input id="spMa" required></label><label class="f">Tên sản phẩm<input id="spTen" required></label><label class="f">Đơn vị bán<input id="spDvt" placeholder="chai, gói, thùng" required></label><label class="f">Hạn dùng (ngày)<input id="spHsd" class="num" value="180"></label><label class="f">GTIN / mã vạch<input id="spGtin"></label><label class="f">Số tự công bố<input id="spCb"></label></div><div class="row" style="margin-top:12px"><button class="btn p">Lưu sản phẩm</button></div></form>
  ${s?`<div class="card"><div class="row" style="justify-content:space-between"><h2 style="margin:0">Công thức (định mức cho 1 ${esc(s.dvt)})</h2><select id="ctSp" style="max-width:320px">${opt(S.sanPham,s.id,x=>x.ten)}</select></div>
  <table style="margin-top:12px"><thead><tr><th>Vật tư</th><th class="r">Định mức</th><th></th></tr></thead><tbody>${ct.map((d,i)=>`<tr><td>${esc(vt(d.vtId).ten)}</td><td class="r">${fmt(d.dm)} ${esc(vt(d.vtId).dvt)}</td><td><button class="btn s d" data-act="ctDel" data-i="${i}" aria-label="Xóa dòng">×</button></td></tr>`).join('')||'<tr><td colspan="3" class="empty">Chưa có định mức.</td></tr>'}</tbody></table>
  <div class="row" style="margin-top:12px"><select id="ctVt" style="max-width:280px">${opt(S.vatTu,'',x=>x.ten+' ('+x.dvt+')')}</select><input id="ctDm" class="num" placeholder="Định mức" style="max-width:160px"><button class="btn" data-act="ctAdd">+ Thêm dòng</button></div></div>`:''}`;}
  if(tab==='dt')b=`<form class="card" id="fDT"><h2>Thêm đối tác</h2><div class="grid g4"><label class="f">Mã<input id="dtMa" required></label><label class="f">Tên<input id="dtTen" required></label><label class="f">Loại<select id="dtLoai"><option value="NCC">Nhà cung cấp</option><option value="KH">Khách hàng, đại lý</option></select></label><label class="f">Điện thoại<input id="dtSdt" inputmode="tel"></label></div><div class="row" style="margin-top:12px"><button class="btn p">Lưu đối tác</button></div></form>
  <div class="card"><table class="stack"><thead><tr><th>Mã</th><th>Tên</th><th>Loại</th><th>Điện thoại</th></tr></thead><tbody>${S.doiTac.map(d=>`<tr><td class="code">${esc(d.ma)}</td><td>${esc(d.ten)}</td><td>${d.loai==='NCC'?'Nhà cung cấp':'Khách hàng'}</td><td>${esc(d.sdt||'')}</td></tr>`).join('')}</tbody></table></div>`;
  return head('Danh mục','Khai báo một lần, dùng ở mọi phiếu. Mã đã dùng trong phiếu không đổi được để giữ dấu truy xuất.')+tabs+b;
};
R['du-lieu']=()=>DB.kind==='cloud'?DB.viewDuLieu():head('Dữ liệu &amp; cài đặt','Bản rút gọn lưu dữ liệu ngay trong trình duyệt của máy này. Hãy sao lưu thường xuyên.')+
  `<form class="card" id="fCD"><h2>Thông tin cơ sở</h2><div class="grid g4"><label class="f">Tên cơ sở<input id="cdTen" value="${esc(S.caiDat.tenCS)}"></label><label class="f">Mã nhà máy<small>dùng trong mã lô</small><input id="cdMa" value="${esc(S.caiDat.maNM)}" maxlength="3"></label><label class="f">Địa chỉ<input id="cdDc" value="${esc(S.caiDat.diaChi)}"></label><label class="f">Người đang nhập liệu<input id="cdNg" value="${esc(S.caiDat.nguoi)}"></label></div><div class="row" style="margin-top:12px"><button class="btn p">Lưu cài đặt</button></div></form>
  <div class="grid g2"><div class="card"><h2>Sao lưu</h2><p class="small mute">Sao chép toàn bộ dữ liệu dạng JSON, dán vào file để cất giữ hoặc chuyển sang máy khác.</p><div class="row"><button class="btn" data-act="bkCopy">Sao chép dữ liệu</button><button class="btn" data-act="bkFile">Tải file sao lưu</button><button class="btn" data-act="csv">Sao chép sổ nhập xuất (CSV)</button></div></div>
  <div class="card"><h2>Khôi phục</h2><textarea id="rsTxt" placeholder="Dán dữ liệu JSON đã sao lưu vào đây"></textarea><div class="row" style="margin-top:10px"><button class="btn" data-act="rsGo">Khôi phục từ nội dung dán</button><label class="btn">Chọn file…<input type="file" id="rsFile" accept=".json,application/json" hidden></label></div></div></div>
  <div class="card"><h2>Bắt đầu lại</h2><div class="row"><button class="btn d" data-act="trong">Bắt đầu với dữ liệu trống</button><button class="btn" data-act="mau">Nạp lại dữ liệu mẫu</button></div></div>
  <div class="card"><h2>Nhật ký thao tác</h2><p class="small mute">Mọi thao tác được ghi lại, không xóa được từ giao diện.</p><div class="scroll"><table class="stack"><thead><tr><th>Thời điểm</th><th>Người</th><th>Thao tác</th><th>Chi tiết</th></tr></thead><tbody>${S.nhatKy.slice(0,150).map(n=>`<tr><td style="white-space:nowrap">${esc(n.t)}</td><td>${esc(n.u)}</td><td>${esc(n.hd)}</td><td>${esc(n.ct)}</td></tr>`).join('')}</tbody></table></div></div>`;
R['gioi-thieu']=()=>head('Xưởng Minh Bạch · phiên bản 0.3.0','Phần mềm miễn phí, mã nguồn mở cho xưởng thực phẩm, đồ uống vừa và nhỏ: quản lý kho theo lô, sản xuất theo mẻ, và truy xuất nguồn gốc hai chiều.')+
  `<div class="grid g2"><div class="card"><h2>Đã có</h2><ul><li>Nhập nguyên liệu, bao bì theo lô; lưu lô của nhà cung cấp, NSX, HSD</li><li>KCS đầu vào và thành phẩm; lô không đạt tự khóa</li><li>Công thức định mức; mở mẻ với gợi ý lô theo FEFO</li><li>Hoàn thành mẻ tự sinh lô thành phẩm và hạn dùng</li><li>Xuất bán tự chia lô theo FEFO, chặn lô chưa đạt hoặc hết hạn</li><li>Truy ngược, truy xuôi, mô phỏng và khóa thu hồi</li><li>Tem QR theo lô; nhật ký thao tác; sao lưu, khôi phục</li><li>Bản đầy đủ chạy Supabase: nhiều người, phân quyền theo vai trò, trang tra cứu công khai khi quét QR</li></ul></div>
  <div class="card"><h2>Sắp làm</h2><ul><li>Xuất dữ liệu theo biểu mẫu khai báo VeriGoods</li><li>Kiểm kê bằng điện thoại, quét mã vạch</li><li>Báo cáo hao hụt định mức so với thực tế</li></ul><p class="small">Góp ý, đề xuất tính năng: Trung Phan · Zalo 0559 559 592</p></div></div>
  <div class="note small">Công cụ giúp ghi chép và chuẩn bị dữ liệu truy xuất theo nguyên tắc “một bước trước, một bước sau”. Công cụ không thay thế việc khai báo trên hệ thống của cơ quan quản lý và không phải chứng nhận tuân thủ. Hãy đối chiếu với văn bản pháp luật áp dụng cho sản phẩm của bạn.</div>
  <p class="small">Hai cách dùng: <a href="index.html">bản dùng thử</a> (dữ liệu lưu trên máy) và <a href="app.html">bản đầy đủ</a> (Supabase, nhiều người dùng). Mã nguồn và hướng dẫn đóng góp trên GitHub.</p><p class="small mute">Giấy phép MIT: được tự do dùng, sửa, chia sẻ, kể cả cho mục đích thương mại.</p>`;

/* ===== Hiển thị & sự kiện ===== */
function render(){
  const h=location.hash.slice(1);cur=R[h]?h:'tong-quan';nav();
  $('#view').innerHTML=R[cur]();
  if(cur==='tem'){const l=lo(sub.temId)||S.lo.find(x=>x.loai==='TP');const box=document.getElementById('qr');if(l&&box){try{qrcode.stringToBytes=qrcode.stringToBytesFuncs['UTF-8'];const q=qrcode(0,'M');q.addData(temText(l),'Byte');q.make();box.innerHTML=q.createSvgTag({cellSize:4,margin:0,scalable:true})}catch(e){box.textContent='Không tạo được QR'}}}
}
function copy(text,msg){try{navigator.clipboard.writeText(text).then(()=>toast(msg),()=>fallbackCopy(text,msg))}catch(e){fallbackCopy(text,msg)}}
function fallbackCopy(text,msg){const ta=document.createElement('textarea');ta.value=text;document.body.append(ta);ta.select();try{document.execCommand('copy');toast(msg)}catch(e){toast('Không sao chép được')}ta.remove()}
function tai(ten,text){try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=ten;document.body.append(a);a.click();a.remove();toast('Đã tạo file. Nếu trình duyệt chặn tải, hãy dùng “Sao chép dữ liệu”.')}catch(e){toast('Không tải được, hãy dùng “Sao chép dữ liệu”.')}}
async function restore(txt){try{await DB.restore(txt);toast('Đã khôi phục dữ liệu');render()}catch(e){toast(typeof e==='string'?e:'Dữ liệu không hợp lệ')}}

document.addEventListener('input',e=>{const el=e.target;
  if(el.classList.contains('num'))fmtInput(el);
  if(el.id==='qNL'){sub.qNL=el.value;const p=el.selectionStart;render();const n=document.getElementById('qNL');n.focus();n.setSelectionRange(p,p)}
  if(el.dataset.act==='gySl'){draft.goiY[el.dataset.g].rows[el.dataset.r].sl=pnum(el.value)}
});
document.addEventListener('change',e=>{const el=e.target,id=el.id;
  if(['meSp','meNgay','meCa','meDc'].includes(id)||id==='meSl'){draft.spId=val('meSp');draft.ngay=val('meNgay')||today();draft.ca=+val('meCa');draft.dc=+val('meDc');draft.slKH=pnum(val('meSl'));draft.goiY=draft.slKH>0?goiYFEFO(draft.spId,draft.slKH,draft.ngay):[];render()}
  if(el.dataset.act==='gyLo'){draft.goiY[el.dataset.g].rows[el.dataset.r].loId=el.value}
  if(id==='xbKh'){xb.khId=el.value}if(id==='xbNgay'){xb.ngay=el.value}
  if(id==='temSel'){sub.temId=el.value;render()}
  if(id==='ctSp'){sub.ctSp=el.value;render()}
  if(id==='nlVt')sub.nlVt=el.value;if(id==='nlNcc')sub.nlNcc=el.value;
  if(id==='rsFile'&&el.files[0]){el.files[0].text().then(restore)}
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='txIn'){e.preventDefault();sub.tx=e.target.value;render()}});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target.id;
  if(f==='fNL')run(async()=>{const ma=await DB.nhapNL({vtId:val('nlVt'),nccId:val('nlNcc'),sl:pnum(val('nlSl')),loNcc:val('nlLoNcc').trim(),nsx:val('nlNsx'),hsd:val('nlHsd'),ngay:val('nlNgay')||today(),ghiChu:val('nlGhi').trim()});toast('Đã tạo lô '+ma)});
  if(f==='fXB'){const spId=val('xbSp'),sl=pnum(val('xbSl'));xb.khId=val('xbKh');xb.ngay=val('xbNgay')||today();if(!(sl>0))return toast('Nhập số lượng');
    const daDat={};xb.dong.forEach(d=>daDat[d.loId]=(daDat[d.loId]||0)+d.sl);
    const los=S.lo.filter(l=>l.loai==='TP'&&l.spId===spId&&l.trangThai==='dat'&&!(l.hsd&&l.hsd<xb.ngay)).sort((a,b)=>a.hsd.localeCompare(b.hsd));
    let con=sl;for(const l of los){const co=ton(l.id)-(daDat[l.id]||0);if(con<=0||co<=0)continue;const lay=Math.min(con,co);xb.dong.push({loId:l.id,sl:lay});con-=lay}
    if(con>0)toast('Thiếu '+fmt(con)+' — đã thêm phần có sẵn');render()}
  if(f==='fVT')run(()=>DB.themVatTu({ma:val('vtMa').trim(),ten:val('vtTen').trim(),dvt:val('vtDvt').trim(),loai:val('vtLoai')}),'Đã lưu vật tư');
  if(f==='fSP')run(async()=>{sub.ctSp=await DB.themSanPham({ma:val('spMa').trim(),ten:val('spTen').trim(),dvt:val('spDvt').trim(),hsdNgay:pnum(val('spHsd'))||180,gtin:val('spGtin').trim(),soCB:val('spCb').trim()})},'Đã lưu sản phẩm. Khai báo công thức bên dưới.');
  if(f==='fDT')run(()=>DB.themDoiTac({ma:val('dtMa').trim(),ten:val('dtTen').trim(),loai:val('dtLoai'),sdt:val('dtSdt').trim()}),'Đã lưu đối tác');
  if(f==='fCD')run(()=>DB.luuCaiDat({tenCS:val('cdTen').trim()||'Cơ sở của tôi',maNM:(val('cdMa').trim()||'A').toUpperCase(),diaChi:val('cdDc').trim(),nguoi:val('cdNg').trim()||'Người dùng',congKhaiNcc:!!document.getElementById('cdNcc')?.checked}),'Đã lưu cài đặt');
  if(DB.onSubmit)DB.onSubmit(f);
});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act]');if(!b||b.tagName==='SELECT'||b.tagName==='INPUT')return;const a=b.dataset.act,id=b.dataset.id;
  if(a==='kcsOk')run(()=>DB.kcsLo(id,'dat',''),'Đã ghi KCS đạt');
  if(a==='kcsNo'){if(await ask('Ghi lô này <b>không đạt</b>? Lô sẽ bị khóa, không dùng được cho sản xuất hay xuất bán.','Khóa lô',true))run(()=>DB.kcsLo(id,'khong_dat','Không đạt'),'Đã khóa lô')}
  if(a==='trace'){e.preventDefault();sub.tx=lo(id)?.ma||'';location.hash='truy-xuat';render()}
  if(a==='tem'){sub.temId=id;location.hash='tem'}
  if(a==='txGo'){sub.tx=val('txIn');render()}
  if(a==='goiY'){draft.goiY=goiYFEFO(draft.spId,draft.slKH,draft.ngay);render()}
  if(a==='gyDel'){draft.goiY[b.dataset.g].rows.splice(b.dataset.r,1);render()}
  if(a==='gyAdd'){const g=draft.goiY[b.dataset.g];const l=S.lo.find(l=>l.loai==='NL'&&l.vtId===g.vtId&&l.trangThai==='dat'&&ton(l.id)>0);if(l)g.rows.push({loId:l.id,sl:0});render()}
  if(a==='moMe'){const thieu=draft.goiY.filter(g=>g.rows.reduce((s,r)=>s+r.sl,0)+1e-9<g.can);if(thieu.length&&!await ask(`Còn ${thieu.length} vật tư chưa đủ định mức (${thieu.map(g=>esc(vt(g.vtId).ten)).join(', ')}). Vẫn mở mẻ?`,'Vẫn mở mẻ'))return;
    run(async()=>{const ma=await DB.taoMe({spId:draft.spId,slKH:draft.slKH,ngay:draft.ngay,ca:draft.ca,dc:draft.dc,vao:draft.goiY.flatMap(g=>g.rows)});draft=null;toast('Đã mở mẻ '+ma)})}
  if(a==='dongMe'){const sl=pnum(val('tt-'+id));run(async()=>{const ma=await DB.hoanThanhMe(id,sl,today());toast('Đã tạo lô thành phẩm '+ma+', chờ KCS')})}
  if(a==='xbDel'){xb.dong.splice(b.dataset.i,1);render()}
  if(a==='xbOk'){const kh=val('xbKh')||xb.khId;run(async()=>{const so=await DB.xuatBan({khId:kh,ngay:xb.ngay,dong:xb.dong});xb=null;toast('Đã xuất kho · '+so)})}
  if(a==='thuHoi'){const l=lo(id);const fw=truyXuoi(l);const ids=[...new Set([l.id,...fw.filter(f=>!f.tp.chuaXong).map(f=>f.tp.id)])];
    if(await ask(`Khóa và đánh dấu <b>thu hồi</b> ${ids.length} lô (${ids.map(i=>esc(lo(i).ma)).join(', ')})? Các lô này sẽ không xuất được nữa.`,'Khóa & thu hồi',true))run(()=>DB.thuHoi(ids),'Đã khóa '+ids.length+' lô')}
  if(a==='copyTH'){const l=lo(id);const rows=truyXuoi(l).flatMap(f=>f.giao.map(g=>[g.kh.ten,g.kh.sdt||'',f.tp.ma,tenHang(f.tp),g.sl,[...new Set(g.ngay)].map(vnd).join(' ')]));copy(['Khách hàng,Điện thoại,Lô,Sản phẩm,Số lượng,Ngày giao',...rows.map(r=>r.map(x=>`"${String(x).replace(/"/g,'""')}"`).join(','))].join('\n'),'Đã sao chép '+rows.length+' dòng')}
  if(a==='inTem'){try{window.print()}catch(err){}toast('Nếu không thấy hộp thoại in, hãy mở trang ở tab riêng hoặc chụp tem.')}
  if(a==='copyTem'){const l=lo(val('temSel'));if(l)copy(temText(l),'Đã sao chép nội dung QR')}
  if(a==='dmTab'){sub.dm=b.dataset.k;render()}
  if(a==='ctAdd'){const s=val('ctSp'),v=val('ctVt'),dm=pnum(val('ctDm'));if(!(dm>0))return toast('Nhập định mức');sub.ctSp=s;run(()=>DB.themCT(s,v,dm),'Đã thêm dòng')}
  if(a==='ctDel'){const s=val('ctSp');sub.ctSp=s;run(()=>DB.xoaCT(s,+b.dataset.i))}
  if(a==='bkCopy')copy(JSON.stringify(S),'Đã sao chép dữ liệu');
  if(a==='bkFile')tai('xuong-minh-bach-'+today()+'.json',JSON.stringify(S,null,1));
  if(a==='csv'){const rows=S.gd.map(g=>{const l=lo(g.loId);return [g.ngay,g.loai,l?.ma,l?tenHang(l):'',g.sl,l?dvtHang(l):'',g.doiTacId?dt(g.doiTacId).ten:'',g.meId?by('me',g.meId)?.ma:'',g.soPhieu||'']});copy(['Ngày,Loại,Lô,Tên hàng,Số lượng,ĐVT,Đối tác,Mẻ,Số phiếu',...rows.map(r=>r.map(x=>`"${String(x??'').replace(/"/g,'""')}"`).join(','))].join('\n'),'Đã sao chép '+rows.length+' dòng')}
  if(a==='rsGo'){if(await ask('Thay toàn bộ dữ liệu hiện tại bằng dữ liệu dán vào?','Khôi phục',true))restore(val('rsTxt'))}
  if(a==='trong'){if(await ask('Xóa toàn bộ dữ liệu (kể cả dữ liệu mẫu) để bắt đầu dùng thật? Nên sao lưu trước nếu đã nhập dữ liệu của bạn.','Xóa & bắt đầu',true)){await DB.reset('trong');draft=null;xb=null;location.hash='danh-muc';render();toast('Bắt đầu bằng khai báo danh mục')}}
  if(a==='mau'){if(await ask('Nạp lại dữ liệu mẫu? Dữ liệu hiện tại sẽ bị thay thế.','Nạp mẫu',true)){await DB.reset('mau');draft=null;xb=null;render();toast('Đã nạp dữ liệu mẫu')}}
  if(DB.onAct)DB.onAct(a,b);
});

(async()=>{try{if(await DB.init()){window.addEventListener('hashchange',render);render()}}catch(e){$('#view').innerHTML='<div class="card"><h2>Không khởi động được</h2><p>'+esc(e&&e.message||e)+'</p></div>'}})();
