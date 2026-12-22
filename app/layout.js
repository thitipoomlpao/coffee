import "./globals.css";

// Next ไม่เติม basePath ให้ path ใน metadata เอง
const base = process.env.BASE_PATH || "";

export const metadata = {
  title: "สั่งกาแฟ",
  manifest: `${base}/manifest.webmanifest`,
  icons: { apple: `${base}/apple-icon.png` },
  appleWebApp: { capable: true, title: "สั่งกาแฟ" },
};

export const viewport = { themeColor: "#7b4a2d" };

export default function RootLayout({ children }) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  );
}
