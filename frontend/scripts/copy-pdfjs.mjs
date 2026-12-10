// Chép phông chữ, bảng mã của PDF.js vào public/pdfjs để xem PDF không cần tải gì từ mạng
import fs from "node:fs"
import path from "node:path"
const src = path.resolve(import.meta.dirname, "../node_modules/pdfjs-dist")
const dst = path.resolve(import.meta.dirname, "../public/pdfjs")
for (const d of ["standard_fonts", "cmaps", "wasm", "iccs"]) {
  if (fs.existsSync(path.join(src, d))) fs.cpSync(path.join(src, d), path.join(dst, d), { recursive: true })
}
