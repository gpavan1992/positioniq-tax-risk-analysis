export interface TaxFormData {
  jurisdiction: string;
  clientType: string;
  taxYear: string;
  taxPosition: string;
  additionalContext: string;
}

export const sampleScenarios: { label: string; data: TaxFormData }[] = [
  {
    label: "UK R&D Relief Dispute",
    data: {
      jurisdiction: "UK",
      clientType: "Corporate",
      taxYear: "2023",
      taxPosition:
        "Client is a mid-size software company that claimed £1.2M in R&D tax relief under the SME scheme for development of a proprietary data analytics platform. HMRC has opened an enquiry challenging the qualifying expenditure, arguing that a significant portion of the work constitutes routine software development rather than advancing the overall field of science or technology. The client maintains that the project involved resolving specific technical uncertainties around real-time data processing at scale that were not readily deducible by a competent professional.",
      additionalContext:
        "HMRC compliance officer has requested project documentation, timesheets, and technical narratives. The client's original claim was prepared by a generalist accountant without specialist R&D advisory input.",
    },
  },
  {
    label: "US Transfer Pricing Audit",
    data: {
      jurisdiction: "US",
      clientType: "Corporate",
      taxYear: "2022",
      taxPosition:
        "Multinational client with a US parent and Irish subsidiary is under IRS audit regarding intercompany royalty payments for IP developed in the US but licensed to the Irish entity. The IRS is challenging the arm's-length pricing of the licence, arguing that the royalty rate (4%) significantly understates the value of the intangible assets transferred. The client's transfer pricing documentation relies on a comparable uncontrolled transaction (CUT) method using third-party licence agreements in adjacent industries. The IRS is proposing to apply the comparable profits method (CPM) instead, which would result in approximately $18M in additional taxable income.",
      additionalContext:
        "The client restructured its IP holding in 2019 and the cost-sharing arrangement was updated at that time. Transfer pricing study was conducted by an external firm but has not been updated since 2020.",
    },
  },
  {
    label: "EU Capital Gains Restructuring",
    data: {
      jurisdiction: "EU",
      clientType: "Individual",
      taxYear: "2024",
      taxPosition:
        "High-net-worth individual resident in France sold a 35% stake in a German GmbH for €12M, claiming the EU Parent-Subsidiary Directive exemption and French participation exemption on the capital gain. The French tax authority is questioning whether the holding period and minimum participation thresholds were genuinely met, and whether the structure—where the shares were held through a Luxembourg SPV established 14 months prior to the sale—constitutes an abuse of rights under French general anti-avoidance rules (abus de droit). The taxpayer argues the Luxembourg SPV was established for legitimate commercial reasons including asset protection and succession planning.",
      additionalContext:
        "The Luxembourg SPV has no employees and minimal substance beyond holding the GmbH shares. The individual has residences in both France and Monaco, with French tax residency confirmed for the relevant period.",
    },
  },
];