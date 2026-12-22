import { api } from "../lib/db";

// ค่าเริ่มต้น ใช้จนกว่าเจ้าของร้านจะบันทึกค่าของตัวเองในหน้า /owner
export const DEFAULTS = {
  menu: [
    { name: "เอสเปรสโซ", icon: "☕", hot: 45, ice: 50, roast: true },
    { name: "อเมริกาโน", icon: "☕", hot: 50, ice: 55, roast: true },
    { name: "ลาเต้", icon: "🥛", hot: 60, ice: 65, roast: true },
    { name: "คาปูชิโน", icon: "☕", hot: 60, ice: 65, roast: true },
    { name: "มอคค่า", icon: "🍫", hot: 65, ice: 70, roast: true },
    { name: "ชาเขียวนม", icon: "🍵", hot: 60, ice: 65, roast: false },
  ],
  roasts: ["คั่วเข้ม", "คั่วกลาง", "คั่วอ่อน"],
  sweets: ["125%", "100%", "75%", "50%", "25%"],
};

// ค่าที่บันทึกแบบเดิมมีราคาเดียว (price) กับค่าเย็นบวกเพิ่ม (icedExtra)
function upgrade({ price, ...m }, icedExtra = 5) {
  return price === undefined ? m : { ...m, hot: price, ice: price + icedExtra };
}

export async function loadSettings() {
  const rows = await api("/rest/v1/shop_settings?id=eq.1&select=data");
  const { icedExtra, ...data } = rows[0]?.data || {};
  const settings = { ...DEFAULTS, ...data };
  return { ...settings, menu: settings.menu.map((m) => upgrade(m, icedExtra)) };
}
