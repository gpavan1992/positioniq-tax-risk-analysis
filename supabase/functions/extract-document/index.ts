import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

async function extractTextFromPDF(data: Uint8Array): Promise<string> {
  // Simple PDF text extraction - parse text objects from the raw PDF
  const text = new TextDecoder("latin1").decode(data);
  const textChunks: string[] = [];

  // Extract text between BT (begin text) and ET (end text) operators
  const btEtRegex = /BT\s([\s\S]*?)ET/g;
  let match;
  while ((match = btEtRegex.exec(text)) !== null) {
    const block = match[1];
    // Extract text from Tj, TJ, ' and " operators
    const tjRegex = /\(([^)]*)\)\s*Tj/g;
    let tjMatch;
    while ((tjMatch = tjRegex.exec(block)) !== null) {
      textChunks.push(tjMatch[1]);
    }
    // TJ array operator
    const tjArrayRegex = /\[([^\]]*)\]\s*TJ/g;
    let tjArrMatch;
    while ((tjArrMatch = tjArrayRegex.exec(block)) !== null) {
      const inner = tjArrMatch[1];
      const strRegex = /\(([^)]*)\)/g;
      let strMatch;
      while ((strMatch = strRegex.exec(inner)) !== null) {
        textChunks.push(strMatch[1]);
      }
    }
  }

  let extracted = textChunks.join(" ").replace(/\\n/g, "\n").replace(/\\r/g, "").trim();

  // If raw extraction failed, try using the AI gateway to extract text
  if (extracted.length < 20) {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (LOVABLE_API_KEY) {
      // Convert PDF bytes to base64
      const base64 = btoa(String.fromCharCode(...data));
      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            {
              role: "user",
              content: [
                { type: "text", text: "Extract all text content from this PDF document. Return only the extracted text, nothing else." },
                { type: "image_url", image_url: { url: `data:application/pdf;base64,${base64}` } },
              ],
            },
          ],
        }),
      });

      if (response.ok) {
        const result = await response.json();
        const aiText = result.choices?.[0]?.message?.content;
        if (aiText && aiText.length > 10) {
          return aiText;
        }
      }
    }
  }

  if (extracted.length < 10) {
    throw new Error("Could not extract meaningful text from this PDF. Try copying the text and pasting it in the text input instead.");
  }

  return extracted;
}

async function extractTextFromDOCX(data: Uint8Array): Promise<string> {
  // DOCX is a ZIP file. Find word/document.xml and extract text from <w:t> tags.
  // Minimal ZIP parser for the central directory
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);

  // Find End of Central Directory record
  let eocdOffset = -1;
  for (let i = data.length - 22; i >= 0; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) throw new Error("Invalid DOCX file");

  const cdOffset = view.getUint32(eocdOffset + 16, true);
  const cdEntries = view.getUint16(eocdOffset + 10, true);

  let offset = cdOffset;
  let documentXml = "";

  for (let i = 0; i < cdEntries; i++) {
    if (view.getUint32(offset, true) !== 0x02014b50) break;
    const compMethod = view.getUint16(offset + 10, true);
    const compSize = view.getUint32(offset + 20, true);
    const uncompSize = view.getUint32(offset + 24, true);
    const nameLen = view.getUint16(offset + 28, true);
    const extraLen = view.getUint16(offset + 30, true);
    const commentLen = view.getUint16(offset + 32, true);
    const localHeaderOffset = view.getUint32(offset + 42, true);
    const name = new TextDecoder().decode(data.subarray(offset + 46, offset + 46 + nameLen));

    if (name === "word/document.xml") {
      // Read from local file header
      const localNameLen = view.getUint16(localHeaderOffset + 26, true);
      const localExtraLen = view.getUint16(localHeaderOffset + 28, true);
      const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
      const fileData = data.subarray(dataStart, dataStart + compSize);

      if (compMethod === 0) {
        // Stored (no compression)
        documentXml = new TextDecoder().decode(fileData);
      } else if (compMethod === 8) {
        // Deflate - use DecompressionStream
        const ds = new DecompressionStream("raw");
        const writer = ds.writable.getWriter();
        writer.write(fileData);
        writer.close();
        const reader = ds.readable.getReader();
        const chunks: Uint8Array[] = [];
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          chunks.push(value);
        }
        const totalLen = chunks.reduce((s, c) => s + c.length, 0);
        const result = new Uint8Array(totalLen);
        let pos = 0;
        for (const chunk of chunks) {
          result.set(chunk, pos);
          pos += chunk.length;
        }
        documentXml = new TextDecoder().decode(result);
      }
      break;
    }

    offset += 46 + nameLen + extraLen + commentLen;
  }

  if (!documentXml) throw new Error("Could not find document.xml in DOCX");

  // Extract text from <w:t> tags
  const textParts: string[] = [];
  const wtRegex = /<w:t[^>]*>([^<]*)<\/w:t>/g;
  let m;
  while ((m = wtRegex.exec(documentXml)) !== null) {
    textParts.push(m[1]);
  }

  // Add paragraph breaks
  const withBreaks = documentXml.replace(/<\/w:p>/g, "\n");
  const cleanText = withBreaks.replace(/<[^>]+>/g, "").trim();

  if (cleanText.length < 10) {
    throw new Error("Could not extract meaningful text from this DOCX file.");
  }

  return cleanText;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const contentType = req.headers.get("content-type") || "";
    if (!contentType.includes("multipart/form-data")) {
      return new Response(
        JSON.stringify({ error: "Expected multipart/form-data" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return new Response(
        JSON.stringify({ error: "No file provided" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 10MB limit
    if (file.size > 10 * 1024 * 1024) {
      return new Response(
        JSON.stringify({ error: "File exceeds 10MB limit" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const fileName = file.name.toLowerCase();
    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    let text: string;

    if (fileName.endsWith(".txt")) {
      text = new TextDecoder().decode(bytes);
    } else if (fileName.endsWith(".pdf")) {
      text = await extractTextFromPDF(bytes);
    } else if (fileName.endsWith(".docx")) {
      text = extractTextFromDOCX(bytes);
    } else {
      return new Response(
        JSON.stringify({ error: "Unsupported file type. Please upload PDF, DOCX, or TXT." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(JSON.stringify({ text }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("extract-document error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Failed to extract document text" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
