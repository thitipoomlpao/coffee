"use client";

import { useEffect, useState } from "react";
import { api } from "../../lib/db";
import { loadSettings } from "../menu";

const split = (text) => [...new Set(text.split(",").map((s) => s.trim()).filter(Boolean))];

export default function Settings({ token }) {
  const [form, setForm] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    loadSettings()
      .then((s) => setForm({ ...s, roasts: s.roasts.join(", "), sweets: s.sweets.join(", ") }))
      .catch(() => setMessage("โหลดการตั้งค่าไม่สำเร็จ (รัน supabase/settings.sql แล้วหรือยัง)"));
  }, []);

  if (!form) return <p>{message || "กำลังโหลด…"}</p>;

  const change = (patch) => {
    setForm({ ...form, ...patch });
    setMessage("");
  };
  const changeItem = (i, patch) => change({ menu: form.menu.map((m, j) => (j === i ? { ...m, ...patch } : m)) });

  async function save(e) {
    e.preventDefault();
    const data = {
      menu: form.menu.map((m) => ({ ...m, name: m.name.trim(), price: Number(m.price) })),
      icedExtra: Number(form.icedExtra),
      roasts: split(form.roasts),
      sweets: split(form.sweets),
    };
    const names = data.menu.map((m) => m.name);
    if (!names.length || names.includes("") || new Set(names).size !== names.length) return setMessage("ต้องมีเมนูอย่างน้อย 1 รายการ และชื่อต้องไม่ว่างหรือซ้ำกัน");
    if (!data.sweets.length) return setMessage("ต้องมีระดับความหวานอย่างน้อย 1 ระดับ");
    try {
      const rows = await api("/rest/v1/shop_settings?id=eq.1", { method: "PATCH", body: { data }, token, headers: { Prefer: "return=representation" } });
      setMessage(rows.length ? "บันทึกแล้ว ✅" : "บันทึกไม่สำเร็จ");
    } catch {
      setMessage("บันทึกไม่สำเร็จ ลองอีกครั้ง");
    }
  }

  return (
    <form onSubmit={save}>
      <h2>เมนูและราคา</h2>
      {form.menu.map((m, i) => (
        <div key={i} className="edit">
          <input type="text" aria-label="ไอคอน" className="icon-input" value={m.icon} maxLength={4} onChange={(e) => changeItem(i, { icon: e.target.value })} />
          <input type="text" aria-label="ชื่อเมนู" placeholder="ชื่อเมนู" className="name-input" value={m.name} maxLength={40} required onChange={(e) => changeItem(i, { name: e.target.value })} />
          <input type="number" aria-label="ราคา" placeholder="ราคา" min="0" max="1000" required value={m.price} onChange={(e) => changeItem(i, { price: e.target.value })} />
          <label><input type="checkbox" checked={!!m.roast} onChange={(e) => changeItem(i, { roast: e.target.checked })} /> เลือกคั่วได้</label>
          <button type="button" className="link" onClick={() => change({ menu: form.menu.filter((_, j) => j !== i) })}>ลบ</button>
        </div>
      ))}
      <button type="button" className="link" onClick={() => change({ menu: [...form.menu, { name: "", icon: "☕", price: "", roast: true }] })}>+ เพิ่มเมนู</button>
      <label>เมนูเย็นบวกเพิ่ม (บาท)<input type="number" min="0" max="1000" required value={form.icedExtra} onChange={(e) => change({ icedExtra: e.target.value })} /></label>
      <label>ระดับคั่ว (คั่นด้วย , เว้นว่างถ้าไม่ให้เลือก)<input type="text" value={form.roasts} onChange={(e) => change({ roasts: e.target.value })} /></label>
      <label>ระดับความหวาน (คั่นด้วย ,)<input type="text" value={form.sweets} onChange={(e) => change({ sweets: e.target.value })} /></label>
      <button className="primary">บันทึก</button>
      {message && <p role="status">{message}</p>}
    </form>
  );
}
