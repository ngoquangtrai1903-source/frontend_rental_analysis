# RentIQ — Phân tích thị trường cho thuê Đà Nẵng

RentIQ là ứng dụng web phân tích dữ liệu nhà cho thuê tại Đà Nẵng. Dashboard truy vấn dữ liệu từ bảng `gold.rental_room` trên Supabase, hỗ trợ lọc và xem thống kê theo khu vực, tiện ích, rủi ro ngập lụt và các chỉ số phân tích nâng cao.

## Tính năng hiện có

- **Tổng quan:** KPI, phân bố giá, xu hướng và danh sách tin đăng có phân trang.
- **Vị trí & khu vực:** bản đồ Mapbox, cụm điểm, thông tin tin đăng và liên kết mở vị trí trên Google Maps.
- **Tiện ích:** so sánh giá theo tiện ích và tình trạng nội thất.
- **Rủi ro ngập lụt:** thống kê theo mức rủi ro, lịch sử ngập và khu vực.
- **Phân tích nâng cao:** phân tích khoảng cách, giá theo diện tích, tương quan và cơ hội đầu tư.
- **Dự đoán giá:** ước tính giá phòng trọ/căn hộ; cần đăng nhập Google. Có thể kết nối backend FastAPI hoặc dùng chế độ mô phỏng khi backend không sẵn sàng.
- **Bộ lọc dùng chung:** khu vực, loại hình, nội thất, giá, diện tích, rủi ro, tiện ích và từ khóa.
- **Giao diện Việt/Anh**, tùy chọn giao diện tối và chính sách quyền riêng tư.
- **Giải thích biểu đồ:** dùng một trong các nhà cung cấp AI được cấu hình hoặc bộ phân tích cục bộ.

## Công nghệ và phiên bản

Các phiên bản dưới đây được đối chiếu với `package.json` và `package-lock.json` hiện tại:

- Next.js **16.5.0** (App Router), React **19.3.1**, TypeScript **7.0.2**.
- Supabase JS/SSR, TanStack Query và Zustand.
- Mapbox GL JS với `react-map-gl`, Recharts, Lucide React.
- Node.js **20.9.0 trở lên** (yêu cầu của Next.js hiện tại), npm.
- Gói npm có tên `danang-rental-dashboard`, phiên bản **1.0.0**.

## Chạy ứng dụng

```powershell
npm ci
Copy-Item .env.example .env.local
```

Mở `.env.local` và cấu hình các biến cần dùng:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
NEXT_PUBLIC_MAPBOX_TOKEN=pk.YOUR_MAPBOX_PUBLIC_TOKEN
```

Supabase cần có bảng `gold.rental_room` và quyền truy cập phù hợp cho ứng dụng. Mapbox token là cần thiết để tải bản đồ. Khi triển khai dự án riêng, hãy dùng thông tin cấu hình của Supabase/Mapbox của bạn; không đưa service-role key, secret key hoặc thông tin bí mật vào biến `NEXT_PUBLIC_*`.

Khởi động máy chủ phát triển:

```powershell
npm run dev
```

Mở [http://localhost:3000](http://localhost:3000).

Để truy cập từ điện thoại/máy khác trong cùng mạng:

```powershell
npm run dev:lan
ipconfig
```

Mở `http://<IPv4-của-máy-tính>:3000` trên thiết bị cùng mạng. Cho phép Node.js qua Windows Firewall nếu được hỏi. Có thể chạy HTTPS local bằng `npm run dev:lan:https`; trình duyệt sẽ cảnh báo vì chứng chỉ phát triển là chứng chỉ tự ký.

## Biến môi trường tùy chọn

| Biến | Dùng cho |
| --- | --- |
| `FASTAPI_BACKEND_URL` | Địa chỉ backend FastAPI cho API dự đoán và metadata; mặc định thử `127.0.0.1:8000`, rồi `localhost:8000`. |
| `OPENROUTER_API_KEY`, `OPENROUTER_MODEL` | Giải thích biểu đồ qua OpenRouter. |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Giải thích biểu đồ qua Google Gemini. |
| `GROQ_API_KEY`, `GROQ_MODEL` | Giải thích biểu đồ qua Groq. |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | Giải thích biểu đồ qua OpenAI. |
| `OLLAMA_BASE_URL`, `OLLAMA_MODEL` | Giải thích biểu đồ qua Ollama cục bộ. |
| `SITE_URL` | URL gửi kèm yêu cầu OpenRouter. |

Chỉ cần cấu hình một nhà cung cấp AI nếu muốn dùng giải thích từ mô hình ngôn ngữ. Nếu không cấu hình, API giải thích biểu đồ dùng bộ phân tích cục bộ. Không đưa API key bí mật vào biến có tiền tố `NEXT_PUBLIC_`.

## Dự đoán giá và backend FastAPI

`main.py` là backend FastAPI tùy chọn, phục vụ dự đoán có giải thích SHAP. Giao diện Next.js gọi backend qua các route `/api/predict` và `/api/meta`. Để dùng mô hình đã huấn luyện, cần cài các thư viện Python mà backend import và cung cấp các file model, metadata, dữ liệu nền mà `main.py` yêu cầu; có thể cấu hình đường dẫn bằng các biến `ROOM_*`, `APARTMENT_*`, `MODEL_PATH`, `META_PATH` và `CSV_PATH`.

Chạy backend sau khi chuẩn bị môi trường Python và các artifact:

```powershell
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Đặt `FASTAPI_BACKEND_URL` trong `.env.local` nếu backend chạy ở địa chỉ khác. Khi backend ngoại tuyến, giao diện có thể chuyển sang chế độ mô phỏng cục bộ; kết quả mô phỏng không phải dự đoán từ model FastAPI đã huấn luyện.

Phân hệ dự đoán yêu cầu người dùng đăng nhập bằng Google qua Supabase Auth. Cần bật Google provider và cấu hình URL callback `/auth/callback` trong dự án Supabase. Các phân hệ dashboard còn lại không yêu cầu đăng nhập.

## Scripts

| Lệnh | Mô tả |
| --- | --- |
| `npm run dev` | Chạy Next.js ở chế độ phát triển. |
| `npm run dev:lan` | Chạy máy chủ phát triển trên mạng LAN. |
| `npm run dev:lan:https` | Chạy máy chủ phát triển LAN với HTTPS tự ký. |
| `npm run lint` | Chạy lint dự án. |
| `npm run typecheck` | Kiểm tra kiểu TypeScript. |
| `npm test` | Chạy các bài kiểm thử Node.js. |
| `npm run check` | Chạy lint, typecheck và test. |
| `npm run build` | Tạo bản build production. |
| `npm start` | Chạy bản build production. |

Build và khởi chạy production:

```powershell
npm run build
npm start
```

## Cấu trúc chính

```text
app/
  api/                 # API routes: truy vấn Gold, dự đoán, metadata, giải thích biểu đồ
  auth/callback/       # Hoàn tất đăng nhập OAuth
  components/          # Các phân hệ dashboard, biểu đồ và bản đồ
  hooks/               # Hooks lấy dữ liệu
  store/               # Trạng thái bộ lọc và ngôn ngữ
  page.tsx             # Trang dashboard và điều hướng phân hệ
lib/
  database.types.ts    # Kiểu dữ liệu Supabase
  goldQueryService.ts  # Truy vấn và tổng hợp dữ liệu rental_room
  floodRisk.ts         # Tổng hợp chỉ số rủi ro ngập
main.py                # Backend FastAPI dự đoán giá tùy chọn
scripts/               # Lệnh lint
tests/                 # Kiểm thử Node.js
```

## Triển khai

Có thể triển khai ứng dụng Next.js trên Vercel hoặc nền tảng tương thích Next.js. Cấu hình các biến Supabase và Mapbox trong môi trường triển khai; thêm biến AI hoặc `FASTAPI_BACKEND_URL` nếu dùng các tích hợp tương ứng. Nếu dùng đăng nhập Google, cập nhật URL site và callback trong cấu hình Supabase Auth. Backend FastAPI và các model/artifact cần được triển khai riêng nếu muốn dùng model dự đoán đã huấn luyện.
