# IndigoRM eMagazine

Website tĩnh viết bằng HTML, CSS và JavaScript. Toàn bộ ảnh và font được nạp từ thư mục `assets`.

## Chạy trên máy và đưa lên hosting

Mở `index.html` để xem trên máy. Khi đưa lên hosting tĩnh, tải lên toàn bộ nội dung trong thư mục `IndigoRM` sao cho `index.html` nằm ở thư mục gốc của website. Không cần chạy lệnh build hay cài thư viện.

## Bổ sung nhạc

| Track | Đường dẫn |
| --- | --- |
| Forg_tful | `audio/forgtful.mp3` |
| Change pt.2 | `audio/change-pt2.mp3` |
| No.2 | `audio/no2.mp3` |

Nếu nhạc được lưu ở máy chủ riêng, thay giá trị `data-audio` của từng trình phát trong `index.html` bằng URL HTTPS trực tiếp tới tệp MP3. Đường dẫn cần cho phép khách truy cập website nghe nhạc. Người xem bấm **Phát** để nghe qua các đường dẫn đã cấu hình.

## Ghi chú triển khai

- Bố cục desktop dựa trên frame 1.440 px. Bản mobile sắp ảnh và chữ thành một cột, với mục lục ba thẻ nằm chung một hàng.
- Vân giấy lặp từ hai lớp ảnh trong Frame 85. Ba tựa track dùng PNG gốc, phần chữ sáng đè lên ảnh No.2 là lớp vector riêng.
- Chữ bài viết dùng Helvetica Neue. Bốn chữ tiếng Hàn dùng một bản rút gọn của Noto Sans CJK KR. Cụm chữ [ RM ] ở hero dùng đường nét SVG xuất từ lớp chữ Figma.
- Thanh tiến trình và cụm điều hướng nổi giữ cách hiển thị của bản web trước. Hai thanh tua hiển thị thời gian thực khi có tệp nhạc.
