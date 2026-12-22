"use client";

import { useEffect, useRef, useState } from "react";
import { DEFAULTS, loadSettings } from "./menu";
import InstallButton from "./InstallButton";
import { api, unlockSound, beepAlert, badge, subscribePush } from "../lib/db";


function Modal({ open, onClose, children }) {
  const ref = useRef(null);
  useEffect(() => {
    if (open && !ref.current.open) ref.current.showModal();
    if (!open && ref.current.open) ref.current.close();
  }, [open]);
  return <dialog ref={ref} onClose={onClose}>{children}</dialog>;
}

function Choices({ legend, values, value, onChange }) {
  return (
    <fieldset>
      <legend>{legend}</legend>
      <div className="choices">
        {values.map((v) => (
          <label key={v}>
            <input type="radio" name={legend} checked={v === value} onChange={() => onChange(v)} />
            <span>{v}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function Home() {
  const [shop, setShop] = useState(DEFAULTS);
  const [roast, setRoast] = useState("");
  const [note, setNote] = useState("");
  const [selected, setSelected] = useState(null);
  const [temp, setTemp] = useState("เย็น");
  const [sweet, setSweet] = useState("100%");
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [name, setName] = useState("");
  const [orders, setOrders] = useState([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const ready = orders.filter((o) => o.status === "done");
  const waiting = orders.filter((o) => o.status === "new").map((o) => o.id).join();

  useEffect(() => void loadSettings().then(setShop).catch(() => {}), []);

  // เปิดแอปใหม่ เสียงจะใช้ได้หลังแตะจอครั้งแรก
  useEffect(() => document.addEventListener("pointerdown", unlockSound, { once: true }), []);

  // เก็บออเดอร์ของเครื่องนี้ไว้ เปิดแอปใหม่ก็ยังตามสถานะได้
  useEffect(() => setOrders(JSON.parse(localStorage.getItem("orders")) || []), []);

  // ลงทะเบียนรับแจ้งเตือนของออเดอร์นี้ แล้วบอกผลบนการ์ด
  async function savePush(id, subscribing) {
    let result = "ok";
    try {
      const sub = await subscribing;
      await api("/rest/v1/rpc/save_push", { method: "POST", body: { p_id: id, p_sub: sub } });
    } catch (e) {
      result = e.message;
    }
    update((list) => list.map((o) => (o.id === id ? { ...o, push: result } : o)));
  }

  function update(change) {
    setOrders((list) => {
      const next = change(list);
      localStorage.setItem("orders", JSON.stringify(next));
      return next;
    });
  }

  useEffect(() => {
    if (!waiting) return;
    let busy = false;
    async function check() {
      if (busy) return;
      busy = true;
      for (const id of waiting.split(",")) {
        try {
          const status = await api("/rest/v1/rpc/order_status", { method: "POST", body: { p_id: id } });
          if (status === "new") continue;
          if (status === "done") beepAlert();
          update((list) => list.map((o) => (o.id === id ? { ...o, status: status || "closed" } : o)));
        } catch {}
      }
      busy = false;
    }
    check();
    const timer = setInterval(check, 5000);
    return () => clearInterval(timer);
  }, [waiting]);

  useEffect(() => badge(ready.length), [ready.length]);

  const count = cart.reduce((s, l) => s + l.qty, 0);
  const total = cart.reduce((s, l) => s + l.price * l.qty, 0);
  const price = selected ? (temp === "เย็น" ? selected.ice : selected.hot) : 0;
  // ช่องราคาที่เว้นว่างไว้ = ไม่ขายแบบนั้น
  const temps = [selected?.hot != null && "ร้อน", selected?.ice != null && "เย็น"].filter(Boolean);

  function choose(item) {
    setSelected(item);
    setNote("");
    setTemp(item.ice != null ? "เย็น" : "ร้อน");
    setSweet(shop.sweets.includes("100%") ? "100%" : shop.sweets[0]);
    setRoast(!item.roast ? "" : shop.roasts.includes("คั่วกลาง") ? "คั่วกลาง" : shop.roasts[0] || "");
  }

  function add() {
    const detail = [temp, roast, `หวาน ${sweet}`, note.trim()].filter(Boolean).join(" · ");
    const key = `${selected.name}|${detail}`;
    setCart((c) =>
      c.some((l) => l.key === key)
        ? c.map((l) => (l.key === key ? { ...l, qty: l.qty + 1 } : l))
        : [...c, { key, name: selected.name, detail, price, qty: 1 }]
    );
    setSelected(null);
  }

  function changeQty(key, delta) {
    const next = cart
      .map((l) => (l.key === key ? { ...l, qty: l.qty + delta } : l))
      .filter((l) => l.qty > 0);
    setCart(next);
    if (!next.length) setCartOpen(false);
  }

  async function order(e) {
    e.preventDefault();
    if (sending) return;
    unlockSound();
    // ขออนุญาตแจ้งเตือนตอนกดปุ่ม (iPhone บังคับ) ถ้าไม่ได้ก็ยังสั่งได้ตามปกติ
    const push = subscribePush();
    push.catch(() => {});
    setSending(true);
    setError("");
    try {
      const items = cart.map(({ name, detail, price, qty }) => ({ name, detail, price, qty }));
      const { id, no } = await api("/rest/v1/rpc/place_order", { method: "POST", body: { p_name: name.trim(), p_items: items, p_total: total } });
      update((list) => [...list.filter((o) => o.status !== "closed"), { id, no, total, status: "new" }]);
      setCart([]);
      setName("");
      setCartOpen(false);
      savePush(id, push);
      api("/functions/v1/notify-ready", { method: "POST", body: { order_id: id, event: "new" } }).catch(() => {});
    } catch {
      setError("ส่งออเดอร์ไม่สำเร็จ ลองอีกครั้ง");
    }
    setSending(false);
  }

  return (
    <>
      <header>
        <h1>☕ VAN COFFEE LPAO</h1>
        <p>แตะเมนูที่ต้องการ แล้วกดดูตะกร้า</p>
        <InstallButton />
      </header>

      <main>
        {orders.filter((o) => o.status !== "closed").map((o) => (
          <div key={o.id} className={o.status === "done" ? "status done" : "status"} role="status">
            <b>ออเดอร์ #{o.no} · {o.total} ฿</b>
            {o.status === "done" ? (
              <>
                <span>✅ เสร็จแล้ว มารับได้เลย</span>
                <button className="link" onClick={() => update((list) => list.filter((x) => x.id !== o.id))}>รับแล้ว</button>
              </>
            ) : (
              <>
                <span>กำลังทำ… {o.push === "ok" ? "🔔 จะแจ้งเตือนเมื่อเสร็จ ปิดจอได้" : "เปิดหน้านี้ค้างไว้เพื่อรอเสียงเรียก"}</span>
                {o.push !== "ok" && (
                  <>
                    {o.push && <small role="alert">{o.push}</small>}
                    <button className="link" onClick={() => savePush(o.id, subscribePush())}>🔔 เปิดแจ้งเตือน</button>
                  </>
                )}
              </>
            )}
          </div>
        ))}
        <div className="menu">
          {shop.menu.map((m) => (
            <button key={m.name} className="item" onClick={() => choose(m)}>
              <span className="icon">{m.icon}</span>
              <span>{m.name}</span>
              <span className="price">{[m.hot != null && `ร้อน ${m.hot}`, m.ice != null && `เย็น ${m.ice}`].filter(Boolean).join(" · ")} ฿</span>
            </button>
          ))}
        </div>
      </main>

      <div className="bar">
        <button id="openCart" className="primary" disabled={!count} onClick={() => setCartOpen(true)}>
          {count ? `ดูตะกร้า (${count} แก้ว) · ${total} ฿` : "ตะกร้าว่าง"}
        </button>
      </div>

      <Modal open={!!selected} onClose={() => setSelected(null)}>
        <h2>{selected?.name}</h2>
        <Choices legend="แบบ" values={temps} value={temp} onChange={setTemp} />
        {selected?.roast && shop.roasts.length > 0 && <Choices legend="ระดับคั่ว" values={shop.roasts} value={roast} onChange={setRoast} />}
        <Choices legend="ความหวาน" values={shop.sweets} value={sweet} onChange={setSweet} />
        <label className="note">
          คอมเมนต์
          <input type="text" value={note} maxLength={30} placeholder="เช่น แยกน้ำแข็ง" onChange={(e) => setNote(e.target.value)} />
          <small>{note.length}/30</small>
        </label>
        <button id="addBtn" className="primary" onClick={add}>ใส่ตะกร้า · {price} ฿</button>
        <button className="link" onClick={() => setSelected(null)}>ยกเลิก</button>
      </Modal>

      <Modal open={cartOpen} onClose={() => setCartOpen(false)}>
        <h2>ตะกร้าของคุณ</h2>
        {cart.map((l) => (
          <div key={l.key} className="row">
            <div>{l.name}<small>{l.detail} · {l.price} ฿</small></div>
            <button className="qty" aria-label="ลด" onClick={() => changeQty(l.key, -1)}>−</button>
            <b>{l.qty}</b>
            <button className="qty" aria-label="เพิ่ม" onClick={() => changeQty(l.key, 1)}>+</button>
          </div>
        ))}
        <form onSubmit={order}>
          <input type="text" id="name" placeholder="ชื่อของคุณ" aria-label="ชื่อของคุณ" required pattern=".*\S.*" maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
          <button id="confirm" className="primary" disabled={sending}>{sending ? "กำลังส่ง…" : `ยืนยันออเดอร์ · ${total} ฿`}</button>
          {error && <p role="alert">{error}</p>}
        </form>
        <button className="link" onClick={() => setCartOpen(false)}>เลือกเมนูต่อ</button>
      </Modal>
    </>
  );
}
