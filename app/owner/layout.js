// หน้าร้านมี manifest ของตัวเอง ไอคอนบนหน้าจอจึงเปิดมาที่ /owner
const base = process.env.BASE_PATH || "";

export const metadata = {
  title: "ร้าน VAN COFFEE",
  manifest: `${base}/owner.webmanifest`,
  appleWebApp: { capable: true, title: "ร้าน VAN" },
};

export default function OwnerLayout({ children }) {
  return children;
}
