export async function onRequestPost({ request, env }) {
  try {
    const order = await request.json();
    if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) {
      return new Response(JSON.stringify({ error: "Telegram is not configured" }), { status: 503, headers: { "Content-Type": "application/json" } });
    }
    const lines = (order.items || []).map(i => `• ${i.name} / ${i.color} × ${i.qty} — ${i.price * i.qty} ₴`).join("\n");
    const message = `🌿 НОВЕ ЗАМОВЛЕННЯ PLANT 3D\n\nІм’я: ${order.name}\nТелефон: ${order.phone}\nДоставка: ${order.delivery}\n\n${lines}\n\nРазом: ${order.total} ₴\nКоментар: ${order.comment || "—"}`;
    const response = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text: message })
    });
    if (!response.ok) throw new Error("Telegram API error");
    return new Response(JSON.stringify({ ok: true }), { headers: { "Content-Type": "application/json" } });
  } catch (e) {
    return new Response(JSON.stringify({ error: "Could not send order" }), { status: 500, headers: { "Content-Type": "application/json" } });
  }
}
