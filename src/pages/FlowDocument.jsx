import React, { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import PageHeader from "@/components/shared/PageHeader";
import { Download, FileText, BookOpen } from "lucide-react";
import { base44 } from "@/api/base44Client";

// ── helpers ──────────────────────────────────────────────────────────────────
const Arrow = ({ label }) => (
  <div className="flex flex-col items-center my-1">
    <div className="w-0.5 h-4 bg-border" />
    <div className="text-[10px] text-muted-foreground italic mb-0.5">{label}</div>
    <svg width="12" height="8" viewBox="0 0 12 8" className="text-muted-foreground fill-current">
      <path d="M6 8L0 0h12L6 8z" />
    </svg>
  </div>
);

const FlowBox = ({ label, sub, color = "bg-primary/10 border-primary/30 text-primary", className = "" }) => (
  <div className={`rounded-lg border px-3 py-2 text-center text-xs font-semibold ${color} ${className}`}>
    {label}
    {sub && <div className="text-[10px] font-normal opacity-70 mt-0.5">{sub}</div>}
  </div>
);

const Diamond = ({ label }) => (
  <div className="flex flex-col items-center my-1">
    <div className="rotate-45 border-2 border-amber-400 bg-amber-50 w-10 h-10 flex items-center justify-center">
      <span className="text-[8px] -rotate-45 text-amber-700 font-bold text-center leading-tight">{label}</span>
    </div>
  </div>
);

const HLine = ({ children }) => (
  <div className="flex items-center gap-2 w-full">{children}</div>
);

const Pipe = ({ label }) => (
  <div className="flex items-center gap-1 text-muted-foreground">
    <div className="h-0.5 w-6 bg-border" />
    <span className="text-[9px]">{label}</span>
    <div className="h-0.5 w-6 bg-border" />
    <svg width="8" height="12" viewBox="0 0 8 12" className="fill-current">
      <path d="M8 6L0 0v12L8 6z" />
    </svg>
  </div>
);

const Section = ({ id, title, children }) => (
  <section id={id} className="mb-10">
    <h2 className="text-base font-bold text-foreground border-b pb-2 mb-4">{title}</h2>
    {children}
  </section>
);

const SubSection = ({ title, children }) => (
  <div className="mb-6">
    <h3 className="text-sm font-semibold text-foreground mb-3">{title}</h3>
    {children}
  </div>
);

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function FlowDocument() {
  const docRef = useRef(null);

  // ── PDF download ────────────────────────────────────────────────────────────
  const handleDownloadPDF = () => {
    const printWindow = window.open("", "_blank");
    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>GAKAAR – Functional & Technical Flow Document</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 11px; color: #1a2035; background: #fff; padding: 32px; }
    h1 { font-size: 20px; margin-bottom: 4px; }
    h2 { font-size: 14px; font-weight: 700; border-bottom: 1px solid #dde; padding-bottom: 6px; margin: 28px 0 12px; }
    h3 { font-size: 12px; font-weight: 600; margin: 16px 0 8px; color: #1e3a8a; }
    p { margin-bottom: 8px; line-height: 1.6; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 16px; font-size: 10px; }
    th { background: #f0f4ff; text-align: left; padding: 5px 8px; border: 1px solid #dde; font-size: 10px; }
    td { padding: 5px 8px; border: 1px solid #dde; vertical-align: top; }
    .badge { display: inline-block; padding: 1px 6px; border-radius: 4px; font-size: 9px; font-weight: 600; margin: 1px; }
    .blue { background:#dbeafe; color:#1d4ed8; }
    .green { background:#d1fae5; color:#065f46; }
    .red { background:#fee2e2; color:#991b1b; }
    .amber { background:#fef3c7; color:#92400e; }
    .purple { background:#ede9fe; color:#5b21b6; }
    .gray { background:#f3f4f6; color:#374151; }
    .flow-row { display: flex; gap: 8px; align-items: flex-start; flex-wrap: wrap; margin-bottom: 10px; }
    .flow-box { border: 1px solid #93c5fd; background: #eff6ff; border-radius: 6px; padding: 5px 10px; font-size: 10px; font-weight: 600; color: #1d4ed8; text-align: center; min-width: 80px; }
    .flow-box.green { border-color: #6ee7b7; background: #ecfdf5; color: #065f46; }
    .flow-box.red { border-color: #fca5a5; background: #fef2f2; color: #991b1b; }
    .flow-box.amber { border-color: #fcd34d; background: #fffbeb; color: #92400e; }
    .flow-box.purple { border-color: #c4b5fd; background: #f5f3ff; color: #5b21b6; }
    .flow-box.gray { border-color: #d1d5db; background: #f9fafb; color: #374151; }
    .arrow { font-size: 14px; color: #6b7280; padding: 0 4px; align-self: center; }
    .summary-box { background: #f0f4ff; border: 1px solid #93c5fd; border-radius: 8px; padding: 16px; margin-top: 20px; }
    .summary-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 10px; }
    .kpi { background: #fff; border: 1px solid #dde; border-radius: 6px; padding: 10px; text-align: center; }
    .kpi-val { font-size: 22px; font-weight: 800; color: #1e3a8a; }
    .kpi-lbl { font-size: 9px; color: #6b7280; margin-top: 2px; }
    @page { size: A4; margin: 20mm; }
    @media print { body { padding: 0; } }
  </style>
</head>
<body>
  ${docRef.current ? docRef.current.innerHTML : ""}
</body>
</html>`;
    printWindow.document.write(html);
    printWindow.document.close();
    setTimeout(() => { printWindow.focus(); printWindow.print(); }, 600);
  };

  // ── BRD download ─────────────────────────────────────────────────────────────
  const handleDownloadBRD = async () => {
    try {
      const response = await base44.functions.invoke('getBrd', {});
      const blob = new Blob([response.data], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "GAKAAR_BRD_v2.1.md";
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      // fallback: open print window with BRD from backend
      const response = await base44.functions.invoke('getBrd', {});
      const printWindow = window.open("", "_blank");
      printWindow.document.write('<pre>' + response.data + '</pre>');
      printWindow.document.close();
    }
  };

  // ── Markdown download ───────────────────────────────────────────────────────
  const handleDownloadMD = () => {
    const md = buildMarkdown();
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "GAKAAR_Flow_Document.md";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <PageHeader
        title="GAKAAR — Functional & Technical Flow Document"
        subtitle="Complete process flows, data flows, and architecture diagrams for all 8 modules"
        actions={
          <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={handleDownloadBRD} className="gap-1.5">
              <BookOpen className="w-4 h-4" />
              Download BRD .md
            </Button>
            <Button size="sm" variant="outline" onClick={handleDownloadMD} className="gap-1.5">
              <FileText className="w-4 h-4" />
              Download Flow .md
            </Button>
            <Button size="sm" onClick={handleDownloadPDF} className="gap-1.5">
              <Download className="w-4 h-4" />
              Download PDF
            </Button>
          </div>
        }
      />

      {/* ── DOCUMENT BODY ── */}
      <div ref={docRef} className="space-y-2 print:p-0">

        {/* ── cover ── */}
        <Card className="border shadow-sm mb-6">
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex-1">
                <div className="text-2xl font-extrabold text-primary tracking-tight">GAKAAR MDM Portal</div>
                <div className="text-base font-semibold text-foreground mt-1">Functional & Technical Diagrammatic Flow Document</div>
                <div className="flex flex-wrap gap-2 mt-3">
                  {["Version 1.0", "June 2026", "SAP IS-R S/4HANA", "8 Modules", "4-Level Workflow"].map(t => (
                    <Badge key={t} variant="secondary" className="text-[11px]">{t}</Badge>
                  ))}
                </div>
              </div>
              <div className="text-right text-xs text-muted-foreground space-y-1">
                <div><strong>Prepared:</strong> Product & Technology Team</div>
                <div><strong>Classification:</strong> Internal — Confidential</div>
                <div><strong>Modules Covered:</strong> M1 – M8</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* ═══════════════════════════════════════════════════════════════════ */}
        <Section id="s1" title="1. System Architecture Overview">
          <p className="text-xs text-muted-foreground mb-4">
            GAKAAR is a React-based web portal that sits between store operations and SAP S/4HANA IS-R. All master data, pricing, and inventory change requests flow through a structured multi-level approval engine before a SAP-compatible payload is dispatched via SAP CPI.
          </p>
          <Card className="border">
            <CardContent className="p-4">
              <div className="text-xs font-semibold text-center mb-4 text-muted-foreground">HIGH-LEVEL ARCHITECTURE</div>
              <div className="overflow-x-auto">
                <div className="flex items-start justify-center gap-1 min-w-[600px]">
                  {/* Layer 1 */}
                  <div className="flex flex-col items-center gap-1 w-28">
                    <div className="text-[10px] font-bold text-muted-foreground mb-1">USERS</div>
                    {["Store User (Requestor)", "L1 Area Mgr", "L2 Regional Supv", "L3 HQ Finance", "L4 Final Auth", "Admin"].map(u => (
                      <FlowBox key={u} label={u} color="bg-slate-50 border-slate-300 text-slate-700" />
                    ))}
                  </div>
                  <div className="flex flex-col justify-center h-full pt-16">
                    <Pipe label="HTTPS" />
                  </div>
                  {/* Layer 2 */}
                  <div className="flex flex-col items-center gap-1 w-36">
                    <div className="text-[10px] font-bold text-muted-foreground mb-1">GAKAAR PORTAL</div>
                    {["Dashboard / KPIs", "8 Request Modules", "Approval Workflow", "Pending Actions", "Analytics", "Admin Settings"].map(u => (
                      <FlowBox key={u} label={u} color="bg-primary/10 border-primary/30 text-primary" />
                    ))}
                  </div>
                  <div className="flex flex-col justify-center h-full pt-16">
                    <Pipe label="Base44 SDK" />
                  </div>
                  {/* Layer 3 */}
                  <div className="flex flex-col items-center gap-1 w-32">
                    <div className="text-[10px] font-bold text-muted-foreground mb-1">BACKEND (Base44)</div>
                    {["Auth / JWT / OAuth", "Entity Store (DB)", "File Storage", "Realtime Subscriptions"].map(u => (
                      <FlowBox key={u} label={u} color="bg-emerald-50 border-emerald-300 text-emerald-700" />
                    ))}
                  </div>
                  <div className="flex flex-col justify-center h-full pt-16">
                    <Pipe label="OData / CPI" />
                  </div>
                  {/* Layer 4 */}
                  <div className="flex flex-col items-center gap-1 w-32">
                    <div className="text-[10px] font-bold text-muted-foreground mb-1">SAP S/4HANA</div>
                    {["SAP CPI iFlows", "API_PRODUCT_SRV", "Material Master", "Inventory (MIGO)", "Pricing (VK11)"].map(u => (
                      <FlowBox key={u} label={u} color="bg-orange-50 border-orange-300 text-orange-700" />
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </Section>

        {/* ═══════════════════════════════════════════════════════════════════ */}
        <Section id="s2" title="2. Core Approval Workflow Engine">
          <p className="text-xs text-muted-foreground mb-4">
            Every request in GAKAAR follows the same fundamental state machine. The transition rules, actor-to-status mapping, and terminal states are defined here.
          </p>

          <SubSection title="2.1 Master Status State Machine (M1–M4)">
            <Card className="border">
              <CardContent className="p-5">
                <div className="flex flex-col items-center">
                  <FlowBox label="DRAFT" sub="Requestor fills form" color="bg-slate-50 border-slate-300 text-slate-600" className="w-48" />
                  <Arrow label="Submit" />
                  <FlowBox label="SUBMITTED" sub="Awaiting routing" color="bg-blue-50 border-blue-300 text-blue-700" className="w-48" />
                  <Arrow label="Auto-route" />
                  <FlowBox label="L1 REVIEW" sub="Area Manager" color="bg-amber-50 border-amber-300 text-amber-700" className="w-48" />

                  {/* Branch row */}
                  <div className="flex items-start gap-8 mt-1">
                    <div className="flex flex-col items-center">
                      <Arrow label="Send Back" />
                      <FlowBox label="SENT BACK" color="bg-yellow-50 border-yellow-300 text-yellow-700" className="w-32" />
                      <Arrow label="Resubmit (v++)" />
                      <FlowBox label="SUBMITTED" color="bg-blue-50 border-blue-300 text-blue-700" className="w-32" />
                    </div>
                    <div className="flex flex-col items-center">
                      <Arrow label="Approve" />
                      <FlowBox label="L2 REVIEW" sub="Regional Supervisor" color="bg-amber-50 border-amber-300 text-amber-700" className="w-36" />
                      <Arrow label="Approve" />
                      <FlowBox label="L3 REVIEW" sub="HQ Finance/Compliance" color="bg-orange-50 border-orange-300 text-orange-700" className="w-36" />
                      <Arrow label="Approve" />
                      <FlowBox label="L4 REVIEW" sub="Final Authority" color="bg-purple-50 border-purple-300 text-purple-700" className="w-36" />
                      <Arrow label="Approve → compile SAP payload" />
                      <FlowBox label="✅ APPROVED" sub="SAP payload staged" color="bg-emerald-50 border-emerald-300 text-emerald-700 font-bold" className="w-36" />
                    </div>
                    <div className="flex flex-col items-center">
                      <Arrow label="Reject" />
                      <FlowBox label="❌ REJECTED" sub="ERR code + notes required" color="bg-red-50 border-red-300 text-red-700" className="w-36" />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </SubSection>

          <SubSection title="2.2 Role-to-Status Authorization Matrix">
            <div className="overflow-x-auto">
              <table className="w-full text-xs border rounded-lg overflow-hidden">
                <thead>
                  <tr className="bg-muted/30">
                    <th className="text-left px-3 py-2 border-b">Role</th>
                    <th className="text-left px-3 py-2 border-b">May Approve When Status =</th>
                    <th className="text-left px-3 py-2 border-b">May Reject</th>
                    <th className="text-left px-3 py-2 border-b">May Send Back</th>
                    <th className="text-left px-3 py-2 border-b">Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["requestor", "—", "No", "No", "Can resubmit sent_back requests only"],
                    ["l1_approver", "l1_review", "Yes", "Yes", "Approves at Level 1 only"],
                    ["l2_approver", "l2_review", "Yes", "Yes", "Approves at Level 2 only"],
                    ["l3_approver", "l3_review", "Yes", "Yes", "Approves at Level 3 only"],
                    ["l4_approver", "l4_review", "Yes", "Yes", "Triggers SAP payload on approve"],
                    ["admin", "Any review status", "Yes", "Yes", "Full bypass of all level restrictions"],
                  ].map(([role, status, rej, sb, note]) => (
                    <tr key={role} className="border-b hover:bg-muted/20">
                      <td className="px-3 py-2 font-mono font-semibold text-primary">{role}</td>
                      <td className="px-3 py-2"><Badge variant="outline" className="text-[10px]">{status}</Badge></td>
                      <td className="px-3 py-2">{rej}</td>
                      <td className="px-3 py-2">{sb}</td>
                      <td className="px-3 py-2 text-muted-foreground">{note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SubSection>

          <SubSection title="2.3 SAP Rejection Reason Codes (ERR01–ERR12)">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {[
                ["ERR01","Wrong Unit of Measure (UOM)"],["ERR02","Invalid / Missing Barcode (EAN)"],
                ["ERR03","Missing HSN / Tax Classification"],["ERR04","Incorrect Storage Type"],
                ["ERR05","Duplicate Article Number"],["ERR06","Invalid Merchandise Group"],
                ["ERR07","Missing Business Justification"],["ERR08","Incorrect Plant / Cost Centre"],
                ["ERR09","Wrong Article Type / Category"],["ERR10","Incomplete Line Items"],
                ["ERR11","Policy / Compliance Violation"],["ERR12","Other (see notes)"],
              ].map(([code, desc]) => (
                <div key={code} className="flex gap-2 items-start p-2 rounded-md border text-xs bg-red-50/50">
                  <span className="font-mono font-bold text-red-700 shrink-0">{code}</span>
                  <span className="text-foreground">{desc}</span>
                </div>
              ))}
            </div>
          </SubSection>
        </Section>

        {/* ═══════════════════════════════════════════════════════════════════ */}
        <Section id="s3" title="3. Module Flow Diagrams">

          {/* ── M1 ── */}
          <SubSection title="3.1 Module M1 — New Article Creation (ART-YYYY-NNNNN)">
            <div className="grid md:grid-cols-2 gap-4">
              <Card className="border">
                <CardContent className="p-4">
                  <div className="text-[11px] font-bold text-muted-foreground mb-3">FUNCTIONAL FLOW</div>
                  <div className="flex flex-col items-center space-y-1">
                    <FlowBox label="Requestor opens New Article form" color="bg-slate-50 border-slate-300 text-slate-700" className="w-full" />
                    <Arrow label="" />
                    <FlowBox label="Fills grid: MATNR, Desc, Type, UOM, EAN, MercGrp, Brand, Plant, Tax..." color="bg-blue-50 border-blue-200 text-blue-800" className="w-full" />
                    <Arrow label="Type article no." />
                    <FlowBox label="Auto-populate from MaterialReference entity" color="bg-indigo-50 border-indigo-200 text-indigo-700" className="w-full" />
                    <Arrow label="" />
                    <FlowBox label="SAP field validation (MATNR max 40, EAN numeric, MATKL max 9…)" color="bg-amber-50 border-amber-200 text-amber-700" className="w-full" />
                    <Arrow label="Save Draft / Submit" />
                    <FlowBox label="Request created: ART-2026-XXXXX" color="bg-primary/10 border-primary/30 text-primary" className="w-full" />
                    <Arrow label="" />
                    <FlowBox label="4-Level Approval Workflow" color="bg-purple-50 border-purple-200 text-purple-700" className="w-full" />
                    <Arrow label="L4 Approves" />
                    <FlowBox label="SAP API_PRODUCT_SRV payload compiled → StagingProductPayload" color="bg-emerald-50 border-emerald-200 text-emerald-700" className="w-full" />
                    <Arrow label="" />
                    <FlowBox label="CPI iFlow dispatches to SAP MM41" color="bg-orange-50 border-orange-200 text-orange-700" className="w-full" />
                  </div>
                </CardContent>
              </Card>
              <Card className="border">
                <CardContent className="p-4">
                  <div className="text-[11px] font-bold text-muted-foreground mb-3">LINE ITEM FIELDS</div>
                  <table className="w-full text-[10px]">
                    <thead><tr className="bg-muted/30"><th className="text-left p-1 border-b">Field</th><th className="text-left p-1 border-b">SAP</th><th className="text-left p-1 border-b">Rule</th></tr></thead>
                    <tbody>
                      {[["Article Number","MATNR","Max 40, alnum+-_./"],["Description","MAKTX","Max 40, required"],["Article Type","MTART","HAWA/FRSH/FOOD/NONF/VKWR"],["UOM","MEINS","PC/BOX/CRT/KG/L"],["Barcode","EAN11","Numeric, max 18"],["Merch Group","MATKL","Max 9, uppercase"],["Plant/Sloc","WERKS/LGORT","XXXX/YYYY format"],["Storage Type","LGTYP","Dropdown"],["Tax Class","MWST","0/5/12/18/exempt"],["Brand","—","From Brand master"],].map(([f,s,r]) => (
                        <tr key={f} className="border-b"><td className="p-1 font-semibold">{f}</td><td className="p-1 font-mono text-primary">{s}</td><td className="p-1 text-muted-foreground">{r}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </div>
          </SubSection>

          {/* ── M2 ── */}
          <SubSection title="3.2 Module M2 — Article Amendment (MDC-YYYY-NNNNN)">
            <Card className="border">
              <CardContent className="p-4">
                <div className="flex flex-col items-center space-y-1">
                  <FlowBox label="Requestor opens Amend Article form" color="bg-slate-50 border-slate-300 text-slate-700" className="w-72" />
                  <Arrow label="" />
                  <FlowBox label="Enter Article Number → auto-fetch from MaterialReference" color="bg-indigo-50 border-indigo-200 text-indigo-700" className="w-72" />
                  <Arrow label="" />
                  <div className="flex gap-4 items-start">
                    <FlowBox label="Current Values (read-only): Description / UOM / Brand" color="bg-slate-50 border-slate-200 text-slate-600" className="w-48" />
                    <FlowBox label="Requested Values (editable): New Description / UOM / Brand + Reason" color="bg-blue-50 border-blue-200 text-blue-700" className="w-48" />
                  </div>
                  <Arrow label="Submit → MDC-2026-XXXXX" />
                  <FlowBox label="4-Level Approval → SAP MM42 change via CPI" color="bg-emerald-50 border-emerald-200 text-emerald-700" className="w-72" />
                </div>
              </CardContent>
            </Card>
          </SubSection>

          {/* ── M3 ── */}
          <SubSection title="3.3 Module M3 — Article Block / Freeze (BLK-YYYY-NNNNN)">
            <Card className="border">
              <CardContent className="p-4">
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="flex flex-col items-center space-y-1">
                    <FlowBox label="Enter Article Number → auto-fill Description + Brand" color="bg-indigo-50 border-indigo-200 text-indigo-700" className="w-full" />
                    <Arrow label="" />
                    <FlowBox label="Select Block Type" color="bg-amber-50 border-amber-200 text-amber-700" className="w-full" />
                    <Arrow label="" />
                    <FlowBox label="Enter Plant + Storage Location" color="bg-blue-50 border-blue-200 text-blue-700" className="w-full" />
                    <Arrow label="" />
                    <FlowBox label="Submit → BLK-2026-XXXXX" color="bg-primary/10 border-primary/30 text-primary" className="w-full" />
                    <Arrow label="" />
                    <FlowBox label="4-Level Approval → SAP MM06 block flag via CPI" color="bg-emerald-50 border-emerald-200 text-emerald-700" className="w-full" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-muted-foreground mb-2">BLOCK TYPES</div>
                    {[["01","Blocked for Procurement"],["02","Blocked for Task/Distribution"],["03","Blocked for Inventory/Scrap"],["04","Total Block / Discontinuation"]].map(([code,desc]) => (
                      <div key={code} className="flex gap-2 items-center mb-2 p-2 rounded border text-xs bg-red-50/40">
                        <span className="font-mono font-bold text-red-700">{code}</span>
                        <span>{desc}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          </SubSection>

          {/* ── M4 ── */}
          <SubSection title="3.4 Module M4 — Movement Posting (MVG-YYYY-NNNNN)">
            <Card className="border">
              <CardContent className="p-4">
                <div className="text-[11px] font-bold text-muted-foreground mb-3">SUBTYPE SELECTOR FLOW</div>
                <div className="flex flex-col items-center space-y-1 mb-4">
                  <FlowBox label="User opens Movement Posting" color="bg-slate-50 border-slate-300 text-slate-700" className="w-64" />
                  <Arrow label="" />
                  <Diamond label="Select MVT" />
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { mvt: "MVT 551", name: "Scrap", color: "bg-red-50 border-red-200 text-red-700", fields: ["Article No.","Batch No.","Quantity","UOM","Storage Loc.","Storage Type","Reason (damaged/expired/defective)"] },
                    { mvt: "MVT 201", name: "Cost Centre", color: "bg-amber-50 border-amber-200 text-amber-700", fields: ["Cost Centre","GL Account","Article No.","Quantity","UOM","Amount","Brand","Narration"] },
                    { mvt: "MVT 101", name: "FG Receipt", color: "bg-emerald-50 border-emerald-200 text-emerald-700", fields: ["Process Order","Article No. (FG)","Quantity","UOM","Storage Loc.","Storage Type","Production Date"] },
                    { mvt: "MVT 122", name: "Goods Return", color: "bg-purple-50 border-purple-200 text-purple-700", fields: ["PO Number","Article No.","Batch No.","Quantity","UOM","Storage Loc.","Storage Type","Return Reason"] },
                  ].map(({ mvt, name, color, fields }) => (
                    <div key={mvt} className={`rounded-lg border p-3 ${color}`}>
                      <div className="font-bold text-[11px] mb-1">{mvt} — {name}</div>
                      <ul className="text-[10px] space-y-0.5">
                        {fields.map(f => <li key={f} className="flex gap-1"><span>•</span>{f}</li>)}
                      </ul>
                    </div>
                  ))}
                </div>
                <div className="mt-4 flex flex-col items-center space-y-1">
                  <Arrow label="Submit → MVG-2026-XXXXX" />
                  <FlowBox label="4-Level Approval → SAP MIGO posting via CPI" color="bg-emerald-50 border-emerald-200 text-emerald-700" className="w-72" />
                </div>
              </CardContent>
            </Card>
          </SubSection>

          {/* ── M5 ── */}
          <SubSection title="3.5 Module M5 — Cost / RSP Price Update (PRC-YYYY-NNNNN)">
            <Card className="border">
              <CardContent className="p-4">
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="flex flex-col items-center space-y-1">
                    <FlowBox label="Store User or HO User opens Price Update" color="bg-slate-50 border-slate-300 text-slate-700" className="w-full" />
                    <Arrow label="" />
                    <FlowBox label="HO Users: select scope (store / all / group / specific)" color="bg-indigo-50 border-indigo-200 text-indigo-700" className="w-full" />
                    <Arrow label="" />
                    <FlowBox label="Grid: Article, Current Cost, Proposed Cost, Current RSP, Proposed RSP, Reason" color="bg-blue-50 border-blue-200 text-blue-700" className="w-full" />
                    <Arrow label="Submit → PRC-2026-XXXXX" />
                    <FlowBox label="SM Review → HO L1 Review → HO L2 Review" color="bg-amber-50 border-amber-200 text-amber-700" className="w-full" />
                    <Arrow label="" />
                    <FlowBox label="✅ Approved → SAP VK11 pricing update via CPI" color="bg-emerald-50 border-emerald-200 text-emerald-700" className="w-full" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-muted-foreground mb-2">3-LEVEL STATUS FLOW</div>
                    <div className="flex flex-col items-center space-y-1">
                      {["draft","submitted","sm_review","ho_l1_review","ho_l2_review","approved"].map((s, i, arr) => (
                        <React.Fragment key={s}>
                          <FlowBox label={s.replace(/_/g, " ").toUpperCase()} className="w-full text-[10px]" color={s === "approved" ? "bg-emerald-50 border-emerald-200 text-emerald-700" : "bg-blue-50 border-blue-200 text-blue-700"} />
                          {i < arr.length - 1 && <Arrow label="" />}
                        </React.Fragment>
                      ))}
                    </div>
                    <div className="mt-3 p-2 bg-violet-50 border border-violet-200 rounded text-[10px] text-violet-700">
                      <strong>Reversal:</strong> Approved requests can be reversed. Reversal creates a linked request with type=reversal referencing the original PRC ID.
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </SubSection>

          {/* ── M6 ── */}
          <SubSection title="3.6 Module M6 — Promotion Creation (PRO-YYYY-NNNNN)">
            <Card className="border">
              <CardContent className="p-4">
                <div className="flex flex-col items-center space-y-1">
                  <FlowBox label="Fill Promo Header: Title, Start Date, End Date, Platform" color="bg-slate-50 border-slate-300 text-slate-700" className="w-80" />
                  <Arrow label="" />
                  <FlowBox label="Optional: Upload XLSX for bulk line item import" color="bg-indigo-50 border-indigo-200 text-indigo-700" className="w-80" />
                  <Arrow label="" />
                  <FlowBox label="Grid: Article, Normal RSP, Promo RSP, Discount %, Promo Type (%, fixed, BOGO, bundle)" color="bg-blue-50 border-blue-200 text-blue-700" className="w-80" />
                  <Arrow label="Submit → PRO-2026-XXXXX" />
                  <FlowBox label="L1 Review → L2 Review → L3 Review" color="bg-amber-50 border-amber-200 text-amber-700" className="w-80" />
                  <Arrow label="" />
                  <FlowBox label="✅ Approved → SAP promotion pricing via CPI" color="bg-emerald-50 border-emerald-200 text-emerald-700" className="w-80" />
                </div>
              </CardContent>
            </Card>
          </SubSection>

          {/* ── M7 ── */}
          <SubSection title="3.7 Module M7 — ECom Price Update (ECP-YYYY-NNNNN)">
            <Card className="border">
              <CardContent className="p-4">
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="flex flex-col items-center space-y-1">
                    <FlowBox label="ECom User opens ECom Price Update" color="bg-slate-50 border-slate-300 text-slate-700" className="w-full" />
                    <Arrow label="" />
                    <FlowBox label="Grid: Article, Desc (auto), UOM (auto), Current Price, Proposed Price, Platform, Reason" color="bg-blue-50 border-blue-200 text-blue-700" className="w-full" />
                    <Arrow label="Submit → ECP-2026-XXXXX" />
                    <FlowBox label="L1 Review → L2 Review" color="bg-amber-50 border-amber-200 text-amber-700" className="w-full" />
                    <Arrow label="" />
                    <FlowBox label="✅ Approved → ECom platform pricing update" color="bg-emerald-50 border-emerald-200 text-emerald-700" className="w-full" />
                  </div>
                  <div>
                    <div className="text-[11px] font-bold text-muted-foreground mb-2">2-LEVEL STATUS FLOW</div>
                    <div className="flex flex-col items-center space-y-1">
                      {["draft","submitted","l1_review","l2_review","approved"].map((s, i, arr) => (
                        <React.Fragment key={s}>
                          <FlowBox label={s.replace(/_/g, " ").toUpperCase()} className="w-full text-[10px]" color={s === "approved" ? "bg-emerald-50 border-emerald-200 text-emerald-700" : "bg-cyan-50 border-cyan-200 text-cyan-700"} />
                          {i < arr.length - 1 && <Arrow label="" />}
                        </React.Fragment>
                      ))}
                    </div>
                    <div className="mt-3 p-2 bg-cyan-50 border border-cyan-200 rounded text-[10px] text-cyan-700">
                      <strong>Platforms:</strong> Website, Mobile App, Marketplace (e.g. Shopify, Noon, Amazon)
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </SubSection>

          {/* ── M8 ── */}
          <SubSection title="3.8 Module M8 — ECom Promotion (EPR-YYYY-NNNNN)">
            <Card className="border">
              <CardContent className="p-4">
                <div className="flex flex-col items-center space-y-1">
                  <FlowBox label="Fill Promo: Title, Start/End Date, Platform, Promo Type" color="bg-slate-50 border-slate-300 text-slate-700" className="w-80" />
                  <Arrow label="" />
                  <FlowBox label="Grid: Article, Normal Price, Promo Price, Discount % (auto-calc), Promo Type, Platform" color="bg-blue-50 border-blue-200 text-blue-700" className="w-80" />
                  <Arrow label="Submit → EPR-2026-XXXXX" />
                  <FlowBox label="L1 Review → L2 Review → ✅ Approved" color="bg-emerald-50 border-emerald-200 text-emerald-700" className="w-80" />
                </div>
              </CardContent>
            </Card>
          </SubSection>
        </Section>

        {/* ═══════════════════════════════════════════════════════════════════ */}
        <Section id="s4" title="4. Data Flow Diagram">
          <p className="text-xs text-muted-foreground mb-4">How data moves from user input to SAP system.</p>
          <Card className="border">
            <CardContent className="p-4 overflow-x-auto">
              <div className="flex items-start gap-1 min-w-[700px]">
                <div className="flex flex-col items-center gap-1 w-28">
                  <div className="text-[10px] font-bold text-center text-muted-foreground mb-1">INPUT</div>
                  <FlowBox label="User Form Input" color="bg-slate-50 border-slate-300 text-slate-700" />
                  <FlowBox label="XLSX Upload" color="bg-slate-50 border-slate-300 text-slate-700" />
                  <FlowBox label="MaterialReference Lookup" color="bg-slate-50 border-slate-300 text-slate-700" />
                </div>
                <div className="pt-8"><Pipe label="validates" /></div>
                <div className="flex flex-col items-center gap-1 w-32">
                  <div className="text-[10px] font-bold text-center text-muted-foreground mb-1">VALIDATION</div>
                  <FlowBox label="SAP Field Rules (MATNR/WERKS/LGORT/MEINS/EAN11/MATKL)" color="bg-amber-50 border-amber-300 text-amber-700" />
                </div>
                <div className="pt-8"><Pipe label="stores" /></div>
                <div className="flex flex-col items-center gap-1 w-32">
                  <div className="text-[10px] font-bold text-center text-muted-foreground mb-1">ENTITY STORE</div>
                  {["Request","ApprovalStep","PriceApprovalStep","StagingProductPayload","CpiDispatchLog"].map(e => (
                    <FlowBox key={e} label={e} color="bg-primary/10 border-primary/30 text-primary" />
                  ))}
                </div>
                <div className="pt-8"><Pipe label="on L4 approval" /></div>
                <div className="flex flex-col items-center gap-1 w-36">
                  <div className="text-[10px] font-bold text-center text-muted-foreground mb-1">SAP PAYLOAD</div>
                  <FlowBox label="compileSapPayload() → API_PRODUCT_SRV OData V2 JSON" color="bg-orange-50 border-orange-300 text-orange-700" />
                  <FlowBox label="CpiConfig + CpiIflowMapping lookup" color="bg-orange-50 border-orange-300 text-orange-700" />
                </div>
                <div className="pt-8"><Pipe label="POST via CPI" /></div>
                <div className="flex flex-col items-center gap-1 w-28">
                  <div className="text-[10px] font-bold text-center text-muted-foreground mb-1">SAP S/4HANA</div>
                  <FlowBox label="Material Master (MM41/MM42/MM06)" color="bg-emerald-50 border-emerald-300 text-emerald-700" />
                  <FlowBox label="Inventory (MIGO)" color="bg-emerald-50 border-emerald-300 text-emerald-700" />
                  <FlowBox label="Pricing (VK11)" color="bg-emerald-50 border-emerald-300 text-emerald-700" />
                </div>
              </div>
            </CardContent>
          </Card>
        </Section>

        {/* ═══════════════════════════════════════════════════════════════════ */}
        <Section id="s5" title="5. Entity Relationship Overview">
          <Card className="border">
            <CardContent className="p-4 overflow-x-auto">
              <table className="w-full text-xs border rounded-lg overflow-hidden min-w-[600px]">
                <thead>
                  <tr className="bg-muted/30">
                    <th className="text-left px-3 py-2 border-b">Entity</th>
                    <th className="text-left px-3 py-2 border-b">Primary Key</th>
                    <th className="text-left px-3 py-2 border-b">Relates To</th>
                    <th className="text-left px-3 py-2 border-b">Purpose</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["Request","id (UUID)","ApprovalStep, StagingProductPayload","Core MDM request (M1–M4)"],
                    ["ApprovalStep","id","Request.id (FK)","Immutable audit of each workflow action (M1–M4)"],
                    ["PriceUpdateRequest","id","PriceApprovalStep","Store price update request (M5)"],
                    ["PromotionRequest","id","PriceApprovalStep","Store promotion request (M6)"],
                    ["EcomPriceRequest","id","PriceApprovalStep","ECom price request (M7)"],
                    ["EcomPromotionRequest","id","PriceApprovalStep","ECom promotion request (M8)"],
                    ["PriceApprovalStep","id","Any price/promo request","Unified audit for M5–M8"],
                    ["StagingProductPayload","id","Request.id","Compiled SAP OData V2 payload"],
                    ["CpiConfig","id","CpiIflowMapping, CpiDispatchLog","SAP CPI tenant credentials"],
                    ["CpiIflowMapping","id","CpiConfig.id","Module → iFlow endpoint mapping"],
                    ["CpiDispatchLog","id","CpiConfig, Request","Dispatch audit + retry log"],
                    ["MaterialReference","id","Used by all modules","SAP article master lookup"],
                    ["StoreApprovalRoute","id","Request (plant_code FK)","Plant → approver chain mapping"],
                    ["StoreGroup","id","PriceUpdateRequest (scope)","Named groups of plant codes"],
                    ["PlantLocation","id","—","SAP plant/storage location master"],
                    ["Brand","id","MaterialReference","Brand dropdown master"],
                    ["MerchandiseGroup","id","MaterialReference","Merch group dropdown master"],
                    ["ArticleMasterFile","id","MaterialReference","XLSX bulk import audit log"],
                  ].map(([e, pk, rel, purpose]) => (
                    <tr key={e} className="border-b hover:bg-muted/20">
                      <td className="px-3 py-2 font-semibold text-primary">{e}</td>
                      <td className="px-3 py-2 font-mono text-[10px]">{pk}</td>
                      <td className="px-3 py-2 text-muted-foreground text-[10px]">{rel}</td>
                      <td className="px-3 py-2 text-[10px]">{purpose}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </Section>

        {/* ═══════════════════════════════════════════════════════════════════ */}
        <Section id="s6" title="6. Page & Route Map">
          <div className="overflow-x-auto">
            <table className="w-full text-xs border rounded-lg overflow-hidden">
              <thead>
                <tr className="bg-muted/30">
                  <th className="text-left px-3 py-2 border-b">Route</th>
                  <th className="text-left px-3 py-2 border-b">Page</th>
                  <th className="text-left px-3 py-2 border-b">Access</th>
                  <th className="text-left px-3 py-2 border-b">Key Functionality</th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["/","Dashboard","All","KPI cards, module shortcuts, My Requests / All Recent tabs"],
                  ["/pending-actions","Pending Actions","All","Grouped by plant, bulk approve/reject, SLA tracking"],
                  ["/module/new-article","New Article (M1)","Requestor, Admin","Multi-row grid, auto-lookup, SAP validation, Save/Submit"],
                  ["/module/amend-article","Amend Article (M2)","Requestor, Admin","Current vs. requested values, auto-populate"],
                  ["/module/block-article","Block Article (M3)","Requestor, Admin","Block type selector, plant/sloc entry"],
                  ["/module/movement-posting","Movement Posting (M4)","Requestor, Admin","4-subtype tab grid (551/201/101/122)"],
                  ["/module/price-update","Price Update (M5)","Requestor, Admin","Cost/RSP grid, HO scope selector"],
                  ["/module/promotion","Promotion (M6)","Requestor, Admin","Promo grid, XLSX upload, reversal support"],
                  ["/module/ecom-price-update","ECom Price (M7)","ECom User, Admin","Platform-scoped price update"],
                  ["/module/ecom-promotion","ECom Promotion (M8)","ECom User, Admin","Platform promo, discount auto-calc"],
                  ["/request/:id","Request Detail","All","Chevron, line items (RO), approve/reject/send-back, audit trail, SAP payload viewer"],
                  ["/price-update/:id","Price Request Detail","All","Same as above, for M5"],
                  ["/promotion/:id","Promotion Detail","All","Same as above, for M6"],
                  ["/ecom-price/:id","ECom Price Detail","All","Same as above, for M7"],
                  ["/ecom-promotion/:id","ECom Promo Detail","All","Same as above, for M8"],
                  ["/admin/master-log","Master Log","Admin","All requests, search/filter, SLA, CSV export"],
                  ["/admin/analytics","Analytics","Admin, HQ","KPIs, bar chart, heatmap, pareto, rejection log"],
                  ["/admin/settings","Settings","Admin","Users, Plants, Brands, MercGrp, XLSX Upload, Store Routing, Store Groups"],
                  ["/admin/cpi","CPI Admin","Admin","CPI Config, iFlow Mappings, Dispatch Logs"],
                  ["/flow-document","This Page","All","Functional & Technical Flow Document"],
                ].map(([route, page, access, fn]) => (
                  <tr key={route} className="border-b hover:bg-muted/20">
                    <td className="px-3 py-2 font-mono text-primary text-[10px]">{route}</td>
                    <td className="px-3 py-2 font-semibold">{page}</td>
                    <td className="px-3 py-2 text-muted-foreground text-[10px]">{access}</td>
                    <td className="px-3 py-2 text-[10px]">{fn}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        {/* ═══════════════════════════════════════════════════════════════════ */}
        <Section id="s7" title="7. CPI Integration Flow">
          <Card className="border">
            <CardContent className="p-4">
              <div className="flex flex-col items-center space-y-1">
                <FlowBox label="L4 Approver clicks Approve" color="bg-purple-50 border-purple-200 text-purple-700" className="w-80" />
                <Arrow label="" />
                <FlowBox label="compileSapPayload(request, approvalRecord) called" color="bg-blue-50 border-blue-200 text-blue-700" className="w-80" />
                <Arrow label="" />
                <FlowBox label="StagingProductPayload record created (status: staged)" color="bg-indigo-50 border-indigo-200 text-indigo-700" className="w-80" />
                <Arrow label="" />
                <FlowBox label="CpiConfig: fetch active config → get OAuth2 token" color="bg-amber-50 border-amber-200 text-amber-700" className="w-80" />
                <Arrow label="" />
                <FlowBox label="CpiIflowMapping: resolve module → iFlow endpoint URL" color="bg-amber-50 border-amber-200 text-amber-700" className="w-80" />
                <Arrow label="" />
                <FlowBox label="HTTP POST payload → SAP CPI tenant" color="bg-orange-50 border-orange-200 text-orange-700" className="w-80" />
                <Arrow label="" />
                <div className="flex gap-4">
                  <div className="flex flex-col items-center space-y-1">
                    <FlowBox label="✅ HTTP 200" color="bg-emerald-50 border-emerald-200 text-emerald-700" className="w-36" />
                    <Arrow label="" />
                    <FlowBox label="CpiDispatchLog: status=success" color="bg-emerald-50 border-emerald-200 text-emerald-700" className="w-36" />
                  </div>
                  <div className="flex flex-col items-center space-y-1">
                    <FlowBox label="❌ HTTP 4xx/5xx" color="bg-red-50 border-red-200 text-red-700" className="w-36" />
                    <Arrow label="" />
                    <FlowBox label="CpiDispatchLog: status=failed, retry_count++" color="bg-red-50 border-red-200 text-red-700" className="w-36" />
                    <Arrow label="" />
                    <FlowBox label="Admin retries from CPI Admin panel" color="bg-slate-50 border-slate-200 text-slate-700" className="w-36" />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </Section>

        {/* ═══════════════════════════════════════════════════════════════════ */}
        <Section id="s8" title="8. Audit Trail Architecture">
          <div className="grid md:grid-cols-2 gap-4">
            <Card className="border">
              <CardHeader className="pb-2 pt-4 px-4">
                <CardTitle className="text-sm">ApprovalStep (M1–M4)</CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4">
                <table className="w-full text-xs">
                  <tbody>
                    {[["request_id","FK → Request.id"],["level","0=resubmit, 1–4"],["action","approved / rejected / sent_back"],["actor_name","Approver full name"],["actor_email","Approver email"],["actor_role","Role key"],["notes","Free text (mandatory on reject)"],["rejection_code","ERR01–ERR12 (mandatory on reject)"],["timestamp","When action taken"]].map(([f,d]) => (
                      <tr key={f} className="border-b"><td className="py-1 font-mono font-semibold text-primary">{f}</td><td className="py-1 text-muted-foreground pl-3">{d}</td></tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
            <Card className="border">
              <CardHeader className="pb-2 pt-4 px-4">
                <CardTitle className="text-sm">PriceApprovalStep (M5–M8)</CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4">
                <table className="w-full text-xs">
                  <tbody>
                    {[["request_id","FK to any price/promo entity"],["request_type","price / promotion"],["level","0–4"],["action","approved / rejected / sent_back"],["actor_name","Approver full name"],["actor_email","Approver email"],["actor_role","Role key"],["notes","Free text"],["rejection_code","ERR codes"],["timestamp","ISO 8601 datetime"]].map(([f,d]) => (
                      <tr key={f} className="border-b"><td className="py-1 font-mono font-semibold text-primary">{f}</td><td className="py-1 text-muted-foreground pl-3">{d}</td></tr>
                    ))}
                  </tbody>
                </table>
                <div className="mt-3 p-2 bg-amber-50 border border-amber-200 rounded text-[10px] text-amber-800">
                  <strong>Immutability Rule:</strong> No ApprovalStep record may ever be edited or deleted. All records are permanent for compliance and audit purposes.
                </div>
              </CardContent>
            </Card>
          </div>
        </Section>

        {/* ═══════════════════════════════════════════════════════════════════ */}
        <Section id="summary" title="📋 Executive Summary">
          <Card className="border-2 border-primary/30 bg-primary/5">
            <CardContent className="p-6">
              <p className="text-sm text-foreground mb-4 leading-relaxed">
                <strong>GAKAAR</strong> is a purpose-built SAP IS-R Article Master Data Management portal for a 90+ store retail chain. It replaces all informal (email/Excel) master data change processes with a structured, audited, role-gated workflow system. Every change request — whether for a new article, price update, inventory movement, or e-commerce promotion — flows through a mandatory multi-level approval chain before a SAP-compatible payload is dispatched via SAP CPI into the live SAP S/4HANA system.
              </p>

              {/* KPI grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
                {[
                  { val: "8", label: "Request Modules", color: "text-primary" },
                  { val: "4", label: "Max Approval Levels", color: "text-purple-600" },
                  { val: "12", label: "SAP Rejection Codes", color: "text-red-600" },
                  { val: "18", label: "Database Entities", color: "text-emerald-600" },
                  { val: "90+", label: "Stores Supported", color: "text-amber-600" },
                  { val: "100%", label: "Audit Coverage", color: "text-emerald-600" },
                  { val: "48h", label: "SLA Warning Threshold", color: "text-orange-600" },
                  { val: "0", label: "Untracked SAP Changes", color: "text-emerald-600" },
                ].map(({ val, label, color }) => (
                  <div key={label} className="bg-white rounded-lg border p-3 text-center shadow-sm">
                    <div className={`text-2xl font-extrabold ${color}`}>{val}</div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">{label}</div>
                  </div>
                ))}
              </div>

              {/* Module summary */}
              <div className="mb-4">
                <div className="text-xs font-bold text-foreground mb-2">Module Reference</div>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {[
                    { code: "M1", id: "ART", name: "New Article Creation", sap: "MM41", levels: 4, color: "bg-blue-50 border-blue-200 text-blue-800" },
                    { code: "M2", id: "MDC", name: "Article Amendment", sap: "MM42", levels: 4, color: "bg-blue-50 border-blue-200 text-blue-800" },
                    { code: "M3", id: "BLK", name: "Article Block", sap: "MM06", levels: 4, color: "bg-red-50 border-red-200 text-red-800" },
                    { code: "M4", id: "MVG", name: "Movement Posting", sap: "MIGO", levels: 4, color: "bg-amber-50 border-amber-200 text-amber-800" },
                    { code: "M5", id: "PRC", name: "Price Update", sap: "VK11", levels: 3, color: "bg-emerald-50 border-emerald-200 text-emerald-800" },
                    { code: "M6", id: "PRO", name: "Promotion", sap: "VK11", levels: 3, color: "bg-emerald-50 border-emerald-200 text-emerald-800" },
                    { code: "M7", id: "ECP", name: "ECom Price Update", sap: "ECom", levels: 2, color: "bg-cyan-50 border-cyan-200 text-cyan-800" },
                    { code: "M8", id: "EPR", name: "ECom Promotion", sap: "ECom", levels: 2, color: "bg-cyan-50 border-cyan-200 text-cyan-800" },
                  ].map(({ code, id, name, sap, levels, color }) => (
                    <div key={code} className={`rounded-lg border p-2.5 ${color}`}>
                      <div className="flex justify-between items-start">
                        <span className="font-bold text-[11px]">{code}</span>
                        <span className="font-mono text-[9px] opacity-70">{id}-YYYY</span>
                      </div>
                      <div className="text-[10px] font-semibold mt-0.5">{name}</div>
                      <div className="flex gap-1 mt-1">
                        <Badge variant="outline" className="text-[9px] px-1 py-0">{sap}</Badge>
                        <Badge variant="outline" className="text-[9px] px-1 py-0">{levels}L</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Key rules */}
              <div className="mb-4">
                <div className="text-xs font-bold text-foreground mb-2">Key Business Rules</div>
                <ul className="text-xs space-y-1.5 text-foreground">
                  {[
                    "Rejection requires BOTH a SAP Reason Code (ERR01–ERR12) AND mandatory free-text notes — no exceptions.",
                    "SAP OData V2 payload (API_PRODUCT_SRV) is compiled ONLY on L4 approval. Intermediate approvals do not trigger payload generation.",
                    "Every workflow action creates a permanent, immutable ApprovalStep / PriceApprovalStep record.",
                    "Admin users can approve at any workflow level, bypassing role-to-status mapping.",
                    "Requestors cannot approve their own requests.",
                    "Once approved or rejected, a request is frozen (read-only). A 'Record Frozen' banner is shown.",
                    "Resubmission (after send_back) increments the version counter and creates a level-0 ApprovalStep.",
                    "SLA clock starts at submitted_at. Requests exceeding 48 hours in review are highlighted in red.",
                    "Only one CPI configuration can be marked active at a time.",
                    "Store groups allow HO users to scope price/promotion changes to named groups of plant codes.",
                  ].map((rule, i) => (
                    <li key={i} className="flex gap-2 items-start">
                      <span className="shrink-0 w-5 h-5 rounded-full bg-primary/10 text-primary text-[9px] font-bold flex items-center justify-center mt-0.5">{i + 1}</span>
                      <span>{rule}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Tech stack */}
              <div>
                <div className="text-xs font-bold text-foreground mb-2">Technology Stack</div>
                <div className="flex flex-wrap gap-2">
                  {["React 18","Vite","Tailwind CSS","shadcn/ui","TanStack Query v5","React Router v6","Recharts","date-fns","Lucide React","Base44 BaaS","SAP CPI","SAP S/4HANA IS-R"].map(t => (
                    <Badge key={t} variant="secondary" className="text-[10px]">{t}</Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </Section>

      </div>{/* end docRef */}
    </div>
  );
}

// ── Markdown builder ───────────────────────────────────────────────────────────
function buildMarkdown() {
  return `# GAKAAR — Functional & Technical Diagrammatic Flow Document
> Version 1.0 | June 2026 | SAP IS-R S/4HANA | 8 Modules | 4-Level Workflow

---

## 1. System Architecture Overview

\`\`\`
┌──────────────┐    HTTPS    ┌──────────────────────┐   Base44 SDK  ┌──────────────────┐  OData/CPI  ┌──────────────────┐
│    USERS     │ ──────────► │   GAKAAR PORTAL      │ ────────────► │  BACKEND         │ ──────────► │  SAP S/4HANA     │
│              │             │                      │               │  (Base44 BaaS)   │             │                  │
│ Store User   │             │ Dashboard / KPIs     │               │ Auth / JWT / OAuth│             │ API_PRODUCT_SRV  │
│ L1 Area Mgr  │             │ 8 Request Modules    │               │ Entity Store (DB) │             │ Material Master  │
│ L2 Reg Supv  │             │ Approval Workflow    │               │ File Storage      │             │ Inventory (MIGO) │
│ L3 HQ Fin    │             │ Pending Actions      │               │ Realtime Subs.    │             │ Pricing (VK11)   │
│ L4 Final Auth│             │ Analytics            │               └──────────────────┘             │ SAP CPI iFlows   │
│ Admin        │             │ Admin Settings       │                                                 └──────────────────┘
└──────────────┘             └──────────────────────┘
\`\`\`

---

## 2. Core Approval Workflow Engine

### 2.1 Status State Machine (M1–M4)

\`\`\`
[DRAFT]
  └──(Submit)──► [SUBMITTED]
                    └──(Auto-route)──► [L1 REVIEW]  ──(Approve)──► [L2 REVIEW]
                                           │                            │
                                       (Send Back)                 (Approve)
                                           │                            ▼
                                       [SENT BACK]              [L3 REVIEW]
                                           │                        │
                                       (Resubmit v++)          (Approve)
                                           │                        ▼
                                       [SUBMITTED]           [L4 REVIEW]
                                                                  │         │
                                                              (Approve)  (Reject)
                                                                  │         │
                                                          [APPROVED]   [REJECTED]
                                                         ✅ SAP payload  ❌ TERMINAL
                                                           compiled
\`\`\`

### 2.2 Role-to-Status Authorization Matrix

| Role | May Approve When Status = | Notes |
|------|--------------------------|-------|
| requestor | — | Can resubmit sent_back only |
| l1_approver | l1_review | Level 1 only |
| l2_approver | l2_review | Level 2 only |
| l3_approver | l3_review | Level 3 only |
| l4_approver | l4_review | Triggers SAP payload on approve |
| admin | Any review status | Full bypass |

### 2.3 SAP Rejection Codes

| Code | Description |
|------|-------------|
| ERR01 | Wrong Unit of Measure (UOM) |
| ERR02 | Invalid / Missing Barcode (EAN) |
| ERR03 | Missing HSN / Tax Classification |
| ERR04 | Incorrect Storage Type |
| ERR05 | Duplicate Article Number |
| ERR06 | Invalid Merchandise Group |
| ERR07 | Missing Business Justification |
| ERR08 | Incorrect Plant / Cost Centre |
| ERR09 | Wrong Article Type / Category |
| ERR10 | Incomplete Line Items |
| ERR11 | Policy / Compliance Violation |
| ERR12 | Other (see notes) |

---

## 3. Module Flow Diagrams

### M1 — New Article Creation (ART-YYYY-NNNNN)
\`\`\`
[Form Input] → [MaterialReference Auto-populate] → [SAP Field Validation]
    → [Request Created: ART-XXXX] → [4-Level Approval]
    → [L4 Approves] → [compileSapPayload()] → [StagingProductPayload]
    → [CPI iFlow POST] → [SAP MM41 Material Master Created]
\`\`\`

**Line Items:** MATNR (max 40), MAKTX (max 40, req), MTART, MEINS, EAN11 (numeric max 18), MATKL (max 9), WERKS/LGORT (XXXX/YYYY), LGTYP, MWST, Brand

### M2 — Article Amendment (MDC-YYYY-NNNNN)
\`\`\`
[Enter Article No.] → [Fetch Current Values from MaterialReference]
    → [Enter Requested Values (Desc/UOM/Brand + Reason)]
    → [Submit MDC-XXXX] → [4-Level Approval] → [SAP MM42 Change]
\`\`\`

### M3 — Article Block / Freeze (BLK-YYYY-NNNNN)
\`\`\`
[Enter Article No.] → [Auto-fill Description + Brand]
    → [Select Block Type: 01/02/03/04]
    → [Enter Plant + Storage Location]
    → [Submit BLK-XXXX] → [4-Level Approval] → [SAP MM06 Block Flag]
\`\`\`

Block Types: 01=Procurement | 02=Task/Distribution | 03=Inventory/Scrap | 04=Total Block

### M4 — Movement Posting (MVG-YYYY-NNNNN)
\`\`\`
[Select Subtype] ──┬──► MVT 551 Scrap: Article, Batch, Qty, UOM, SLoc, SType, Reason
                   ├──► MVT 201 Cost Centre: Cost Centre, GL Acct, Article, Qty, Amount, Brand
                   ├──► MVT 101 FG Receipt: Process Order, Article, Qty, UOM, SLoc, Prod Date
                   └──► MVT 122 Goods Return: PO No., Article, Batch, Qty, UOM, SLoc, Reason

[Submit MVG-XXXX] → [4-Level Approval] → [SAP MIGO Posting via CPI]
\`\`\`

### M5 — Price Update (PRC-YYYY-NNNNN)
\`\`\`
[Store/HO User] → [Optional: HO Scope Selector (store/all/group/specific)]
    → [Grid: Article, Current Cost, Proposed Cost, Current RSP, Proposed RSP, Reason]
    → [Submit PRC-XXXX]
    → [SM Review] → [HO L1 Review] → [HO L2 Review] → [Approved → SAP VK11]

Reversal: Approved requests can be reversed via a linked reversal request.
\`\`\`

### M6 — Promotion Creation (PRO-YYYY-NNNNN)
\`\`\`
[Header: Title, Start/End Date, Platform]
    → [Optional XLSX Upload for bulk line items]
    → [Grid: Article, Normal RSP, Promo RSP, Discount %, Promo Type]
    → [Submit PRO-XXXX]
    → [L1 Review] → [L2 Review] → [L3 Review] → [Approved → SAP Pricing]
\`\`\`

### M7 — ECom Price Update (ECP-YYYY-NNNNN)
\`\`\`
[Grid: Article, Current Price, Proposed Price, Platform, Reason]
    → [Submit ECP-XXXX]
    → [L1 Review] → [L2 Review] → [Approved → ECom Platform Update]
\`\`\`

### M8 — ECom Promotion (EPR-YYYY-NNNNN)
\`\`\`
[Grid: Article, Normal Price, Promo Price, Discount % (auto-calc), Promo Type, Platform]
    → [Submit EPR-XXXX]
    → [L1 Review] → [L2 Review] → [Approved → ECom Promotion Update]
\`\`\`

---

## 4. Data Flow

\`\`\`
[User Input / XLSX / MaterialReference Lookup]
    ──(SAP Field Validation: MATNR/WERKS/LGORT/MEINS/EAN11/MATKL)──►
[Entity Store: Request / PriceUpdateRequest / EcomPriceRequest / ...]
    ──(on L4 Approval)──►
[compileSapPayload() → API_PRODUCT_SRV OData V2 JSON → StagingProductPayload]
    ──(CpiConfig + CpiIflowMapping)──►
[HTTP POST → SAP CPI Tenant]
    ──(iFlow)──►
[SAP S/4HANA: MM41/MM42/MM06/MIGO/VK11]
\`\`\`

---

## 5. Entity Relationship Overview

| Entity | Relates To | Purpose |
|--------|-----------|---------|
| Request | ApprovalStep, StagingProductPayload | Core MDM (M1–M4) |
| ApprovalStep | Request.id | Immutable audit (M1–M4) |
| PriceUpdateRequest | PriceApprovalStep | M5 |
| PromotionRequest | PriceApprovalStep | M6 |
| EcomPriceRequest | PriceApprovalStep | M7 |
| EcomPromotionRequest | PriceApprovalStep | M8 |
| PriceApprovalStep | Any price/promo | Unified audit M5–M8 |
| StagingProductPayload | Request.id | Compiled SAP payload |
| CpiConfig | CpiIflowMapping, CpiDispatchLog | CPI credentials |
| CpiIflowMapping | CpiConfig.id | Module → iFlow mapping |
| CpiDispatchLog | CpiConfig, Request | Dispatch audit + retry |
| MaterialReference | All modules | Article master lookup |
| StoreApprovalRoute | Request | Plant → approver chain |
| StoreGroup | PriceUpdateRequest | Named plant groups |
| PlantLocation | — | Plant/SLoc master |
| Brand | MaterialReference | Brand dropdown |
| MerchandiseGroup | MaterialReference | Merch group dropdown |
| ArticleMasterFile | MaterialReference | XLSX import audit |

---

## 6. CPI Integration Flow

\`\`\`
[L4 Approval] → [compileSapPayload()] → [StagingProductPayload: status=staged]
    → [CpiConfig: get OAuth2 token]
    → [CpiIflowMapping: resolve module → endpoint URL]
    → [HTTP POST payload to SAP CPI]
    ├──► SUCCESS: CpiDispatchLog status=success
    └──► FAILURE: CpiDispatchLog status=failed, retry_count++ → Admin retries
\`\`\`

---

## 7. Audit Trail Architecture

**ApprovalStep fields (M1–M4):**
request_id, level (0–4), action (approved/rejected/sent_back), actor_name, actor_email, actor_role, notes (mandatory on reject), rejection_code (ERR01–ERR12, mandatory on reject), timestamp

**PriceApprovalStep fields (M5–M8):**
Same as above + request_type (price/promotion)

**Immutability Rule:** No ApprovalStep record may ever be edited or deleted.

---

## 8. Executive Summary

**GAKAAR** is a purpose-built SAP IS-R Article Master Data Management portal for a 90+ store retail chain, replacing all informal (email/Excel) processes with a structured, audited, role-gated workflow system.

### Key Metrics
- **8** Request Modules (M1–M8)
- **4** Max Approval Levels
- **12** SAP Rejection Codes (ERR01–ERR12)
- **18** Database Entities
- **90+** Stores Supported
- **100%** Audit Coverage (immutable ApprovalStep records)
- **48h** SLA Warning Threshold
- **0** Untracked SAP Changes after go-live

### Module Reference
| Code | Prefix | Name | SAP Tx | Approval Levels |
|------|--------|------|--------|----------------|
| M1 | ART | New Article Creation | MM41 | 4 |
| M2 | MDC | Article Amendment | MM42 | 4 |
| M3 | BLK | Article Block | MM06 | 4 |
| M4 | MVG | Movement Posting | MIGO | 4 |
| M5 | PRC | Price Update | VK11 | 3 |
| M6 | PRO | Promotion | VK11 | 3 |
| M7 | ECP | ECom Price Update | ECom | 2 |
| M8 | EPR | ECom Promotion | ECom | 2 |

### Key Business Rules
1. Rejection requires BOTH ERR code AND mandatory free-text notes.
2. SAP payload compiled ONLY on L4 approval.
3. Every workflow action creates a permanent, immutable audit record.
4. Admin can approve at any level.
5. Requestors cannot approve their own requests.
6. Approved/rejected requests are frozen (read-only).
7. Resubmission increments version counter.
8. SLA clock starts at submitted_at; 48h threshold highlighted in red.
9. Only one CPI config active at a time.
10. Store groups allow HO users to scope price/promo changes.

### Technology Stack
React 18 | Vite | Tailwind CSS | shadcn/ui | TanStack Query v5 | React Router v6 | Recharts | date-fns | Lucide React | Base44 BaaS | SAP CPI | SAP S/4HANA IS-R

---
*GAKAAR Flow Document v1.0 — June 2026 — Internal Confidential*
`;
}