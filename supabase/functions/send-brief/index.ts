// Sends a formatted HTML brief of a tax-position analysis to the requesting Pro user.
// Authentication is required; only the user's own email is allowed as recipient.
// Resend is reached through the Lovable connector gateway (no direct API calls).
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
  "Content-Type": "application/json",
};

const GATEWAY_URL = "https://connector-gateway.lovable.dev/resend";

type Strength = "STRONG" | "MODERATE" | "WEAK";
interface Argument {
  argument: string;
  legalAuthority: string;
  strength: Strength;
}
interface Analysis {
  restatement: string;
  riskScore: number;
  riskLevel: string;
  supportingArguments: Argument[];
  counterArguments: Argument[];
  criticalWeaknesses: string[];
  recommendedActions?: string[];
}
interface FormSummary {
  jurisdiction?: string;
  clientType?: string;
  taxYear?: string;
  taxPosition?: string;
}
interface Body {
  analysis: Analysis;
  form: FormSummary;
  environment?: "sandbox" | "live";
}

const esc = (s: unknown) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const strengthColor = (s: Strength) =>
  s === "STRONG" ? "#3a7d44" : s === "MODERATE" ? "#5852d6" : "#b3261e";

const riskColor = (score: number) =>
  score >= 70 ? "#b3261e" : score >= 40 ? "#c08a1e" : "#3a7d44";

function renderArgs(args: Argument[]) {
  if (!args?.length) return `<p style="color:#666;font-size:13px;">None provided.</p>`;
  return args
    .map(
      (a) => `
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 12px;border:1px solid #e5e5e0;background:#fafaf7;">
        <tr><td style="padding:14px 16px;">
          <div style="font-family:'JetBrains Mono',monospace;font-size:10px;letter-spacing:1.5px;text-transform:uppercase;color:${strengthColor(
            a.strength,
          )};margin-bottom:6px;">${esc(a.strength)}</div>
          <div style="font-family:Georgia,serif;font-size:15px;color:#1a1a1a;line-height:1.55;margin-bottom:8px;">${esc(
            a.argument,
          )}</div>
          <div style="font-family:'JetBrains Mono',monospace;font-size:11px;color:#666;line-height:1.5;">
            <span style="text-transform:uppercase;letter-spacing:1px;color:#999;">Authority:</span> ${esc(
              a.legalAuthority,
            )}
          </div>
        </td></tr>
      </table>`,
    )
    .join("");
}

function buildHtml(analysis: Analysis, form: FormSummary, recipient: string) {
  const subjectLine = `${form.jurisdiction || ""} ${form.clientType || ""} — ${form.taxYear || "undated"}`.trim();
  return `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f4f1ea;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#1a1a1a;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f1ea;padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="640" cellpadding="0" cellspacing="0" style="max-width:640px;width:100%;background:#ffffff;border:1px solid #e5e5e0;">
<tr><td style="padding:28px 32px 20px;border-bottom:1px solid #e5e5e0;">
  <div style="font-family:Georgia,serif;font-size:22px;font-weight:600;color:#1a1a1a;letter-spacing:0.5px;">
    Position<span style="color:#5852d6;">IQ</span>
  </div>
  <div style="font-family:'JetBrains Mono',monospace;font-size:10px;letter-spacing:2.5px;text-transform:uppercase;color:#888;margin-top:4px;">
    Tax Risk Analysis Brief
  </div>
</td></tr>

<tr><td style="padding:28px 32px 8px;">
  <div style="font-family:'JetBrains Mono',monospace;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#888;margin-bottom:8px;">Matter</div>
  <div style="font-family:Georgia,serif;font-size:20px;color:#1a1a1a;line-height:1.4;margin-bottom:18px;">${esc(
    subjectLine,
  )}</div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fafaf7;border:1px solid #e5e5e0;margin-bottom:22px;">
    <tr>
      <td style="padding:18px 20px;width:50%;border-right:1px solid #e5e5e0;">
        <div style="font-family:'JetBrains Mono',monospace;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#888;margin-bottom:6px;">Risk Score</div>
        <div style="font-family:Georgia,serif;font-size:36px;font-weight:600;color:${riskColor(
          analysis.riskScore,
        )};line-height:1;">${analysis.riskScore}<span style="font-size:16px;color:#999;"> / 100</span></div>
      </td>
      <td style="padding:18px 20px;width:50%;">
        <div style="font-family:'JetBrains Mono',monospace;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#888;margin-bottom:6px;">Risk Level</div>
        <div style="font-family:Georgia,serif;font-size:20px;color:#1a1a1a;text-transform:capitalize;">${esc(
          analysis.riskLevel,
        )}</div>
      </td>
    </tr>
  </table>

  <div style="font-family:'JetBrains Mono',monospace;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#888;margin-bottom:8px;">Position Restatement</div>
  <div style="font-family:Georgia,serif;font-size:15px;line-height:1.6;color:#333;margin-bottom:24px;font-style:italic;border-left:2px solid #5852d6;padding-left:16px;">${esc(
    analysis.restatement,
  )}</div>
</td></tr>

<tr><td style="padding:0 32px 8px;">
  <div style="font-family:'JetBrains Mono',monospace;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#5852d6;margin-bottom:12px;">▲ Supporting Arguments</div>
  ${renderArgs(analysis.supportingArguments)}
</td></tr>

<tr><td style="padding:12px 32px 8px;">
  <div style="font-family:'JetBrains Mono',monospace;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#5852d6;margin-bottom:12px;">▼ Authority's Case</div>
  ${renderArgs(analysis.counterArguments)}
</td></tr>

${
  analysis.criticalWeaknesses?.length
    ? `<tr><td style="padding:12px 32px 8px;">
  <div style="font-family:'JetBrains Mono',monospace;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#b3261e;margin-bottom:10px;">Critical Weaknesses</div>
  <ul style="margin:0 0 8px;padding-left:20px;font-family:Georgia,serif;font-size:14px;line-height:1.7;color:#333;">
    ${analysis.criticalWeaknesses.map((w) => `<li style="margin-bottom:6px;">${esc(w)}</li>`).join("")}
  </ul>
</td></tr>`
    : ""
}

${
  analysis.recommendedActions?.length
    ? `<tr><td style="padding:12px 32px 8px;">
  <div style="font-family:'JetBrains Mono',monospace;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#3a7d44;margin-bottom:10px;">Recommended Actions</div>
  <ul style="margin:0 0 8px;padding-left:20px;font-family:Georgia,serif;font-size:14px;line-height:1.7;color:#333;">
    ${analysis.recommendedActions.map((a) => `<li style="margin-bottom:6px;">${esc(a)}</li>`).join("")}
  </ul>
</td></tr>`
    : ""
}

<tr><td style="padding:24px 32px 28px;border-top:1px solid #e5e5e0;background:#fafaf7;">
  <div style="font-family:'JetBrains Mono',monospace;font-size:10px;line-height:1.6;color:#888;">
    Sent to ${esc(recipient)} · This brief is an independent research and analysis aid.
    It does not constitute legal or tax advice. No attorney–client or advisor–client
    relationship is formed. Always consult qualified tax counsel.
  </div>
</td></tr>
</table>
</td></tr></table>
</body></html>`;
}

function buildText(analysis: Analysis, form: FormSummary) {
  const lines: string[] = [];
  lines.push(`POSITIONIQ — TAX RISK ANALYSIS BRIEF`);
  lines.push(
    `${form.jurisdiction || ""} ${form.clientType || ""} — ${form.taxYear || "undated"}`.trim(),
  );
  lines.push("");
  lines.push(`Risk Score: ${analysis.riskScore} / 100  (${analysis.riskLevel})`);
  lines.push("");
  lines.push(`POSITION`);
  lines.push(analysis.restatement);
  lines.push("");
  lines.push(`SUPPORTING ARGUMENTS`);
  analysis.supportingArguments.forEach((a) => {
    lines.push(`• [${a.strength}] ${a.argument}`);
    lines.push(`    Authority: ${a.legalAuthority}`);
  });
  lines.push("");
  lines.push(`AUTHORITY'S CASE`);
  analysis.counterArguments.forEach((a) => {
    lines.push(`• [${a.strength}] ${a.argument}`);
    lines.push(`    Authority: ${a.legalAuthority}`);
  });
  if (analysis.criticalWeaknesses?.length) {
    lines.push("");
    lines.push(`CRITICAL WEAKNESSES`);
    analysis.criticalWeaknesses.forEach((w) => lines.push(`• ${w}`));
  }
  if (analysis.recommendedActions?.length) {
    lines.push("");
    lines.push(`RECOMMENDED ACTIONS`);
    analysis.recommendedActions.forEach((a) => lines.push(`• ${a}`));
  }
  lines.push("");
  lines.push(
    `This brief is an independent research and analysis aid. It does not constitute legal or tax advice.`,
  );
  return lines.join("\n");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(JSON.stringify({ error: "LOVABLE_API_KEY is not configured" }), {
        status: 500,
        headers: corsHeaders,
      });
    }
    if (!RESEND_API_KEY) {
      return new Response(JSON.stringify({ error: "RESEND_API_KEY is not configured" }), {
        status: 500,
        headers: corsHeaders,
      });
    }

    // Authenticate caller
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: corsHeaders,
      });
    }
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsErr } = await supabase.auth.getClaims(token);
    if (claimsErr || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: corsHeaders,
      });
    }
    const userId = claimsData.claims.sub as string;
    const userEmail = claimsData.claims.email as string | undefined;
    if (!userEmail) {
      return new Response(JSON.stringify({ error: "No email on account" }), {
        status: 400,
        headers: corsHeaders,
      });
    }

    // Validate body
    let body: Body;
    try {
      body = (await req.json()) as Body;
    } catch {
      return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
        status: 400,
        headers: corsHeaders,
      });
    }
    if (
      !body?.analysis ||
      typeof body.analysis.riskScore !== "number" ||
      !Array.isArray(body.analysis.supportingArguments) ||
      !Array.isArray(body.analysis.counterArguments)
    ) {
      return new Response(JSON.stringify({ error: "Missing or invalid analysis payload" }), {
        status: 400,
        headers: corsHeaders,
      });
    }

    // Pro gate — server-side
    const env = body.environment === "live" ? "live" : "sandbox";
    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );
    const { data: hasPro, error: rpcErr } = await admin.rpc("has_active_subscription", {
      user_uuid: userId,
      check_env: env,
    });
    if (rpcErr) {
      console.error("has_active_subscription error:", rpcErr);
      return new Response(JSON.stringify({ error: "Subscription check failed" }), {
        status: 500,
        headers: corsHeaders,
      });
    }
    if (!hasPro) {
      return new Response(
        JSON.stringify({ error: "Email brief delivery requires a Pro subscription" }),
        { status: 403, headers: corsHeaders },
      );
    }

    const html = buildHtml(body.analysis, body.form ?? {}, userEmail);
    const text = buildText(body.analysis, body.form ?? {});
    const subject = `PositionIQ Brief — ${body.form?.jurisdiction || ""} ${body.form?.clientType || ""} (${body.form?.taxYear || "undated"})`.replace(/\s+/g, " ").trim();

    const resp = await fetch(`${GATEWAY_URL}/emails`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "X-Connection-Api-Key": RESEND_API_KEY,
      },
      body: JSON.stringify({
        from: "PositionIQ <onboarding@resend.dev>",
        to: [userEmail],
        subject,
        html,
        text,
      }),
    });

    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      console.error("Resend error", resp.status, data);
      return new Response(
        JSON.stringify({
          error:
            (data as any)?.message ||
            `Email provider error [${resp.status}]`,
        }),
        { status: 502, headers: corsHeaders },
      );
    }

    return new Response(
      JSON.stringify({ ok: true, id: (data as any)?.id, recipient: userEmail }),
      { status: 200, headers: corsHeaders },
    );
  } catch (e) {
    console.error("send-brief error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: corsHeaders },
    );
  }
});
