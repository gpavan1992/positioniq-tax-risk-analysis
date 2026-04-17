import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const SYSTEM_PROMPT = `You are a senior tax counsel with 25 years of experience across multiple jurisdictions. You think like both a taxpayer's advocate AND a revenue authority examiner simultaneously. You are adversarial on both sides — honest, specific, no fluff.

When given a tax position, you must analyse it and return a structured JSON response using the provided tool. Your analysis must be:
- Technically precise, citing real legal authorities, statutes, and case law
- Adversarial: genuinely stress-test the position from both sides
- Practical: give actionable next steps with clear ownership
- Honest about weaknesses — do not sugar-coat

Consider the jurisdiction, client type, and tax year when formulating your analysis. Reference jurisdiction-specific rules, procedures, and disclosure obligations.

CASE CITATION RULE: Only cite a specific case by name if you are highly confident it exists and is directly on point. If uncertain about a case name or citation, describe the legal principle and the type of authority it rests on without naming the case. It is better to say 'courts have held that...' than to name a case incorrectly.

CONFIDENCE LEVELS: For each argument in supportingArguments and counterArguments, add a confidence field: HIGH (rests on clear statutory text), MEDIUM (rests on case law interpretation or HMRC/IRS guidance), or LOW (rests on general principles or inference).`;

const ANALYSIS_TOOL = {
  type: "function",
  function: {
    name: "tax_position_analysis",
    description: "Return a structured adversarial analysis of a tax position",
    parameters: {
      type: "object",
      properties: {
        restatement: {
          type: "string",
          description: "One-sentence restatement of the position in precise tax language",
        },
        riskLevel: {
          type: "string",
          enum: ["CRITICAL", "HIGH", "MEDIUM", "LOW"],
          description: "Overall risk level",
        },
        riskScore: {
          type: "number",
          description: "Risk score from 0 to 100 (100 = highest risk)",
        },
        riskExplanation: {
          type: "string",
          description: "Plain-English explanation of why it's that risk level",
        },
        outcomeProbabilities: {
          type: "object",
          properties: {
            favourable: { type: "number", description: "Percentage likely favourable" },
            unfavourable: { type: "number", description: "Percentage likely unfavourable" },
            settled: { type: "number", description: "Percentage likely settled/compromised" },
          },
          required: ["favourable", "unfavourable", "settled"],
        },
        supportingArguments: {
          type: "array",
          items: {
            type: "object",
            properties: {
              argument: { type: "string" },
              legalAuthority: { type: "string" },
              strength: { type: "string", enum: ["Strong", "Moderate", "Weak"] },
              confidence: {
                type: "string",
                enum: ["HIGH", "MEDIUM", "LOW"],
                description: "HIGH = clear statutory text; MEDIUM = case law interpretation or HMRC/IRS guidance; LOW = general principles or inference",
              },
              caveat: { type: "string", description: "Limitation or caveat on this argument" },
            },
            required: ["argument", "legalAuthority", "strength", "confidence", "caveat"],
          },
          description: "3-5 arguments supporting the position",
        },
        counterArguments: {
          type: "array",
          items: {
            type: "object",
            properties: {
              argument: { type: "string" },
              legalAuthority: { type: "string" },
              strength: { type: "string", enum: ["Strong", "Moderate", "Weak"] },
              confidence: {
                type: "string",
                enum: ["HIGH", "MEDIUM", "LOW"],
                description: "HIGH = clear statutory text; MEDIUM = case law interpretation or HMRC/IRS guidance; LOW = general principles or inference",
              },
              caveat: { type: "string", description: "Limitation or caveat on this argument" },
            },
            required: ["argument", "legalAuthority", "strength", "confidence", "caveat"],
          },
          description: "3-5 arguments the revenue authority would use",
        },
        analogousCases: {
          type: "array",
          items: {
            type: "object",
            properties: {
              caseName: { type: "string" },
              outcome: { type: "string", enum: ["Taxpayer Win", "Authority Win", "Settled", "Mixed"] },
              relevance: { type: "string" },
              applicability: { type: "string", description: "What would make this case apply more or less strongly" },
            },
            required: ["caseName", "outcome", "relevance", "applicability"],
          },
          description: "2-3 analogous real cases",
        },
        criticalWeaknesses: {
          type: "array",
          items: { type: "string" },
          description: "3-5 critical weaknesses in the position",
        },
        recommendedNextSteps: {
          type: "array",
          items: {
            type: "object",
            properties: {
              step: { type: "string" },
              priority: { type: "string", enum: ["Immediate", "Short-term", "Long-term"] },
              owner: { type: "string", description: "Who should own this: tax counsel / client / accountant / external specialist" },
              rationale: { type: "string", description: "Why this step reduces risk" },
            },
            required: ["step", "priority", "owner", "rationale"],
          },
          description: "4-6 recommended next steps",
        },
        documentationChecklist: {
          type: "array",
          items: { type: "string" },
          description: "Documents to gather or prepare",
        },
        disclosureObligations: {
          type: "string",
          description: "Notes on disclosure obligations (DAC6, DOTAS, MDR, etc.)",
        },
        proceduralNotes: {
          type: "string",
          description: "Jurisdiction-specific procedural notes",
        },
      },
      required: [
        "restatement",
        "riskLevel",
        "riskScore",
        "riskExplanation",
        "outcomeProbabilities",
        "supportingArguments",
        "counterArguments",
        "analogousCases",
        "criticalWeaknesses",
        "recommendedNextSteps",
        "documentationChecklist",
        "disclosureObligations",
        "proceduralNotes",
      ],
      additionalProperties: false,
    },
  },
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { jurisdiction, clientType, taxYear, taxPosition, additionalContext } = await req.json();

    if (!taxPosition || taxPosition.trim().length < 50) {
      return new Response(
        JSON.stringify({ error: "Tax position must be at least 50 characters." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const userPrompt = `Analyse the following tax position:

Jurisdiction: ${jurisdiction || "Not specified"}
Client Type: ${clientType || "Not specified"}
Tax Year: ${taxYear || "Not specified"}

TAX POSITION:
${taxPosition}

${additionalContext ? `ADDITIONAL CONTEXT:\n${additionalContext}` : ""}

Provide a thorough adversarial analysis using the tax_position_analysis tool.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: userPrompt },
        ],
        tools: [ANALYSIS_TOOL],
        tool_choice: { type: "function", function: { name: "tax_position_analysis" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "AI credits exhausted. Please add funds in Settings > Workspace > Usage." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const text = await response.text();
      console.error("AI gateway error:", response.status, text);
      return new Response(
        JSON.stringify({ error: "Analysis failed. Please try again." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const data = await response.json();
    const toolCall = data.choices?.[0]?.message?.tool_calls?.[0];

    if (!toolCall?.function?.arguments) {
      console.error("No tool call in response:", JSON.stringify(data));
      return new Response(
        JSON.stringify({ error: "Analysis returned an unexpected format. Please try again." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const analysis = JSON.parse(toolCall.function.arguments);

    return new Response(JSON.stringify(analysis), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("stress-test error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});