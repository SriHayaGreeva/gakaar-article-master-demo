import React from "react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Trash2, Plus, Search, AlertTriangle } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { BLOCK_TYPES } from "@/lib/constants";
import { isRowIncomplete, enforceFieldConstraints } from "@/lib/sapValidation";

const EMPTY_ROW = {
  article_number: "",
  description: "",
  plant: "",
  storage_location: "",
  block_type: "",
  brand: "",
  storage_type: "",
  effective_date: "",
};

export default function BlockArticleGrid({ rows, onChange, materialRefs = [], plants = [], storageLocs = [], storageTypes = [], brands = [], readOnly = false }) {
  const updateRow = (idx, field, value) => {
    const constrained = enforceFieldConstraints(field, value);
    const updated = [...rows];
    updated[idx] = { ...updated[idx], [field]: constrained };

    if (field === "article_number" && value) {
      const ref = materialRefs.find((m) => m.article_number === value);
      if (ref) {
        updated[idx].description = ref.description || "";
        updated[idx].brand = ref.brand || "";
      }
    }

    onChange(updated);
  };

  const addRow = () => onChange([...rows, { ...EMPTY_ROW }]);
  const removeRow = (idx) => {
    if (rows.length <= 1) return;
    onChange(rows.filter((_, i) => i !== idx));
  };

  const plantOpts = plants.length
    ? plants.map((p) => ({ value: p.code, label: `${p.code} — ${p.name}` }))
    : [{ value: "DC01", label: "DC01" }, { value: "WZ01", label: "WZ01" }];

  const slocOpts = storageLocs.length
    ? storageLocs.map((s) => ({ value: s.code, label: `${s.code} — ${s.name}` }))
    : [{ value: "0001", label: "0001" }, { value: "0002", label: "0002" }];

  const stypeOpts = storageTypes.length
    ? storageTypes.map((s) => ({ value: s.code, label: `${s.code} — ${s.name}` }))
    : [
        { value: "001", label: "001 — High-Rack" },
        { value: "002", label: "002 — Cold Storage" },
        { value: "003", label: "003 — Fast-Mover" },
        { value: "004", label: "004 — Bulk" },
        { value: "005", label: "005 — Hazardous" },
      ];

  const CellInput = ({ value, onChange: onInputChange, placeholder, disabled: d = false, type = "text", maxLen }) => (
    <Input type={type} value={value || ""} onChange={(e) => onInputChange(e.target.value)} placeholder={placeholder}
      disabled={readOnly || d} maxLength={maxLen}
      className={`h-8 text-xs border-0 shadow-none focus:ring-1 focus:ring-primary/30 rounded-none ${d ? "bg-muted/30 text-muted-foreground" : "bg-transparent"}`} />
  );

  const CellSelect = ({ value, onValueChange, options, placeholder }) => (
    <Select value={value || ""} onValueChange={onValueChange} disabled={readOnly}>
      <SelectTrigger className="h-8 text-xs border-0 bg-transparent shadow-none focus:ring-1 focus:ring-primary/30 rounded-none">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>{options.map((o) => (<SelectItem key={o.value} value={o.value} className="text-xs">{o.label}</SelectItem>))}</SelectContent>
    </Select>
  );

  return (
    <TooltipProvider delayDuration={0}>
      <div className="border rounded-lg overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-xs" style={{ minWidth: "1100px" }}>
            <thead>
              <tr className="bg-muted/60 border-b">
                <th className="px-2 py-2 text-left font-semibold text-muted-foreground w-8">#</th>
                <th className="px-2 py-2 text-left font-semibold text-muted-foreground w-5"></th>
                <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[120px]">
                  Article No. <span className="text-red-400">*</span>
                  <span className="text-[9px] font-normal ml-1">MATNR</span>
                </th>
                <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[180px]">Description</th>
                <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[120px]">
                  Plant <span className="text-red-400">*</span>
                  <span className="text-[9px] font-normal ml-1">WERKS</span>
                </th>
                <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[110px]">
                  Stor. Loc. <span className="text-[9px] font-normal">LGORT</span>
                </th>
                <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[210px]">
                  Block Type <span className="text-red-400">*</span>
                </th>
                <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[110px]">Brand</th>
                <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[110px]">
                  Storage Type <span className="text-[9px] font-normal">LGTYP</span>
                </th>
                <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[110px]">Effective Date</th>
                {!readOnly && <th className="px-2 py-2 w-10"></th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => {
                const incomplete = isRowIncomplete(row, "block_article");
                const hasContent = !!row.article_number;
                const showAmber = hasContent && incomplete && !readOnly;

                return (
                  <tr key={idx} className={`border-b transition-colors ${showAmber ? "bg-amber-50/70" : "hover:bg-muted/10"}`}>
                    <td className="px-2 py-0.5 text-muted-foreground font-mono">{idx + 1}</td>
                    <td className="px-1 py-0.5">
                      {showAmber && (
                        <Tooltip>
                          <TooltipTrigger><AlertTriangle className="w-3 h-3 text-amber-500" /></TooltipTrigger>
                          <TooltipContent className="text-xs">Article No., Plant and Block Type are required</TooltipContent>
                        </Tooltip>
                      )}
                    </td>
                    <td className="px-0 py-0 border-r">
                      <div className="relative">
                        <CellInput value={row.article_number} onChange={(v) => updateRow(idx, "article_number", v.replace(/[^A-Za-z0-9\-_.]/g, ""))} placeholder="Art. No." maxLen={40} />
                        <Search className="absolute right-1.5 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground/50" />
                      </div>
                    </td>
                    <td className="px-0 py-0 border-r bg-muted/10"><CellInput value={row.description} onChange={() => {}} disabled placeholder="—" /></td>
                    <td className="px-0 py-0 border-r">
                      <CellSelect value={row.plant} onValueChange={(v) => updateRow(idx, "plant", v)} options={plantOpts} placeholder="Plant" />
                    </td>
                    <td className="px-0 py-0 border-r">
                      <CellSelect value={row.storage_location} onValueChange={(v) => updateRow(idx, "storage_location", v)} options={slocOpts} placeholder="SLoc" />
                    </td>
                    <td className="px-0 py-0 border-r">
                      <CellSelect value={row.block_type} onValueChange={(v) => updateRow(idx, "block_type", v)} options={BLOCK_TYPES} placeholder="Block type..." />
                    </td>
                    <td className="px-0 py-0 border-r bg-muted/10">
                      <CellInput value={row.brand} onChange={() => {}} disabled placeholder="—" />
                    </td>
                    <td className="px-0 py-0 border-r">
                      <CellSelect value={row.storage_type} onValueChange={(v) => updateRow(idx, "storage_type", v)} options={stypeOpts} placeholder="Type" />
                    </td>
                    <td className="px-0 py-0 border-r">
                      <CellInput value={row.effective_date} onChange={(v) => updateRow(idx, "effective_date", v)} placeholder="YYYY-MM-DD" type="date" />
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
            <span className="text-[10px] text-muted-foreground">Amber = missing required fields. Plant/SLoc/Storage Type from admin master data only.</span>
          </div>
        )}
      </div>
    </TooltipProvider>
  );
}