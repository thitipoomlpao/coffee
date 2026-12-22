"use client";

import { useEffect, useRef, useState } from "react";
import { api, unlockSound, beepAlert, badge, subscribePush } from "../../lib/db";
import Settings from "./Settings";
import InstallButton from "../InstallButton";

// จำการเข้าสู่ระบบไว้ 5 วันนับจากวันที่ล็อกอิน
const REMEMBER = 5 * 24 * 60 * 60 * 1000;

export default function Owner() {
  const [session, setSession] = useState(null);
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [sound, setSound] = useState(false);
  const pending = orders.filter((o) => o.status === "new").length;
  const seen = useRef(null);

  function save(s) {
    if (s) localStorage.setItem("owner", JSON.stringify(s));
    else localStorage.removeItem("owner");
    setSession(s);
  }

  useEffect(() => {
    const s = JSON.parse(localStorage.getItem("owner"));
    if (!s) return;
    if (Date.now() > s.until) return save(null);
    save({ ...s, until: s.until || Date.now() + REMEMBER });
  }, []);

  async function renew() {
    try {
      const next = await api("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: { refresh_token: session.refresh_token } });
      save({ ...next, until: session.until });
    } catch (e) {
      if (e.status === 400 || e.status === 401) save(null);
    }
  }

  async function load() {
    if (Date.now() > session.until) return save(null);
    try {
      const list = await api("/rest/v1/orders?status=neq.closed&order=no.asc", { token: session.access_token });
      const fresh = list.filter((o) => o.status === "new");
      if (seen.current && fresh.some((o) => !seen.current.has(o.id))) beepAlert();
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
      const next = await api("/auth/v1/token?grant_type=password", { method: "POST", body: { email, password } });
      save({ ...next, until: Date.now() + REMEMBER });
      setError("");
    } catch {
      setError("เข้าสู่ระบบไม่สำเร็จ");
    }
  }

  // เปิดเสียงในหน้า และลงทะเบียนเครื่องนี้ให้รับแจ้งเตือนตอนปิดจอ
  async function enableAlerts() {
    unlockSound();
    beepAlert();
    setSound(true);
    try {
      const subscription = await subscribePush();
      await api("/rest/v1/owner_push?on_conflict=endpoint", {
        method: "POST",
        body: { endpoint: subscription.endpoint, subscription },
        token: session.access_token,
        headers: { Prefer: "resolution=ignore-duplicates" },
      });
      alert("เครื่องนี้จะได้รับแจ้งเตือนเมื่อมีออเดอร์ใหม่");
    } catch (e) {
      alert(`เปิดแจ้งเตือนไม่สำเร็จ: ${e.message}`);
    }
  }

  async function setStatus(id, status) {
    unlockSound();
    try {
      await api(`/rest/v1/orders?id=eq.${id}`, { method: "PATCH", body: { status }, token: session.access_token });
      load();
      if (status === "done") {
        api("/functions/v1/notify-ready", { method: "POST", body: { order_id: id }, token: session.access_token })
          .catch(() => alert("บันทึกแล้ว แต่ส่งแจ้งเตือนหาลูกค้าไม่สำเร็จ"));
      }
    } catch {
      setError("บันทึกไม่สำเร็จ ลองกดอีกครั้ง");
    }
  }

  return (
    <>
      {session && (
        <nav className="navbar">
          <div>
            <div className="top">
              <strong>☕ VAN COFFEE LPAO</strong>
              <button className="chip" onClick={enableAlerts}>{sound ? "🔔 เปิดแล้ว" : "🔕 เปิดแจ้งเตือน"}</button>
              <button className="chip" onClick={() => save(null)}>ออก</button>
              <InstallButton className="chip" />
            </div>
            <div className="tabs">
              <button aria-current={!editing || undefined} onClick={() => setEditing(false)}>
                ออเดอร์{pending > 0 && <span className="count">{pending}</span>}
              </button>
              <button aria-current={editing || undefined} onClick={() => setEditing(true)}>ตั้งค่าเมนู</button>
            </div>
          </div>
        </nav>
      )}
      <main>
      {!session && (
        <header>
          <h1>ออเดอร์ของร้าน</h1>
          <InstallButton />
        </header>
      )}
      {error && <p role="alert">{error}</p>}
      {!session ? (
        <form onSubmit={login}>
          <input type="text" name="email" inputMode="email" autoComplete="username" placeholder="อีเมลเจ้าของร้าน" required />
          <input type="password" name="password" autoComplete="current-password" placeholder="รหัสผ่าน" required />
          <button className="primary">เข้าสู่ระบบ</button>
        </form>
      ) : editing ? (
        <Settings token={session.access_token} />
      ) : (
        <>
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
        </>
      )}
      </main>
    </>
  );
}
