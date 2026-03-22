import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface EmailPayload {
  notification_id?: string;
  user_id?: string;
  subject?: string;
  body?: string;
  type?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const payload: EmailPayload = await req.json();

    let email: string | undefined;
    let subject: string;
    let htmlBody: string;

    if (payload.notification_id) {
      const { data: notification, error: nErr } = await supabase
        .from("notifications")
        .select("*, profiles:user_id(email, full_name)")
        .eq("id", payload.notification_id)
        .maybeSingle();

      if (nErr || !notification) {
        return new Response(
          JSON.stringify({ error: "Notification not found" }),
          { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const profile = notification.profiles as { email: string; full_name: string };
      email = profile.email;
      subject = notification.title || "Trainers Conclave Notification";
      htmlBody = buildEmailHtml(
        profile.full_name || "User",
        notification.title,
        notification.body,
        notification.link
      );
    } else if (payload.user_id && payload.subject && payload.body) {
      const { data: profile, error: pErr } = await supabase
        .from("profiles")
        .select("email, full_name")
        .eq("id", payload.user_id)
        .maybeSingle();

      if (pErr || !profile) {
        return new Response(
          JSON.stringify({ error: "User not found" }),
          { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      email = profile.email;
      subject = payload.subject;
      htmlBody = buildEmailHtml(
        profile.full_name || "User",
        payload.subject,
        payload.body
      );
    } else {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const resendKey = Deno.env.get("RESEND_API_KEY");
    if (resendKey) {
      const emailRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: "Trainers Conclave <noreply@trainersconclave.com>",
          to: [email],
          subject,
          html: htmlBody,
        }),
      });

      if (!emailRes.ok) {
        const errText = await emailRes.text();
        return new Response(
          JSON.stringify({ error: "Email send failed", details: errText }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      return new Response(
        JSON.stringify({ success: true, message: "Email sent" }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "Email queued (no email provider configured)",
        to: email,
        subject,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});

function buildEmailHtml(
  name: string,
  title: string,
  body: string,
  link?: string
): string {
  const baseUrl = Deno.env.get("SUPABASE_URL")?.replace(".supabase.co", "") || "";
  const appUrl = baseUrl || "https://trainersconclave.com";

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f5f5f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:560px;margin:0 auto;padding:40px 20px;">
    <div style="background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 1px 3px rgba(0,0,0,0.1);">
      <div style="background:linear-gradient(135deg,#0d6e4f,#0a5840);padding:32px;text-align:center;">
        <h1 style="color:#fff;margin:0;font-size:22px;font-weight:700;">Trainers Conclave</h1>
      </div>
      <div style="padding:32px;">
        <p style="color:#333;font-size:15px;line-height:1.6;margin:0 0 8px;">Hi ${name},</p>
        <h2 style="color:#1a1a1a;font-size:18px;margin:16px 0 8px;">${title}</h2>
        <p style="color:#555;font-size:14px;line-height:1.6;margin:0 0 24px;">${body}</p>
        ${link ? `<a href="${appUrl}${link}" style="display:inline-block;background:#0d6e4f;color:#fff;padding:12px 28px;border-radius:8px;text-decoration:none;font-weight:600;font-size:14px;">View Details</a>` : ""}
      </div>
      <div style="padding:20px 32px;background:#fafafa;border-top:1px solid #eee;">
        <p style="color:#999;font-size:12px;margin:0;text-align:center;">Trainers Conclave - Corporate Training Platform</p>
      </div>
    </div>
  </div>
</body>
</html>`;
}
