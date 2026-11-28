// Supabase Edge Function "send-push": schickt bei jeder neuen Mitteilung einen Push-Hinweis an die Geräte der Person.
// Auslöser: Database Webhook auf public.notifications (INSERT). Geheimnisse siehe README, Abschnitt Version 2.21.0.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
webpush.setVapidDetails(
  Deno.env.get("VAPID_SUBJECT") ?? "mailto:admin@example.org",
  Deno.env.get("VAPID_PUBLIC_KEY")!,
  Deno.env.get("VAPID_PRIVATE_KEY")!,
);

Deno.serve(async (req) => {
  if (req.headers.get("x-webhook-secret") !== Deno.env.get("WEBHOOK_SECRET")) {
    return new Response("forbidden", { status: 403 });
  }
  const body = await req.json();
  const n = body.record;
  if (!n?.user_id) return new Response("ignored");
  // Einstellungen der Person: abgewählte Gruppen von Hinweisen werden nicht gepusht
  const GROUP: Record<string, string> = {
    nachricht: "chat", zuordnung: "zuord", status: "zuord", beitritt: "zuord",
    faellig: "faellig", eskalation: "faellig", umfrage: "info", erinnerung: "info", mitteilung: "info",
  };
  const { data: pref } = await sb.from("push_prefs").select("off").eq("user_id", n.user_id).maybeSingle();
  if (pref?.off?.includes(GROUP[n.kind] ?? "info")) return new Response("muted");
  const { data: subs } = await sb.from("push_subscriptions").select("*").eq("user_id", n.user_id);
  const payload = JSON.stringify({
    title: n.title || "KooperationsTool",
    body: String(n.text ?? "").slice(0, 180),
    tag: "kt-" + n.id,
  });
  let sent = 0;
  for (const s of subs ?? []) {
    try {
      await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload);
      sent++;
    } catch (e) {
      // Abgelaufene Geräte (404/410) aufräumen
      if (e?.statusCode === 404 || e?.statusCode === 410) {
        await sb.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
      }
    }
  }
  return new Response(JSON.stringify({ sent }), { headers: { "content-type": "application/json" } });
});
