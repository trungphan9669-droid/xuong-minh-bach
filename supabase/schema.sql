-- Xưởng Minh Bạch · lược đồ Supabase (bản đám mây)
-- Mỗi cơ sở (xưởng) giữ toàn bộ sổ lô trong một bản ghi JSON có số phiên bản,
-- chỉ thành viên của cơ sở mới đọc/ghi được (RLS).
-- Thông tin tra cứu công khai của lô thành phẩm được tách riêng sang bảng xmb_lo_cong_khai
-- và chỉ đọc được qua hàm xmb_tra_cuu(cơ sở, mã lô).

create extension if not exists pgcrypto;

-- ===== Bảng =====
create table if not exists public.xmb_co_so (
  id uuid primary key default gen_random_uuid(),
  ten text not null check (char_length(ten) between 1 and 200),
  tao_boi uuid not null references auth.users(id) on delete cascade,
  tao_luc timestamptz not null default now()
);

create table if not exists public.xmb_thanh_vien (
  co_so_id uuid not null references public.xmb_co_so(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  vai_tro text not null default 'chu' check (vai_tro in ('chu','nhan_vien')),
  tao_luc timestamptz not null default now(),
  primary key (co_so_id, user_id)
);
create index if not exists xmb_thanh_vien_user_idx on public.xmb_thanh_vien(user_id);

create table if not exists public.xmb_du_lieu (
  co_so_id uuid primary key references public.xmb_co_so(id) on delete cascade,
  du_lieu jsonb not null,
  phien_ban integer not null default 1,
  cap_nhat_luc timestamptz not null default now(),
  cap_nhat_boi uuid references auth.users(id) on delete set null,
  check (pg_column_size(du_lieu) < 8000000)
);

create table if not exists public.xmb_lo_cong_khai (
  co_so_id uuid not null references public.xmb_co_so(id) on delete cascade,
  ma text not null,
  thong_tin jsonb not null,
  cap_nhat_luc timestamptz not null default now(),
  primary key (co_so_id, ma)
);

-- ===== Bảo mật theo dòng =====
alter table public.xmb_co_so enable row level security;
alter table public.xmb_thanh_vien enable row level security;
alter table public.xmb_du_lieu enable row level security;
alter table public.xmb_lo_cong_khai enable row level security;

create or replace function public.xmb_la_thanh_vien(p_co_so uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.xmb_thanh_vien
                 where co_so_id = p_co_so and user_id = auth.uid());
$$;
revoke all on function public.xmb_la_thanh_vien(uuid) from public, anon;
grant execute on function public.xmb_la_thanh_vien(uuid) to authenticated;

drop policy if exists xmb_co_so_doc on public.xmb_co_so;
create policy xmb_co_so_doc on public.xmb_co_so for select to authenticated
  using (public.xmb_la_thanh_vien(id));

drop policy if exists xmb_thanh_vien_doc on public.xmb_thanh_vien;
create policy xmb_thanh_vien_doc on public.xmb_thanh_vien for select to authenticated
  using (user_id = auth.uid() or public.xmb_la_thanh_vien(co_so_id));

drop policy if exists xmb_du_lieu_doc on public.xmb_du_lieu;
create policy xmb_du_lieu_doc on public.xmb_du_lieu for select to authenticated
  using (public.xmb_la_thanh_vien(co_so_id));

-- Không có chính sách ghi trực tiếp: mọi thao tác ghi đi qua các hàm bên dưới.
-- xmb_lo_cong_khai không có chính sách đọc: chỉ đọc qua xmb_tra_cuu.
revoke all on public.xmb_co_so, public.xmb_thanh_vien, public.xmb_du_lieu, public.xmb_lo_cong_khai from anon;
revoke insert, update, delete on public.xmb_co_so, public.xmb_thanh_vien, public.xmb_du_lieu, public.xmb_lo_cong_khai from authenticated;
grant select on public.xmb_co_so, public.xmb_thanh_vien, public.xmb_du_lieu to authenticated;

-- ===== Hàm nghiệp vụ =====
-- Tạo cơ sở mới cho người đang đăng nhập (tối đa 3 cơ sở / tài khoản)
create or replace function public.xmb_tao_co_so(p_ten text, p_du_lieu jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'Chưa đăng nhập'; end if;
  if (select count(*) from public.xmb_co_so where tao_boi = auth.uid()) >= 3 then
    raise exception 'Mỗi tài khoản tạo tối đa 3 cơ sở';
  end if;
  insert into public.xmb_co_so(ten, tao_boi) values (coalesce(nullif(trim(p_ten),''),'Cơ sở của tôi'), auth.uid())
    returning id into v_id;
  insert into public.xmb_thanh_vien(co_so_id, user_id, vai_tro) values (v_id, auth.uid(), 'chu');
  insert into public.xmb_du_lieu(co_so_id, du_lieu, cap_nhat_boi) values (v_id, p_du_lieu, auth.uid());
  return v_id;
end $$;

-- Lưu dữ liệu với kiểm tra phiên bản (tránh hai người ghi đè lên nhau)
-- p_cong_khai: mảng [{ma, thong_tin}] các lô thành phẩm để tra cứu công khai
create or replace function public.xmb_luu(p_co_so uuid, p_du_lieu jsonb, p_phien_ban integer, p_cong_khai jsonb)
returns integer language plpgsql security definer set search_path = public as $$
declare v_moi integer;
begin
  if not public.xmb_la_thanh_vien(p_co_so) then raise exception 'Không có quyền với cơ sở này'; end if;
  if jsonb_typeof(p_du_lieu) <> 'object' or (p_du_lieu->>'v') is distinct from '1' then
    raise exception 'Dữ liệu không hợp lệ';
  end if;
  update public.xmb_du_lieu
     set du_lieu = p_du_lieu, phien_ban = phien_ban + 1, cap_nhat_luc = now(), cap_nhat_boi = auth.uid()
   where co_so_id = p_co_so and phien_ban = p_phien_ban
   returning phien_ban into v_moi;
  if v_moi is null then raise exception 'XUNG_DOT: dữ liệu vừa được người khác cập nhật'; end if;
  update public.xmb_co_so set ten = coalesce(nullif(trim(p_du_lieu->'caiDat'->>'tenCS'),''), ten) where id = p_co_so;
  if p_cong_khai is not null and jsonb_typeof(p_cong_khai) = 'array' then
    delete from public.xmb_lo_cong_khai where co_so_id = p_co_so;
    insert into public.xmb_lo_cong_khai(co_so_id, ma, thong_tin)
      select p_co_so, x->>'ma', x->'thong_tin'
        from jsonb_array_elements(p_cong_khai) x
       where coalesce(x->>'ma','') <> ''
      on conflict (co_so_id, ma) do update set thong_tin = excluded.thong_tin, cap_nhat_luc = now();
  end if;
  return v_moi;
end $$;

-- Tra cứu công khai một lô thành phẩm (không cần đăng nhập)
create or replace function public.xmb_tra_cuu(p_co_so uuid, p_ma text)
returns jsonb language sql stable security definer set search_path = public as $$
  select l.thong_tin || jsonb_build_object('ma', l.ma, 'cap_nhat', l.cap_nhat_luc)
    from public.xmb_lo_cong_khai l
   where l.co_so_id = p_co_so and l.ma = p_ma;
$$;

revoke all on function public.xmb_tao_co_so(text, jsonb) from public, anon;
revoke all on function public.xmb_luu(uuid, jsonb, integer, jsonb) from public, anon;
revoke all on function public.xmb_tra_cuu(uuid, text) from public;
grant execute on function public.xmb_tao_co_so(text, jsonb) to authenticated;
grant execute on function public.xmb_luu(uuid, jsonb, integer, jsonb) to authenticated;
grant execute on function public.xmb_tra_cuu(uuid, text) to anon, authenticated;
