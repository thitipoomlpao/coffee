"use client";

import { useEffect, useRef, useState } from "react";
import { MENU, ICED_EXTRA } from "./menu";

const TEMPS = ["ร้อน", "เย็น"];
const SWEETS = ["ไม่หวาน", "หวานน้อย", "หวานปกติ"];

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
  const [selected, setSelected] = useState(null);
  const [temp, setTemp] = useState("เย็น");
  const [sweet, setSweet] = useState("หวานปกติ");
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [name, setName] = useState("");
  const [done, setDone] = useState(null);

  const count = cart.reduce((s, l) => s + l.qty, 0);
  const total = cart.reduce((s, l) => s + l.price * l.qty, 0);
  const price = selected ? selected.price + (temp === "เย็น" ? ICED_EXTRA : 0) : 0;

  function choose(item) {
    setSelected(item);
    setTemp("เย็น");
    setSweet("หวานปกติ");
  }

  function add() {
    const detail = `${temp} · ${sweet}`;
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

  function order(e) {
    e.preventDefault();
    setDone(`คุณ${name.trim()} ยอดรวม ${total} บาท`);
    setCart([]);
    setName("");
    setCartOpen(false);
  }

  return (
    <>
      <header>
        <h1>☕ สั่งกาแฟ</h1>
        <p>แตะเมนูที่ต้องการ แล้วกดดูตะกร้า</p>
      </header>

      <main>
        <div className="menu">
          {MENU.map((m) => (
            <button key={m.name} className="item" onClick={() => choose(m)}>
              <span className="icon">{m.icon}</span>
              <span>{m.name}</span>
              <span className="price">{m.price} ฿</span>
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
        <Choices legend="แบบ" values={TEMPS} value={temp} onChange={setTemp} />
        <Choices legend="ความหวาน" values={SWEETS} value={sweet} onChange={setSweet} />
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
          <button id="confirm" className="primary">ยืนยันออเดอร์ · {total} ฿</button>
        </form>
        <button className="link" onClick={() => setCartOpen(false)}>เลือกเมนูต่อ</button>
      </Modal>

      <Modal open={!!done} onClose={() => setDone(null)}>
        <h2>✅ รับออเดอร์แล้ว</h2>
        <p id="doneText">{done}</p>
        <p><small>หน้านี้เป็นตัวอย่าง ออเดอร์ยังไม่ได้ส่งไปที่ร้าน</small></p>
        <button className="primary" onClick={() => setDone(null)}>ตกลง</button>
      </Modal>
    </>
  );
}
