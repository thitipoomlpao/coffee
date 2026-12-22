import "./globals.css";

export const metadata = { title: "สั่งกาแฟ" };

export default function RootLayout({ children }) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  );
}
