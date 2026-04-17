import jsPDF from "jspdf";
import "jspdf-autotable";
import type { TaxAnalysis } from "@/types/analysis";
import type { TaxFormData } from "@/data/sampleScenarios";

// Extend jsPDF type for autotable
declare module "jspdf" {
  interface jsPDF {
    autoTable: (options: any) => jsPDF;
    lastAutoTable: { finalY: number };
  }
}

const MARGIN = 20;
const PAGE_W = 210; // A4
const CONTENT_W = PAGE_W - MARGIN * 2;
const NAVY = [28, 37, 54] as const; // hsl(220,40%,13%) approx
const LIGHT_BG = [248, 247, 243] as const;
const RED = [185, 28, 28] as const;
const GREEN = [21, 128, 61] as const;
const AMBER = [180, 83, 9] as const;
const BLUE = [37, 99, 235] as const;
const GRAY = [107, 114, 128] as const;
const DISCLAIMER =
  "This tool is an independent research and analysis aid. It does not constitute legal or tax advice. No attorney-client or advisor-client relationship is formed. Always consult qualified tax counsel.";

function riskRGB(level: string): readonly [number, number, number] {
  if (level === "CRITICAL") return [220, 38, 38];
  if (level === "HIGH") return [234, 88, 12];
  if (level === "MEDIUM") return [217, 119, 6];
  return [22, 163, 74];
}

function priorityRGB(p: string): readonly [number, number, number] {
  if (p === "Immediate") return RED;
  if (p === "Short-term") return AMBER;
  return BLUE;
}

function strengthRGB(s: string): readonly [number, number, number] {
  if (s === "Strong") return GREEN;
  if (s === "Moderate") return AMBER;
  return RED;
}

function outcomeRGB(o: string): readonly [number, number, number] {
  if (o === "Taxpayer Win") return GREEN;
  if (o === "Authority Win") return RED;
  if (o === "Settled") return AMBER;
  return BLUE;
}

function addFooter(doc: jsPDF) {
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    const h = doc.internal.pageSize.getHeight();
    // Disclaimer
    doc.setFontSize(6.5);
    doc.setTextColor(...GRAY);
    const lines = doc.splitTextToSize(DISCLAIMER, CONTENT_W);
    doc.text(lines, PAGE_W / 2, h - 10, { align: "center" });
    // Page number
    doc.setFontSize(7);
    doc.text(`${i} / ${pageCount}`, PAGE_W - MARGIN, h - 6, { align: "right" });
  }
}

function checkSpace(doc: jsPDF, needed: number, y: number): number {
  const pageH = doc.internal.pageSize.getHeight();
  if (y + needed > pageH - 20) {
    doc.addPage();
    return MARGIN + 5;
  }
  return y;
}

export function generatePDF(analysis: TaxAnalysis, formData: TaxFormData) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageH = doc.internal.pageSize.getHeight();
  let y = 0;

  // ── Header band ──
  doc.setFillColor(...NAVY);
  doc.rect(0, 0, PAGE_W, 22, "F");
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.text("POSITIONIQ — ADVERSARIAL RISK ANALYSIS", PAGE_W / 2, 13, { align: "center" });

  // ── Metadata line ──
  y = 30;
  doc.setFontSize(8);
  doc.setTextColor(...GRAY);
  doc.setFont("helvetica", "normal");
  doc.text(
    `${formData.jurisdiction}  |  ${formData.clientType}  |  Tax Year ${formData.taxYear || "—"}  |  Generated ${new Date().toLocaleDateString("en-GB")}`,
    MARGIN, y
  );

  // ── Restatement ──
  y += 8;
  doc.setFillColor(245, 245, 242);
  doc.rect(MARGIN, y - 3, CONTENT_W, 1, "F");
  y += 3;
  doc.setFontSize(9);
  doc.setTextColor(60, 60, 60);
  doc.setFont("helvetica", "italic");
  const restatementLines = doc.splitTextToSize(analysis.restatement, CONTENT_W - 6);
  doc.text(restatementLines, MARGIN + 3, y + 4);
  y += restatementLines.length * 4.5 + 8;

  // ── Risk Assessment ──
  y = checkSpace(doc, 30, y);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...NAVY);
  doc.text("Risk Assessment", MARGIN, y);
  y += 3;

  // Risk badge
  const rc = riskRGB(analysis.riskLevel);
  doc.setFillColor(...rc);
  doc.roundedRect(MARGIN, y, 28, 10, 1, 1, "F");
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.text(analysis.riskLevel, MARGIN + 14, y + 7, { align: "center" });

  // Score
  doc.setFontSize(18);
  doc.setTextColor(...NAVY);
  doc.text(`${analysis.riskScore}`, MARGIN + 34, y + 8);
  doc.setFontSize(10);
  doc.setTextColor(...GRAY);
  doc.text("/ 100", MARGIN + 34 + doc.getTextWidth(`${analysis.riskScore}`) + 2, y + 8);

  // Score bar
  const barX = MARGIN + 70;
  const barW = CONTENT_W - 70;
  doc.setFillColor(230, 230, 230);
  doc.roundedRect(barX, y + 2, barW, 5, 1, 1, "F");
  doc.setFillColor(...rc);
  doc.roundedRect(barX, y + 2, barW * (analysis.riskScore / 100), 5, 1, 1, "F");

  y += 14;
  doc.setFontSize(8);
  doc.setTextColor(60, 60, 60);
  doc.setFont("helvetica", "normal");
  const riskLines = doc.splitTextToSize(analysis.riskExplanation, CONTENT_W);
  doc.text(riskLines, MARGIN, y);
  y += riskLines.length * 3.8 + 6;

  // ── Outcome Probabilities ──
  y = checkSpace(doc, 22, y);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(...NAVY);
  doc.text("Projected Outcomes", MARGIN, y);
  y += 5;

  const totalW = CONTENT_W;
  const outcomes: { label: string; sub: string; pct: number; color: [number, number, number] }[] = [
    { label: "Favourable", sub: "Taxpayer succeeds", pct: analysis.outcomeProbabilities.favourable, color: [...GREEN] },
    { label: "Unfavourable", sub: "Authority succeeds", pct: analysis.outcomeProbabilities.unfavourable, color: [...RED] },
    { label: "Settled", sub: "Negotiated settlement", pct: analysis.outcomeProbabilities.settled, color: [...AMBER] },
  ];

  // Stacked bar
  let barOffset = MARGIN;
  for (const o of outcomes) {
    const w = totalW * (o.pct / 100);
    doc.setFillColor(...o.color);
    doc.rect(barOffset, y, w, 5, "F");
    barOffset += w;
  }
  y += 8;

  // Labels
  const colW = totalW / 3;
  outcomes.forEach((o, i) => {
    const cx = MARGIN + colW * i + colW / 2;
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...o.color);
    doc.text(`${o.pct}%`, cx, y + 2, { align: "center" });
    doc.setFontSize(7);
    doc.setTextColor(80, 80, 80);
    doc.setFont("helvetica", "normal");
    doc.text(o.label, cx, y + 6, { align: "center" });
    doc.setFontSize(6);
    doc.setTextColor(...GRAY);
    doc.text(o.sub, cx, y + 9.5, { align: "center" });
  });
  y += 15;

  // ── Section helper ──
  const sectionHeader = (title: string) => {
    y = checkSpace(doc, 20, y);
    doc.setDrawColor(210, 210, 210);
    doc.line(MARGIN, y, PAGE_W - MARGIN, y);
    y += 5;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(...NAVY);
    doc.text(title, MARGIN, y);
    y += 6;
  };

  // ── Arguments Supporting ──
  sectionHeader("Arguments Supporting the Position");
  analysis.supportingArguments.forEach((a) => {
    y = checkSpace(doc, 18, y);
    // Strength badge
    const sc = strengthRGB(a.strength);
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...sc);
    doc.text(`[${a.strength}]`, MARGIN, y);
    // Argument
    doc.setFontSize(8);
    doc.setTextColor(40, 40, 40);
    doc.setFont("helvetica", "normal");
    const argLines = doc.splitTextToSize(a.argument, CONTENT_W - 5);
    doc.text(argLines, MARGIN + 5, y + 4);
    y += argLines.length * 3.5 + 2;
    // Authority
    doc.setFontSize(7);
    doc.setTextColor(...GRAY);
    doc.text(`Authority: ${a.legalAuthority}`, MARGIN + 5, y + 1);
    y += 3.5;
    if (a.caveat) {
      doc.setFont("helvetica", "italic");
      const cavLines = doc.splitTextToSize(`Caveat: ${a.caveat}`, CONTENT_W - 5);
      doc.text(cavLines, MARGIN + 5, y + 1);
      y += cavLines.length * 3 + 1;
    }
    y += 3;
  });

  // ── Counter Arguments ──
  sectionHeader("Revenue Authority Counterarguments");
  analysis.counterArguments.forEach((a) => {
    y = checkSpace(doc, 18, y);
    const sc = strengthRGB(a.strength);
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...sc);
    doc.text(`[${a.strength}]`, MARGIN, y);
    doc.setFontSize(8);
    doc.setTextColor(40, 40, 40);
    doc.setFont("helvetica", "normal");
    const argLines = doc.splitTextToSize(a.argument, CONTENT_W - 5);
    doc.text(argLines, MARGIN + 5, y + 4);
    y += argLines.length * 3.5 + 2;
    doc.setFontSize(7);
    doc.setTextColor(...GRAY);
    doc.text(`Authority: ${a.legalAuthority}`, MARGIN + 5, y + 1);
    y += 3.5;
    if (a.caveat) {
      doc.setFont("helvetica", "italic");
      const cavLines = doc.splitTextToSize(`Caveat: ${a.caveat}`, CONTENT_W - 5);
      doc.text(cavLines, MARGIN + 5, y + 1);
      y += cavLines.length * 3 + 1;
    }
    y += 3;
  });

  // ── Critical Weaknesses ──
  sectionHeader("Critical Weaknesses");
  analysis.criticalWeaknesses.forEach((w) => {
    y = checkSpace(doc, 10, y);
    doc.setFillColor(254, 242, 242);
    const wLines = doc.splitTextToSize(w, CONTENT_W - 8);
    doc.rect(MARGIN, y - 2, CONTENT_W, wLines.length * 3.5 + 4, "F");
    doc.setFontSize(8);
    doc.setTextColor(...RED);
    doc.setFont("helvetica", "normal");
    doc.text("•", MARGIN + 2, y + 1.5);
    doc.setTextColor(80, 20, 20);
    doc.text(wLines, MARGIN + 6, y + 1.5);
    y += wLines.length * 3.5 + 5;
  });

  // ── Analogous Cases ──
  sectionHeader("Analogous Cases");
  analysis.analogousCases.forEach((c) => {
    y = checkSpace(doc, 16, y);
    const oc = outcomeRGB(c.outcome);
    doc.setFontSize(8);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(40, 40, 40);
    doc.text(c.caseName, MARGIN, y);
    doc.setFontSize(7);
    doc.setTextColor(...oc);
    doc.text(`[${c.outcome}]`, MARGIN + doc.getTextWidth(c.caseName) + 3, y);
    y += 4;
    doc.setFont("helvetica", "normal");
    doc.setTextColor(60, 60, 60);
    doc.setFontSize(7.5);
    const relLines = doc.splitTextToSize(c.relevance, CONTENT_W - 3);
    doc.text(relLines, MARGIN + 3, y);
    y += relLines.length * 3.2 + 1;
    if (c.applicability) {
      doc.setFont("helvetica", "italic");
      doc.setTextColor(...GRAY);
      const appLines = doc.splitTextToSize(`Applicability: ${c.applicability}`, CONTENT_W - 3);
      doc.text(appLines, MARGIN + 3, y);
      y += appLines.length * 3 + 1;
    }
    y += 4;
  });

  // ── Recommended Next Steps ──
  sectionHeader("Recommended Next Steps");
  const sortedSteps = [...analysis.recommendedNextSteps].sort((a, b) => {
    const order: Record<string, number> = { Immediate: 0, "Short-term": 1, "Long-term": 2 };
    return (order[a.priority] ?? 3) - (order[b.priority] ?? 3);
  });
  sortedSteps.forEach((s) => {
    y = checkSpace(doc, 14, y);
    const pc = priorityRGB(s.priority);
    // Priority strip
    doc.setFillColor(...pc);
    doc.rect(MARGIN, y - 1, 1.5, 10, "F");
    // Priority label
    doc.setFontSize(6.5);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...pc);
    doc.text(s.priority.toUpperCase(), MARGIN + 4, y + 1);
    // Step
    doc.setFontSize(8);
    doc.setTextColor(40, 40, 40);
    doc.setFont("helvetica", "bold");
    const stepLines = doc.splitTextToSize(s.step, CONTENT_W - 8);
    doc.text(stepLines, MARGIN + 4, y + 4.5);
    y += stepLines.length * 3.5 + 2;
    // Rationale
    doc.setFontSize(7);
    doc.setTextColor(...GRAY);
    doc.setFont("helvetica", "normal");
    const ratLines = doc.splitTextToSize(s.rationale, CONTENT_W - 8);
    doc.text(ratLines, MARGIN + 4, y + 1);
    y += ratLines.length * 3 + 1;
    doc.text(`Owner: ${s.owner}`, MARGIN + 4, y + 1);
    y += 6;
  });

  // ── Documentation Checklist ──
  sectionHeader("Documentation Checklist");
  analysis.documentationChecklist.forEach((d) => {
    y = checkSpace(doc, 6, y);
    doc.setFontSize(8);
    doc.setTextColor(60, 60, 60);
    doc.setFont("helvetica", "normal");
    doc.rect(MARGIN + 1, y - 2, 3, 3);
    const dLines = doc.splitTextToSize(d, CONTENT_W - 8);
    doc.text(dLines, MARGIN + 6, y);
    y += dLines.length * 3.5 + 2;
  });

  // ── Procedural Notes ──
  sectionHeader("Procedural Notes");
  doc.setFontSize(8);
  doc.setTextColor(60, 60, 60);
  doc.setFont("helvetica", "normal");
  const procLines = doc.splitTextToSize(analysis.proceduralNotes, CONTENT_W);
  procLines.forEach((line: string) => {
    y = checkSpace(doc, 5, y);
    doc.text(line, MARGIN, y);
    y += 3.5;
  });
  y += 3;

  // ── Disclosure Obligations ──
  sectionHeader("Disclosure Obligations");
  const hasDisc = analysis.disclosureObligations?.trim().length > 10 &&
    analysis.disclosureObligations.toLowerCase() !== "none" &&
    analysis.disclosureObligations.toLowerCase() !== "n/a";
  if (hasDisc) {
    doc.setFillColor(255, 251, 235);
    const discLines = doc.splitTextToSize(analysis.disclosureObligations, CONTENT_W - 6);
    doc.rect(MARGIN, y - 3, CONTENT_W, discLines.length * 3.5 + 6, "F");
    doc.setFontSize(7);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(...AMBER);
    doc.text("⚠  DISCLOSURE FLAGGED", MARGIN + 3, y);
    y += 4;
    doc.setFontSize(8);
    doc.setTextColor(100, 60, 10);
    doc.setFont("helvetica", "normal");
    doc.text(discLines, MARGIN + 3, y);
    y += discLines.length * 3.5 + 4;
  } else {
    doc.setFontSize(8);
    doc.setTextColor(60, 60, 60);
    doc.setFont("helvetica", "normal");
    const discLines = doc.splitTextToSize(analysis.disclosureObligations || "No specific disclosure obligations identified.", CONTENT_W);
    doc.text(discLines, MARGIN, y);
  }

  // ── Footer on all pages ──
  addFooter(doc);

  // ── Save ──
  const filename = `stress-test-${formData.jurisdiction.toLowerCase()}-${formData.taxYear || "undated"}.pdf`;
  doc.save(filename);
}