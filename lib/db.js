// ค่าสองตัวนี้เปิดเผยได้ สิทธิ์จริงคุมด้วย RLS ใน supabase/schema.sql
const URL = "https://enwnqhvilvkqgkppxcur.supabase.co";
const KEY = "sb_publishable_DwzbXI-Sd0at1P3xUPVibA_vxC9Bat8";

export async function api(path, { method = "GET", body, token, headers } = {}) {
  const res = await fetch(URL + path, {
    method,
    cache: "no-store",
    headers: {
      apikey: KEY,
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
      ...headers,
    },
    body: body && JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) throw Object.assign(new Error(text), { status: res.status });
  return text ? JSON.parse(text) : null;
}

let audio;
// มือถือให้เปิดเสียงได้เฉพาะหลังผู้ใช้กดปุ่ม จึงต้องเรียกใน onClick/onSubmit ก่อน
export function unlockSound() {
  audio ||= new (window.AudioContext || window.webkitAudioContext)();
  audio.resume();
}

export function beepAlert() {
  if (!audio) return;
  for (const delay of [0, 0.45, 0.9, 1.35, 1.8]) {
    const osc = audio.createOscillator();
    const at = audio.currentTime + delay;
    osc.frequency.value = 1046;
    osc.connect(audio.destination);
    osc.start(at);
    osc.stop(at + 0.25);
  }
  navigator.vibrate?.([250, 200, 250, 200, 250, 200, 250, 200, 250]);
}

export function badge(n) {
  if (n) navigator.setAppBadge?.(n).catch(() => {});
  else navigator.clearAppBadge?.().catch(() => {});
}

// กุญแจสาธารณะของ Web Push (คู่ลับอยู่ใน secrets ของ Supabase)
const VAPID_PUBLIC_KEY = "BKhkNQpJACFp7eRvZ2Qr7GFMWxxICYWV_mMbvmR4KKWH7I43ClLLPQRleUNHc7V6pU8YC61nzUjsCj6_i5gjg00";

// ต้องเรียกตอนลูกค้ากดปุ่ม ถ้าไม่ได้จะโยน error พร้อมเหตุผลให้ลูกค้าเห็น
export async function subscribePush() {
  if (!("serviceWorker" in navigator) || !window.PushManager || !window.Notification)
    throw new Error("เบราว์เซอร์นี้รับแจ้งเตือนไม่ได้ (iPhone ต้องเพิ่มลงหน้าจอหลักแล้วเปิดจากไอคอน)");
  const permission = await Notification.requestPermission();
  if (permission !== "granted") throw new Error(`ยังไม่ได้อนุญาตแจ้งเตือน (${permission})`);
  await navigator.serviceWorker.register("sw.js");
  const registration = await navigator.serviceWorker.ready;
  return registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: VAPID_PUBLIC_KEY });
}
