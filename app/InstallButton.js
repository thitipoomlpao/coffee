"use client";

import { useEffect, useState } from "react";

export default function InstallButton({ className = "install" }) {
  const [show, setShow] = useState(false);
  const [prompt, setPrompt] = useState(null);
  const [help, setHelp] = useState("");

  useEffect(() => {
    // เปิดจากไอคอนบนหน้าจออยู่แล้ว ไม่ต้องแสดงปุ่ม
    setShow(!window.matchMedia("(display-mode: standalone)").matches && !navigator.standalone);
    const ready = (e) => {
      e.preventDefault();
      setPrompt(e);
    };
    const installed = () => setShow(false);
    window.addEventListener("beforeinstallprompt", ready);
    window.addEventListener("appinstalled", installed);
    return () => {
      window.removeEventListener("beforeinstallprompt", ready);
      window.removeEventListener("appinstalled", installed);
    };
  }, []);

  async function install() {
    if (prompt) {
      prompt.prompt();
      setPrompt(null);
      return;
    }
    // iPhone ไม่ให้เว็บสั่งติดตั้งเอง ต้องบอกวิธีกด
    setHelp(
      /iPhone|iPad|iPod/.test(navigator.userAgent)
        ? "กดปุ่มแชร์ (สี่เหลี่ยมมีลูกศรขึ้น) แล้วเลือก “เพิ่มไปยังหน้าจอโฮม”"
        : "เปิดเมนู ⋮ ของเบราว์เซอร์ แล้วเลือก “เพิ่มลงในหน้าจอหลัก” หรือ “ติดตั้งแอป”"
    );
  }

  if (!show) return null;
  return (
    <>
      <button className={className} aria-label="เพิ่มลงหน้าจอหลัก" title="เพิ่มลงหน้าจอหลัก" onClick={install}>+</button>
      {help && <p role="status">{help} (ถ้าเปิดจาก LINE หรือ Facebook ให้เปิดใน Safari หรือ Chrome ก่อน)</p>}
    </>
  );
}
