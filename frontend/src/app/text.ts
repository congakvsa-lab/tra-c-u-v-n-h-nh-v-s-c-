/** Bỏ dấu, chữ thường: "Nhiệt độ ổ" -> "nhiet do o" */
export const bo_dau = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "d").toLowerCase()
