# Màn Thống kê và so sánh cùng kỳ

Ngày: 2026-12-15 · Trạng thái: chờ duyệt

## Mục đích

Trả lời hai câu hỏi:

1. Tháng trước (và các tháng cũ) đã tiêu bao nhiêu, gồm những mục gì?
2. Đến ngày này trong tháng, đã tiêu nhiều hơn hay ít hơn cùng kỳ tháng trước?

Hiện tại % trên Tổng quan so phần đã qua của tháng này với toàn bộ tháng trước, nên không có ý nghĩa.

## Cách đã cân nhắc

- **A. Nút chuyển tháng trên Tổng quan.** Ít việc nhất, nhưng mỗi lần chỉ thấy một tháng và tháng liền trước.
- **B. Màn Thống kê riêng, có biểu đồ cột nhiều tháng.** Thấy được xu hướng, đổi lại thêm một màn mới. **Đã chọn B.**

## Thiết kế

### Lối vào

Bấm card "Chi tháng này" trên Tổng quan để mở `/stats`. Có nút quay lại. Giữ nguyên 4 tab.

### Màn Thống kê

```
‹ Thống kê
 ▂  ▅  ▃  ▆  █  ▄
 T7 T8 T9 T10 T11 T12        bấm cột để chọn tháng

Tháng 12/2026
Chi 1–15/12                 4.200.000
Cùng kỳ 1–15/11             3.500.000
Tiêu nhiều hơn      +700.000 (+20%)

Ăn uống     2.000.000   +500.000   ▾
  (mở ra: các giao dịch của mục trong tháng)
Mua sắm     1.400.000   +300.000   ▸
Di chuyển     800.000   −100.000   ▸
```

- Biểu đồ: 6 tháng gần nhất, tính cả tháng này. Mỗi cột là tổng chi của tháng. Mặc định chọn tháng này.
- Biểu đồ đường, nằm giữa phần so sánh và danh sách mục: chi **cộng dồn** theo ngày trong tháng (trục ngang 1–31).
  - Đường liền: tháng đang chọn. Với tháng này, đường dừng ở hôm nay.
  - Đường đứt: tháng liền trước, vẽ cả tháng để thấy tháng đó kết thúc ở đâu.
  - Chạm vào một ngày để xem số của hai đường tại ngày đó. Ngày mà một đường không có điểm thì chỉ hiện đường còn lại.
  - Tháng trước không có chi: chỉ vẽ đường tháng đang chọn.
- Danh sách mục: xếp theo số tiền giảm dần, kèm chênh lệch tiền so với kỳ so sánh. Mục kỳ trước có chi mà kỳ này không có vẫn hiện, với số 0.
- Bấm một mục để mở các giao dịch của mục đó. Bấm một giao dịch để sửa (mở form sẵn có).

### Quy tắc so sánh

| Tháng đang chọn | So sánh |
|---|---|
| Tháng này | ngày 1 đến hôm nay, với ngày 1 đến cùng ngày của tháng trước |
| Tháng cũ | cả tháng, với cả tháng liền trước |

- Tháng trước ngắn hơn (ví dụ hôm nay 31/03): lấy đến ngày cuối của tháng đó, và ghi đúng khoảng ngày lên nhãn.
- Kỳ trước không có chi: hiện "chưa có dữ liệu để so sánh", không hiện %.
- Chỉ tính khoản chi, theo `myShare` (spec 5.1). Không tính thu.
- Giao dịch ghi ngày tương lai trong tháng này: có trong tổng tháng (cột biểu đồ, card Tổng quan, danh sách mục), không tính vào hai số so sánh cùng kỳ.

### Sửa trên Tổng quan

% ở card "Chi tháng này" dùng cùng quy tắc so sánh cùng kỳ. Số tiền trên card giữ nguyên.

## Không làm

Thu trừ chi, ngân sách, chọn khoảng ngày tùy ý, xem quá 6 tháng, xuất báo cáo, tab mới, đổi database hoặc định dạng sync.

## Kỹ thuật

- Tính toán là hàm thuần trong `src/domain/stats.ts`.
- Feature mới `src/features/stats/` (viewmodel và views), theo cấu trúc các feature hiện có.
- Đọc 7 tháng bằng `transactions.listByMonth` (tháng thứ 7 để so cho cột cũ nhất). Không đổi repository.
- Biểu đồ dùng Recharts. Chuỗi hiển thị có đủ `vi` và `en`.

## Kiểm chứng

- Unit test chuỗi cộng dồn: ngày không có chi giữ nguyên số cũ, đường tháng này dừng ở hôm nay.
- Unit test quy tắc so sánh: giữa tháng, 31/03 so với tháng 2, kỳ trước bằng 0, ngày tương lai, qua năm (tháng 1 so tháng 12).
- Test viewmodel của màn Thống kê và Tổng quan.
- Một e2e: từ Tổng quan mở Thống kê, chọn tháng trước, mở một mục.

## Để người làm quyết định

Chi tiết trình bày (khoảng cách, màu cột đang chọn) theo token sẵn có.
