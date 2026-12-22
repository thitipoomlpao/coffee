// ส่งแจ้งเตือนหาลูกค้าเมื่อเจ้าของร้านกด "เสร็จแล้ว"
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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return reply(200, "ok");

  // ตรวจเองว่าคนเรียกคือเจ้าของร้าน
  const token = req.headers.get("Authorization")?.replace("Bearer ", "") ?? "";
  const { data: { user } } = await db.auth.getUser(token);
  if (!user) return reply(401, "login required");
  const { data: owner } = await db.from("owners").select("user_id").eq("user_id", user.id).maybeSingle();
  if (!owner) return reply(403, "not owner");

  const { order_id } = await req.json();
  const { data: order } = await db.from("orders").select("no, status").eq("id", order_id).maybeSingle();
  if (order?.status !== "done") return reply(409, "order not ready");
  const { data: row } = await db.from("push_subscriptions").select("subscription").eq("order_id", order_id).maybeSingle();
  if (!row) return reply(200, "no subscription");

  webpush.setVapidDetails(
    "https://thitipoomlpao.github.io/coffee/",
    Deno.env.get("VAPID_PUBLIC_KEY")!,
    Deno.env.get("VAPID_PRIVATE_KEY")!,
  );
  // ส่ง 5 ครั้งให้เครื่องดังซ้ำ (จำนวนครั้งที่ดังจริงขึ้นกับเครื่อง)
  const payload = JSON.stringify({ title: "VAN COFFEE LPAO", body: `ออเดอร์ #${order.no} เสร็จแล้ว มารับได้เลย` });
  for (let i = 0; i < 5; i++) {
    await webpush.sendNotification(row.subscription, payload, { TTL: 600, urgency: "high" });
    if (i < 4) await new Promise((done) => setTimeout(done, 1500));
  }
  return reply(200, "sent");
});
