// Lovable AI: take a completed tax-position analysis and return concrete,
// actionable improvements for each critical weakness, plus an estimated
// revised risk score if all fixes are implemented.

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

const STRENGTHEN_TOOL = {
  type: "function",
  function: {
    name: "return_strengthening_plan",
    description:
      "Return concrete improvements for each critical weakness in the tax-position analysis.",
    parameters: {
      type: "object",
      properties: {
        improvements: {
          type: "array",
          description:
            "One entry per critical weakness in the source analysis, in the same order.",
          items: {
            type: "object",
            properties: {
              weakness: {
                type: "string",
                description:
                  "The weakness, copied verbatim from the source analysis.",
              },
              recommendedFix: {
                type: "string",
                description:
                  "Specific, actionable instruction — exact factual change or named documentation. Written as a direct instruction, not a suggestion. No generic advice.",
              },
              currentStrength: {
                type: "string",
                enum: ["WEAK", "MODERATE", "STRONG"],
                description:
                  "The current argument strength implied by this weakness.",
              },
              improvedStrength: {
                type: "string",
                enum: ["WEAK", "MODERATE", "STRONG"],
                description:
                  "The argument strength after the fix is applied. Must be exactly one level above currentStrength.",
              },
              scoreReductionMin: {
                type: "integer",
                description:
                  "Lower bound of estimated risk-score reduction in points if the fix is implemented (positive integer).",
              },
              scoreReductionMax: {
                type: "integer",
                description:
                  "Upper bound of estimated risk-score reduction in points if the fix is implemented (positive integer, >= scoreReductionMin).",
              },
            },
            required: [
              "weakness",
              "recommendedFix",
              "currentStrength",
              "improvedStrength",
              "scoreReductionMin",
              "scoreReductionMax",
            ],
            additionalProperties: false,
          },
        },
        revisedRiskScore: {
          type: "integer",
          description:
            "Estimated revised overall risk score (0-100) if all weaknesses above are addressed. Must be lower than the original riskScore.",
        },
        summary: {
          type: "string",
          description:
            "One short sentence summarising the overall improvement possible.",
        },
      },
      required: ["improvements", "revisedRiskScore", "summary"],
      additionalProperties: false,
    },
  },
};

const SYSTEM_PROMPT = `You are a senior tax counsel reviewing an adversarial tax-position analysis prepared for a peer practitioner.

For each critical weakness identified in the analysis, you must produce:
(1) the exact factual change or specific additional documentation that would address the weakness,
(2) how addressing it changes the argument strength from its current level to the next level up,
(3) an estimated risk-score reduction in points if the weakness is addressed.

You must also estimate a revised overall risk score (0-100) assuming every weakness is addressed.

Be specific. Be actionable. Reference concrete documents, contemporaneous evidence, board-minute language, transfer-pricing studies, contractual amendments, time-stamped correspondence, etc. Never give generic advice like "gather more documentation".

Strength progression must be exactly one level: WEAK → MODERATE, or MODERATE → STRONG. Never skip a level.

Return the result by calling the return_strengthening_plan tool. Do not return prose.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(
        JSON.stringify({ error: "AI service not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return new Response(JSON.stringify({ error: "Invalid request body" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { analysis } = body as { analysis?: any };
    if (
      !analysis ||
      !Array.isArray(analysis.criticalWeaknesses) ||
      analysis.criticalWeaknesses.length === 0
    ) {
      return new Response(
        JSON.stringify({ error: "Analysis with criticalWeaknesses is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const userPrompt = `ANALYSIS UNDER REVIEW
=====================

Position restatement:
${analysis.restatement ?? "(none)"}

Current overall risk score: ${analysis.riskScore} / 100  (${analysis.riskLevel})

Critical weaknesses (${analysis.criticalWeaknesses.length}):
${analysis.criticalWeaknesses.map((w: string, i: number) => `${i + 1}. ${w}`).join("\n")}

Supporting arguments currently relied on:
${(analysis.supportingArguments ?? []).map((a: any) => `• [${a.strength}] ${a.argument} — Authority: ${a.legalAuthority}`).join("\n")}

Authority counter-arguments:
${(analysis.counterArguments ?? []).map((a: any) => `• [${a.strength}] ${a.argument} — Authority: ${a.legalAuthority}`).join("\n")}

Now produce the strengthening plan by calling return_strengthening_plan.`;

    const aiResp = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
        tools: [STRENGTHEN_TOOL],
        tool_choice: {
          type: "function",
          function: { name: "return_strengthening_plan" },
        },
      }),
    });

    if (!aiResp.ok) {
      if (aiResp.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit reached. Please try again shortly." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      if (aiResp.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please top up to continue." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
      const errText = await aiResp.text();
      console.error("AI gateway error:", aiResp.status, errText);
      return new Response(JSON.stringify({ error: "AI gateway error" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const data = await aiResp.json();
    const toolCall = data?.choices?.[0]?.message?.tool_calls?.[0];
    const argsRaw = toolCall?.function?.arguments;
    if (!argsRaw) {
      console.error("No tool call returned:", JSON.stringify(data).slice(0, 500));
      return new Response(
        JSON.stringify({ error: "AI did not return a structured plan" }),
        { status: 502, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    let parsed: any;
    try {
      parsed = typeof argsRaw === "string" ? JSON.parse(argsRaw) : argsRaw;
    } catch (e) {
      console.error("Failed to parse tool args:", e);
      return new Response(JSON.stringify({ error: "Malformed AI response" }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Clamp revised score sanity
    if (typeof parsed.revisedRiskScore === "number") {
      parsed.revisedRiskScore = Math.max(0, Math.min(100, Math.round(parsed.revisedRiskScore)));
      if (parsed.revisedRiskScore > analysis.riskScore) {
        parsed.revisedRiskScore = analysis.riskScore;
      }
    }

    return new Response(JSON.stringify(parsed), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("strengthen-position error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  }
});
