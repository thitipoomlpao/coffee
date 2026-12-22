// แจ้งเตือนเจ้าของร้านเมื่อมีออเดอร์ใหม่ และแจ้งลูกค้าเมื่อเสร็จ
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3";

const cors = {
  "Access-Control-Allow-Origin": "https://thitipoomlpao.github.io",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
};
const reply = (status: number, text: string) => new Response(JSON.stringify(text), { status, headers: cors });

const db = createClient(
  Deno.env.get("SUPABASE_URL")!,
  JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!).default,
);

webpush.setVapidDetails(
  "https://thitipoomlpao.github.io/coffee/",
  Deno.env.get("VAPID_PUBLIC_KEY")!,
  Deno.env.get("VAPID_PRIVATE_KEY")!,
);

// ส่ง 5 ครั้งให้เครื่องดังซ้ำ (จำนวนครั้งที่ดังจริงขึ้นกับเครื่อง)
async function ring(subscriptions: any[], message: object) {
  const payload = JSON.stringify(message);
  for (let i = 0; i < 5; i++) {
    const results = await Promise.allSettled(
      subscriptions.map((s) => webpush.sendNotification(s, payload, { TTL: 600, urgency: "high" })),
    );
    results.forEach((r) => r.status === "rejected" && console.error("push failed", r.reason?.statusCode, r.reason?.body));
    if (i < 4) await new Promise((done) => setTimeout(done, 1500));
  }
}

// ลูกค้าเรียกหลังสั่ง ไม่ต้องล็อกอิน แต่แจ้งได้ครั้งเดียวต่อออเดอร์
async function newOrder(order_id: string) {
  const { data: order } = await db.from("orders").update({ owner_notified: true })
    .eq("id", order_id).eq("status", "new").eq("owner_notified", false).select("no").maybeSingle();
  if (!order) return reply(200, "nothing to send");
  const { data: devices } = await db.from("owner_push").select("subscription");
  await ring((devices ?? []).map((d) => d.subscription), {
    title: "มีออเดอร์ใหม่", body: `ออเดอร์ #${order.no}`, tag: `new-${order.no}`, url: "owner",
  });
  return reply(200, "sent");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return reply(200, "ok");
  const { order_id, event } = await req.json();
  if (event === "new") return newOrder(order_id);

  // ตรวจเองว่าคนเรียกคือเจ้าของร้าน
  const token = req.headers.get("Authorization")?.replace("Bearer ", "") ?? "";
  const { data: { user } } = await db.auth.getUser(token);
  if (!user) return reply(401, "login required");
  const { data: owner } = await db.from("owners").select("user_id").eq("user_id", user.id).maybeSingle();
  if (!owner) return reply(403, "not owner");

  const { data: order } = await db.from("orders").select("no, status").eq("id", order_id).maybeSingle();
  if (order?.status !== "done") return reply(409, "order not ready");
  const { data: row } = await db.from("push_subscriptions").select("subscription").eq("order_id", order_id).maybeSingle();
  if (!row) return reply(200, "no subscription");
  await ring([row.subscription], {
    title: "VAN COFFEE LPAO", body: `ออเดอร์ #${order.no} เสร็จแล้ว มารับได้เลย`, tag: "order-ready", url: "./",
  });
  return reply(200, "sent");
});
