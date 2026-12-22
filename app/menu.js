import { api } from "../lib/db";

// ค่าเริ่มต้น ใช้จนกว่าเจ้าของร้านจะบันทึกค่าของตัวเองในหน้า /owner
export const DEFAULTS = {
  menu: [
    { name: "เอสเปรสโซ", icon: "☕", price: 45, roast: true },
    { name: "อเมริกาโน", icon: "☕", price: 50, roast: true },
    { name: "ลาเต้", icon: "🥛", price: 60, roast: true },
    { name: "คาปูชิโน", icon: "☕", price: 60, roast: true },
    { name: "มอคค่า", icon: "🍫", price: 65, roast: true },
    { name: "ชาเขียวนม", icon: "🍵", price: 60, roast: false },
  ],
  icedExtra: 5,
  roasts: ["คั่วเข้ม", "คั่วกลาง", "คั่วอ่อน"],
  sweets: ["125%", "100%", "75%", "50%", "25%"],
};

export async function loadSettings() {
  const rows = await api("/rest/v1/shop_settings?id=eq.1&select=data");
  return { ...DEFAULTS, ...rows[0]?.data };
}
