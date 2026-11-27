# [Feature] Setup & Pembuatan REST API Service (Elysia.js + MySQL + Prisma ORM)

## 📌 Ringkasan (Overview)
Membuat fondasi REST API service menggunakan **Elysia.js** (di atas runtime **Bun**), database **MySQL**, dan **Prisma ORM**. Service ini harus memiliki struktur kode yang rapi, validasi request yang jelas, penanganan error yang konsisten, serta contoh endpoint CRUD yang siap dijalankan dan diuji.

> **Target Pelaksana:** Junior Programmer / AI Coding Assistant.  
> Ikuti setiap langkah secara berurutan dan pastikan seluruh **Acceptance Criteria** di bagian bawah terpenuhi.

---

## 🛠️ Tech Stack & Prasyarat
Pastikan environment lokal sudah memiliki:
1. **Bun** (versi terbaru, v1.1+ direkomendasikan) — runtime untuk menjalankan Elysia.js.
   - Cek instalasi: `bun --version`
2. **MySQL Server** (versi 8.0+ atau MariaDB yang kompatibel) berjalan di lokal atau Docker.
   - Siapkan 1 database kosong, misalnya `belajar_api_db`.
3. **Git** untuk version control.

Stack yang digunakan di proyek:
- **Runtime:** Bun
- **Web Framework:** `elysia`
- **ORM:** `prisma` (CLI/dev) & `@prisma/client` (runtime)
- **Database:** MySQL
- **Bahasa:** TypeScript

---

## 📁 Target Struktur Folder
Setelah selesai, struktur proyek minimal harus terlihat seperti ini:

```text
.
├── prisma/
│   ├── migrations/          # Dihasilkan otomatis oleh Prisma Migrate
│   └── schema.prisma        # Definisi koneksi DB & model tabel
├── src/
│   ├── lib/
│   │   └── prisma.ts        # Singleton instance PrismaClient
│   ├── routes/
│   │   └── items.ts         # Contoh route CRUD (bisa disesuaikan kebutuhan)
│   └── index.ts             # Entry point aplikasi Elysia + health check + error handler
├── .env                     # Kredensial lokal (JANGAN di-commit ke Git)
├── .env.example             # Template environment variable (WAJIB di-commit)
├── .gitignore               # Mengabaikan node_modules, .env, dll.
├── package.json
└── tsconfig.json
```

---

## 🚀 Langkah Implementasi (Step-by-Step)

### Langkah 1: Inisialisasi Proyek & Install Dependencies
Jika folder belum memiliki `package.json`, inisialisasi proyek Bun dan install Elysia serta Prisma:

```bash
bun init -y
bun add elysia @prisma/client
bun add -d prisma typescript @types/bun
```

Pastikan di `package.json` terdapat script untuk development dan start:
```json
{
  "scripts": {
    "dev": "bun --watch src/index.ts",
    "start": "bun src/index.ts",
    "db:migrate": "bunx prisma migrate dev",
    "db:generate": "bunx prisma generate",
    "db:studio": "bunx prisma studio"
  }
}
```

---

### Langkah 2: Konfigurasi `.gitignore` dan Environment Variables
1. Buat atau perbarui file `.gitignore` agar minimal berisi:
   ```gitignore
   node_modules/
   .env
   dist/
   ```
2. Buat file `.env.example` sebagai template untuk developer lain:
   ```env
   PORT=3000
   DATABASE_URL="mysql://root:password@localhost:3306/belajar_api_db"
   ```
3. Salin `.env.example` menjadi `.env` dan sesuaikan `USER`, `PASSWORD`, `HOST`, `PORT`, serta nama database MySQL yang aktif.

---

### Langkah 3: Setup Prisma & Schema Database MySQL
1. Inisialisasi Prisma:
   ```bash
   bunx prisma init
   ```
2. Buka `prisma/schema.prisma`, ubah `provider` menjadi `mysql` dan tambahkan contoh model `Item` (sebagai baseline CRUD):

   ```prisma
   generator client {
     provider = "prisma-client-js"
   }

   datasource db {
     provider = "mysql"
     url      = env("DATABASE_URL")
   }

   model Item {
     id          Int      @id @default(autoincrement())
     name        String   @db.VarChar(150)
     description String?  @db.Text
     price       Int      @default(0)
     createdAt   DateTime @default(now())
     updatedAt   DateTime @updatedAt

     @@map("items")
   }
   ```
3. Jalankan migrasi pertama untuk membuat tabel di MySQL dan generate Prisma Client:
   ```bash
   bunx prisma migrate dev --name init
   bunx prisma generate
   ```

> **Catatan:** Setiap kali mengubah `prisma/schema.prisma`, wajib menjalankan `bunx prisma migrate dev` dan `bunx prisma generate`.

---

### Langkah 4: Buat Prisma Client Singleton (`src/lib/prisma.ts`)
Saat menggunakan mode `--watch` di development, file bisa di-reload berkali-kali. Gunakan pola singleton agar koneksi ke MySQL tidak menumpuk dan menyebabkan error *Too many connections*:

```ts
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: ["warn", "error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
```

---

### Langkah 5: Buat Route CRUD (`src/routes/items.ts`)
Gunakan fitur **TypeBox (`t`)** bawaan Elysia untuk memvalidasi `body` dan `params` sebelum menyentuh database.

Buat file `src/routes/items.ts` dengan endpoint berikut:
- `GET /api/items` — Mengambil semua data item (urutkan dari terbaru).
- `GET /api/items/:id` — Mengambil 1 data item berdasarkan `id`. Kembalikan status `404` jika tidak ditemukan.
- `POST /api/items` — Membuat item baru (`name` wajib string min 1 karakter, `description` opsional, `price` integer >= 0). Kembalikan status `201`.
- `PATCH /api/items/:id` — Memperbarui sebagian/seluruh field item berdasarkan `id`. Kembalikan `404` jika `id` tidak ada.
- `DELETE /api/items/:id` — Menghapus item berdasarkan `id`. Kembalikan `404` jika `id` tidak ada.

**Format Response Standar:**
- Sukses:
  ```json
  {
    "success": true,
    "message": "Pesan singkat",
    "data": {}
  }
  ```
- Gagal / Error:
  ```json
  {
    "success": false,
    "message": "Penjelasan error yang jelas"
  }
  ```

---

### Langkah 6: Setup Entry Point & Error Handling (`src/index.ts`)
Buat `src/index.ts` yang menggabungkan:
1. Inisialisasi `new Elysia()`
2. Global error handler (`.onError(...)`):
   - Tangani error validasi Elysia (`VALIDATION`) dengan status `400`.
   - Tangani error `NOT_FOUND` dengan status `404`.
   - Tangani error Prisma yang umum (misalnya `P2025` record not found -> `404`, `P2002` unique constraint -> `409`).
   - Fallback error tak terduga dengan status `500` (tanpa membocorkan detail sensitif ke client).
3. Endpoint **Health Check**:
   - `GET /health` — Menjalankan query ringan `await prisma.$queryRaw\`SELECT 1\`` untuk memastikan aplikasi dan koneksi MySQL sama-sama sehat.
4. Daftarkan route `itemsRoutes` dari `src/routes/items.ts`.
5. Jalankan server pada port dari `process.env.PORT ?? 3000`.

---

## 🧪 Cara Pengujian (Verification)
Jalankan server dalam mode development:
```bash
bun run dev
```

Uji seluruh endpoint menggunakan `curl` (atau Postman/Insomnia):

1. **Health Check:**
   ```bash
   curl http://localhost:3000/health
   ```
2. **Create Item (`POST`):**
   ```bash
   curl -X POST http://localhost:3000/api/items \
     -H "Content-Type: application/json" \
     -d '{"name":"Keyboard Mechanical","description":"Switch Brown","price":750000}'
   ```
3. **Get All Items (`GET`):**
   ```bash
   curl http://localhost:3000/api/items
   ```
4. **Get Item by ID (`GET`):**
   ```bash
   curl http://localhost:3000/api/items/1
   ```
5. **Update Item (`PATCH`):**
   ```bash
   curl -X PATCH http://localhost:3000/api/items/1 \
     -H "Content-Type: application/json" \
     -d '{"price":700000}'
   ```
6. **Delete Item (`DELETE`):**
   ```bash
   curl -X DELETE http://localhost:3000/api/items/1
   ```
7. **Uji Validasi & 404:**
   - Kirim `POST /api/items` dengan `body` kosong `{}` -> harus mengembalikan status `400`.
   - Akses `GET /api/items/99999` -> harus mengembalikan status `404`.

---

## ✅ Acceptance Criteria (Checklist Selesai)
Issue ini dianggap **selesai** jika semua poin di bawah ini terpenuhi:
- [ ] Proyek terinisialisasi dengan Bun, Elysia.js, TypeScript, dan Prisma ORM.
- [ ] File `.env.example` dan `.gitignore` tersedia, dan `.env` tidak ikut ter-commit di Git.
- [ ] `prisma/schema.prisma` terkonfigurasi menggunakan `mysql` dan migrasi awal (`prisma/migrations/`) berhasil dijalankan ke database MySQL.
- [ ] Prisma Client menggunakan pola singleton di `src/lib/prisma.ts`.
- [ ] Endpoint `GET /health` berhasil memverifikasi koneksi server dan database MySQL.
- [ ] Seluruh endpoint CRUD (`/api/items`) berfungsi dengan validasi input Elysia (`t`) dan format response JSON yang konsisten.
- [ ] Error validasi (`400`), data tidak ditemukan (`404`), dan error server (`500`) tertangani dengan rapi melalui global error handler.
- [ ] Server dapat dijalankan tanpa error dengan perintah `bun run dev` dan seluruh skenario `curl` di atas berhasil diuji.
