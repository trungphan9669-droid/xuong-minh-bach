# Xưởng Minh Bạch

Phần mềm miễn phí, mã nguồn mở quản lý sản xuất theo lô và truy xuất nguồn gốc cho xưởng thực phẩm, đồ uống vừa và nhỏ.

- Nhập nguyên liệu theo lô, kiểm tra chất lượng (KCS), khóa lô không đạt
- Mở mẻ sản xuất, gợi ý lô nguyên liệu theo hạn dùng (FEFO)
- Kho thành phẩm, xuất bán theo lô
- Truy vết hai chiều (lô thành phẩm ↔ lô nguyên liệu ↔ nhà cung cấp ↔ khách hàng), khóa và thu hồi
- In tem QR, khách quét để xem trang tra cứu công khai

## Hai phiên bản

| Tệp | Dùng cho | Dữ liệu |
|---|---|---|
| `index.html` | Dùng thử, có dữ liệu mẫu | Lưu trong trình duyệt của máy đang dùng |
| `app.html` | Dùng thật, nhiều máy, nhiều người | Lưu trên Supabase, đăng nhập bằng email |
| `tra-cuu.html` | Trang công khai khi quét QR | Đọc từ Supabase, không cần đăng nhập |

## Cài đặt bản đầy đủ

1. Tạo dự án Supabase (gói Free là đủ).
2. Mở **SQL Editor**, dán nội dung `supabase/schema.sql` và chạy.
3. Vào **Settings → API Keys**, chép **Project URL** và khóa **anon (public)** vào `js/config.js`.
   Chỉ dùng khóa anon. Không bao giờ đưa khóa `service_role` vào mã nguồn.
4. Vào **Authentication → URL Configuration**, đặt **Site URL** là địa chỉ trang web của bạn
   (ví dụ `https://<tên>.github.io/xuong-minh-bach/app.html`) để thư xác nhận email mở đúng trang.
5. Đưa toàn bộ thư mục lên một nơi lưu trữ web tĩnh (GitHub Pages, Cloudflare Pages, Netlify…).

## Bảo mật dữ liệu

- Bật Row Level Security cho mọi bảng. Người dùng chỉ đọc được dữ liệu của cơ sở mình là thành viên.
- Mọi thao tác ghi đi qua hàm `xmb_luu` có kiểm tra quyền và số phiên bản, nên hai người cùng sửa sẽ không ghi đè lên nhau.
- Trang tra cứu công khai chỉ đọc được thông tin lô thành phẩm qua hàm `xmb_tra_cuu`. Tên nhà cung cấp chỉ hiện khi cơ sở bật trong phần cài đặt.

## Giấy phép

MIT. Xem tệp `LICENSE`.

Liên hệ đặt làm phần mềm riêng: Trung Phan · Zalo 0559 559 592
