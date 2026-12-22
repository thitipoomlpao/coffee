"use client";

import { useEffect, useRef, useState } from "react";
import { api, unlockSound, beepTwice, badge } from "../../lib/db";
import Settings from "./Settings";

export default function Owner() {
  const [session, setSession] = useState(null);
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const seen = useRef(null);

  function save(s) {
    if (s) localStorage.setItem("owner", JSON.stringify(s));
    else localStorage.removeItem("owner");
    setSession(s);
  }

  useEffect(() => setSession(JSON.parse(localStorage.getItem("owner"))), []);

  async function renew() {
    try {
      save(await api("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: { refresh_token: session.refresh_token } }));
    } catch (e) {
      if (e.status === 400 || e.status === 401) save(null);
    }
  }

  async function load() {
    try {
      const list = await api("/rest/v1/orders?status=neq.closed&order=no.asc", { token: session.access_token });
      const fresh = list.filter((o) => o.status === "new");
      if (seen.current && fresh.some((o) => !seen.current.has(o.id))) beepTwice();
      seen.current = new Set(list.map((o) => o.id));
      badge(fresh.length);
      setOrders(list);
      setError("");
    } catch (e) {
      if (e.status === 401) return renew();
      setError("โหลดออเดอร์ไม่สำเร็จ กำลังลองใหม่");
    }
  }

  useEffect(() => {
    if (!session) return;
    load();
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, [session]);

  async function login(e) {
    e.preventDefault();
    unlockSound();
    const { email, password } = Object.fromEntries(new FormData(e.target));
    try {
      save(await api("/auth/v1/token?grant_type=password", { method: "POST", body: { email, password } }));
      setError("");
    } catch {
      setError("เข้าสู่ระบบไม่สำเร็จ");
    }
  }

  async function setStatus(id, status) {
    unlockSound();
    try {
      await api(`/rest/v1/orders?id=eq.${id}`, { method: "PATCH", body: { status }, token: session.access_token });
      load();
    } catch {
      setError("บันทึกไม่สำเร็จ ลองกดอีกครั้ง");
    }
  }

  return (
    <main>
      <h1>ออเดอร์ของร้าน</h1>
      {error && <p role="alert">{error}</p>}
      {!session ? (
        <form onSubmit={login}>
          <input type="text" name="email" inputMode="email" autoComplete="username" placeholder="อีเมลเจ้าของร้าน" required />
          <input type="password" name="password" autoComplete="current-password" placeholder="รหัสผ่าน" required />
          <button className="primary">เข้าสู่ระบบ</button>
        </form>
      ) : editing ? (
        <>
          <button className="link" onClick={() => setEditing(false)}>← กลับไปหน้าออเดอร์</button>
          <Settings token={session.access_token} />
        </>
      ) : (
        <>
          <button className="link" onClick={() => setEditing(true)}>⚙️ ตั้งค่าเมนูและราคา</button>
          <button className="link" onClick={unlockSound}>เปิดเสียงแจ้งออเดอร์ใหม่</button>
          {!orders.length && <p>ยังไม่มีออเดอร์</p>}
          {orders.map((o) => (
            <div key={o.id} className="row">
              <div>
                <b>#{o.no} คุณ{o.customer_name}</b> · {o.total} ฿
                {o.items.map((l, i) => <small key={i}>{l.name} ({l.detail}) × {l.qty}</small>)}
              </div>
              {o.status === "new" ? (
                <button className="primary small" onClick={() => setStatus(o.id, "done")}>เสร็จแล้ว</button>
              ) : (
                <button className="primary small" onClick={() => setStatus(o.id, "closed")}>ลูกค้ารับแล้ว</button>
              )}
            </div>
          ))}
          <button className="link" onClick={() => save(null)}>ออกจากระบบ</button>
        </>
      )}
    </main>
  );
}
