import React from "react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Trash2, Plus, Search, AlertTriangle } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { UOM_OPTIONS } from "@/lib/constants";
import { isRowIncomplete, enforceFieldConstraints } from "@/lib/sapValidation";

const EMPTY_ROW = {
  article_number: "",
  current_description: "",
  requested_description: "",
  current_uom: "",
  requested_uom: "",
  current_ean: "",
  requested_ean: "",
  current_brand: "",
  requested_brand: "",
  current_storage_type: "",
  requested_storage_type: "",
};

export default function AmendArticleGrid({ rows, onChange, brands = [], storageTypes = [], materialRefs = [], readOnly = false }) {
  const updateRow = (idx, field, value) => {
    const constrained = enforceFieldConstraints(field, value);
    const updated = [...rows];
    updated[idx] = { ...updated[idx], [field]: constrained };

    if (field === "article_number" && value) {
      const ref = materialRefs.find((m) => m.article_number === value);
      if (ref) {
        updated[idx].current_description = ref.description || "";
        updated[idx].current_uom = ref.uom || "";
        updated[idx].current_ean = ref.barcode || "";
        updated[idx].current_brand = ref.brand || "";
        updated[idx].current_storage_type = ref.storage_type || "";
      }
    }

    onChange(updated);
  };

  const addRow = () => onChange([...rows, { ...EMPTY_ROW }]);
  const removeRow = (idx) => {
    if (rows.length <= 1) return;
    onChange(rows.filter((_, i) => i !== idx));
  };

  const stypeOpts = storageTypes.length
    ? storageTypes.map((s) => ({ value: s.code, label: `${s.code} — ${s.name}` }))
    : [
        { value: "001", label: "001 — High-Rack" },
        { value: "002", label: "002 — Cold Storage" },
        { value: "003", label: "003 — Fast-Mover" },
        { value: "004", label: "004 — Bulk" },
        { value: "005", label: "005 — Hazardous" },
      ];

  const CellInput = ({ value, onChange: onInputChange, placeholder, disabled: cellDisabled = false, maxLen }) => (
    <Input
      value={value || ""}
      onChange={(e) => onInputChange(e.target.value)}
      placeholder={placeholder}
      disabled={readOnly || cellDisabled}
      maxLength={maxLen}
      className={`h-8 text-xs border-0 shadow-none focus:ring-1 focus:ring-primary/30 rounded-none ${cellDisabled ? "bg-muted/30 text-muted-foreground" : "bg-transparent"}`}
    />
  );

  const CellSelect = ({ value, onValueChange, options, placeholder, disabled: cellDisabled = false }) => (
    <Select value={value || ""} onValueChange={onValueChange} disabled={readOnly || cellDisabled}>
      <SelectTrigger className="h-8 text-xs border-0 bg-transparent shadow-none focus:ring-1 focus:ring-primary/30 rounded-none">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value} className="text-xs">{o.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  return (
    <TooltipProvider delayDuration={0}>
      <div className="border rounded-lg overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-xs" style={{ minWidth: "1500px" }}>
            <thead>
              <tr className="bg-muted/60 border-b">
                <th className="px-2 py-2 text-left font-semibold text-muted-foreground w-8">#</th>
                <th className="px-2 py-2 text-left font-semibold text-muted-foreground w-5"></th>
                <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[120px]">
                  Article No. <span className="text-red-400">*</span>
                  <span className="text-[9px] font-normal ml-1">MATNR</span>
                </th>
                <th colSpan={2} className="px-2 py-2 text-center font-semibold text-muted-foreground border-l border-r bg-blue-50/50">Description</th>
                <th colSpan={2} className="px-2 py-2 text-center font-semibold text-muted-foreground border-r bg-blue-50/50">UOM</th>
                <th colSpan={2} className="px-2 py-2 text-center font-semibold text-muted-foreground border-r bg-blue-50/50">EAN / Barcode</th>
                <th colSpan={2} className="px-2 py-2 text-center font-semibold text-muted-foreground border-r bg-blue-50/50">Brand</th>
                <th colSpan={2} className="px-2 py-2 text-center font-semibold text-muted-foreground bg-blue-50/50">Storage Type</th>
                {!readOnly && <th className="px-2 py-2 w-10"></th>}
              </tr>
              <tr className="bg-muted/30 border-b text-[10px]">
                <th></th><th></th><th></th>
                <th className="px-2 py-1 text-left text-muted-foreground border-l bg-slate-100/60 italic">Current (MARA)</th>
                <th className="px-2 py-1 text-left text-muted-foreground border-r font-semibold">Requested</th>
                <th className="px-2 py-1 text-left text-muted-foreground bg-slate-100/60 italic">Current</th>
                <th className="px-2 py-1 text-left text-muted-foreground border-r font-semibold">Requested</th>
                <th className="px-2 py-1 text-left text-muted-foreground bg-slate-100/60 italic">Current</th>
                <th className="px-2 py-1 text-left text-muted-foreground border-r font-semibold">Requested</th>
                <th className="px-2 py-1 text-left text-muted-foreground bg-slate-100/60 italic">Current</th>
                <th className="px-2 py-1 text-left text-muted-foreground border-r font-semibold">Requested</th>
                <th className="px-2 py-1 text-left text-muted-foreground bg-slate-100/60 italic">Current</th>
                <th className="px-2 py-1 text-left text-muted-foreground font-semibold">Requested</th>
                {!readOnly && <th></th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => {
                const incomplete = isRowIncomplete(row, "amend_article");
                const hasContent = !!row.article_number;
                const showAmber = hasContent && incomplete && !readOnly;

                return (
                  <tr key={idx} className={`border-b transition-colors ${showAmber ? "bg-amber-50/70" : "hover:bg-muted/10"}`}>
                    <td className="px-2 py-0.5 text-muted-foreground font-mono">{idx + 1}</td>
                    <td className="px-1 py-0.5">
                      {showAmber && (
                        <Tooltip>
                          <TooltipTrigger><AlertTriangle className="w-3 h-3 text-amber-500" /></TooltipTrigger>
                          <TooltipContent className="text-xs">Article Number is required</TooltipContent>
                        </Tooltip>
                      )}
                    </td>
                    <td className="px-0 py-0 border-r">
                      <div className="relative">
                        <CellInput value={row.article_number} onChange={(v) => updateRow(idx, "article_number", v.replace(/[^A-Za-z0-9\-_.]/g, ""))} placeholder="Art. No. (MATNR)" maxLen={40} />
                        <Search className="absolute right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground/50" />
                      </div>
                    </td>
                    {/* Description */}
                    <td className="px-0 py-0 border-l bg-slate-50/80"><CellInput value={row.current_description} onChange={() => {}} disabled placeholder="—" /></td>
                    <td className="px-0 py-0 border-r"><CellInput value={row.requested_description} onChange={(v) => updateRow(idx, "requested_description", v)} placeholder="New desc..." maxLen={40} /></td>
                    {/* UOM */}
                    <td className="px-0 py-0 bg-slate-50/80"><CellInput value={row.current_uom} onChange={() => {}} disabled placeholder="—" /></td>
                    <td className="px-0 py-0 border-r"><CellSelect value={row.requested_uom} onValueChange={(v) => updateRow(idx, "requested_uom", v)} options={UOM_OPTIONS} placeholder="UOM" /></td>
                    {/* EAN */}
                    <td className="px-0 py-0 bg-slate-50/80"><CellInput value={row.current_ean} onChange={() => {}} disabled placeholder="—" /></td>
                    <td className="px-0 py-0 border-r"><CellInput value={row.requested_ean} onChange={(v) => updateRow(idx, "requested_ean", v.replace(/\D/g, ""))} placeholder="Numeric only..." maxLen={18} /></td>
                    {/* Brand */}
                    <td className="px-0 py-0 bg-slate-50/80"><CellInput value={row.current_brand} onChange={() => {}} disabled placeholder="—" /></td>
                    <td className="px-0 py-0 border-r">
                      <CellSelect value={row.requested_brand} onValueChange={(v) => updateRow(idx, "requested_brand", v)} options={brands.map((b) => ({ value: b.name, label: b.name }))} placeholder="Brand" />
                    </td>
                    {/* Storage Type */}
                    <td className="px-0 py-0 bg-slate-50/80"><CellInput value={row.current_storage_type} onChange={() => {}} disabled placeholder="—" /></td>
                    <td className="px-0 py-0">
                      <CellSelect value={row.requested_storage_type} onValueChange={(v) => updateRow(idx, "requested_storage_type", v)} options={stypeOpts} placeholder="Type" />
                    </td>
                    {!readOnly && (
                      <td className="px-1 py-0">
                        <button onClick={() => removeRow(idx)} className="p-1 hover:bg-red-50 rounded"><Trash2 className="w-3 h-3 text-red-400" /></button>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!readOnly && (
          <div className="p-2 bg-muted/20 border-t flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={addRow} className="gap-1 text-xs"><Plus className="w-3 h-3" /> Add Row</Button>
            <span className="text-[10px] text-muted-foreground">Grey columns = current MARA/MARC values (read-only). Enter Article No. to auto-populate.</span>
          </div>
        )}
      </div>
    </TooltipProvider>
  );
}