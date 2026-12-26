import React from "react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Trash2, Copy, Plus, AlertTriangle } from "lucide-react";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  ARTICLE_CATEGORIES,
  ARTICLE_TYPES,
  UOM_OPTIONS,
  PROCUREMENT_TYPES,
  TAX_CLASSIFICATIONS,
} from "@/lib/constants";
import { isRowIncomplete, enforceFieldConstraints, SAP_FIELD_RULES } from "@/lib/sapValidation";

const EMPTY_ROW = {
  description: "",
  article_category: "",
  article_type: "",
  uom: "",
  merchandise_group: "",
  brand: "",
  plant: "",
  storage_type: "",
  storage_location: "",
  procurement_type: "",
  ean: "",
  hsn_code: "",
  tax_classification: "",
  shelf_life_total: "",
  shelf_life_remaining: "",
};

export default function NewArticleGrid({ rows, onChange, brands = [], merchGroups = [], plants = [], storageLocs = [], storageTypes = [], readOnly = false }) {
  const updateRow = (idx, field, value) => {
    const constrained = enforceFieldConstraints(field, value);
    const updated = [...rows];
    updated[idx] = { ...updated[idx], [field]: constrained };
    onChange(updated);
  };

  const addRow = () => onChange([...rows, { ...EMPTY_ROW }]);
  const duplicateRow = (idx) => {
    const newRows = [...rows];
    newRows.splice(idx + 1, 0, { ...rows[idx] });
    onChange(newRows);
  };
  const removeRow = (idx) => {
    if (rows.length <= 1) return;
    onChange(rows.filter((_, i) => i !== idx));
  };

  // Build dropdown options from admin master data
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

  const CellSelect = ({ value, onValueChange, options, placeholder }) => (
    <Select value={value || ""} onValueChange={onValueChange} disabled={readOnly}>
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

  const CellInput = ({ value, onChange: onInputChange, placeholder, type = "text", maxLen, field }) => {
    const rule = field ? SAP_FIELD_RULES[field] : null;
    const tooLong = rule?.maxLength && (value || "").length > rule.maxLength;
    return (
      <Input
        type={type}
        value={value || ""}
        onChange={(e) => onInputChange(e.target.value)}
        placeholder={placeholder}
        disabled={readOnly}
        maxLength={rule?.maxLength || maxLen}
        className={`h-8 text-xs border-0 bg-transparent shadow-none focus:ring-1 focus:ring-primary/30 rounded-none ${tooLong ? "text-red-600" : ""}`}
      />
    );
  };

  return (
    <TooltipProvider delayDuration={0}>
      <div className="border rounded-lg overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-xs" style={{ minWidth: "1700px" }}>
            <thead>
              <tr className="bg-muted/60 border-b">
                <th className="px-2 py-2 text-left font-semibold text-muted-foreground w-8">#</th>
                <th className="px-2 py-2 text-left font-semibold text-muted-foreground w-5"></th>
                <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[160px]">
                  Description <span className="text-red-400">*</span>
                  <span className="text-[9px] font-normal text-muted-foreground ml-1">max 40</span>
                </th>
                <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[130px]">Art. Category</th>
                <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[140px]">Art. Type</th>
                <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[90px]">
                  UOM <span className="text-red-400">*</span>
                </th>
                <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[140px]">
                  Merch. Group
                  <span className="text-[9px] font-normal text-muted-foreground ml-1">MATKL max9</span>
                </th>
                <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[110px]">Brand</th>
                <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[110px]">
                  Plant <span className="text-red-400">*</span>
                  <span className="text-[9px] font-normal text-muted-foreground ml-1">WERKS</span>
                </th>
                <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[110px]">
                  Stor. Loc.
                  <span className="text-[9px] font-normal text-muted-foreground ml-1">LGORT</span>
                </th>
                <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[110px]">
                  Storage Type
                  <span className="text-[9px] font-normal text-muted-foreground ml-1">LGTYP</span>
                </th>
                <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[120px]">Procurement</th>
                <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[140px]">
                  EAN / Barcode
                  <span className="text-[9px] font-normal text-muted-foreground ml-1">EAN11 numeric</span>
                </th>
                <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[90px]">HSN Code</th>
                <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[100px]">Tax Class.</th>
                <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[60px]">Shelf Tot.</th>
                <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[60px]">Shelf Rem.</th>
                {!readOnly && <th className="px-2 py-2 text-left font-semibold text-muted-foreground w-16">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => {
                const incomplete = isRowIncomplete(row, "new_article");
                const hasContent = Object.values(row).some((v) => v !== "" && v !== null && v !== undefined);
                const showAmber = hasContent && incomplete && !readOnly;

                return (
                  <tr key={idx} className={`border-b transition-colors ${showAmber ? "bg-amber-50/70" : "hover:bg-muted/10"}`}>
                    <td className="px-2 py-0.5 text-muted-foreground font-mono">{idx + 1}</td>
                    <td className="px-1 py-0.5">
                      {showAmber && (
                        <Tooltip>
                          <TooltipTrigger>
                            <AlertTriangle className="w-3 h-3 text-amber-500" />
                          </TooltipTrigger>
                          <TooltipContent className="text-xs">Description, UOM and Plant are required</TooltipContent>
                        </Tooltip>
                      )}
                    </td>
                    <td className="px-0 py-0 border-r">
                      <CellInput value={row.description} onChange={(v) => updateRow(idx, "description", v)} placeholder="Article description..." field="description" />
                    </td>
                    <td className="px-0 py-0 border-r">
                      <CellSelect value={row.article_category} onValueChange={(v) => updateRow(idx, "article_category", v)} options={ARTICLE_CATEGORIES} placeholder="Category..." />
                    </td>
                    <td className="px-0 py-0 border-r">
                      <CellSelect value={row.article_type} onValueChange={(v) => updateRow(idx, "article_type", v)} options={ARTICLE_TYPES} placeholder="Type..." />
                    </td>
                    <td className="px-0 py-0 border-r">
                      <CellSelect value={row.uom} onValueChange={(v) => updateRow(idx, "uom", v)} options={UOM_OPTIONS} placeholder="UOM" />
                    </td>
                    <td className="px-0 py-0 border-r">
                      <CellSelect
                        value={row.merchandise_group}
                        onValueChange={(v) => updateRow(idx, "merchandise_group", v)}
                        options={merchGroups.map((g) => ({ value: g.code, label: `${g.code} — ${g.name}` }))}
                        placeholder="Merch. group..."
                      />
                    </td>
                    <td className="px-0 py-0 border-r">
                      <CellSelect
                        value={row.brand}
                        onValueChange={(v) => updateRow(idx, "brand", v)}
                        options={brands.map((b) => ({ value: b.name, label: b.name }))}
                        placeholder="Brand"
                      />
                    </td>
                    <td className="px-0 py-0 border-r">
                      <CellSelect value={row.plant} onValueChange={(v) => updateRow(idx, "plant", v)} options={plantOpts} placeholder="Plant" />
                    </td>
                    <td className="px-0 py-0 border-r">
                      <CellSelect value={row.storage_location} onValueChange={(v) => updateRow(idx, "storage_location", v)} options={slocOpts} placeholder="SLoc" />
                    </td>
                    <td className="px-0 py-0 border-r">
                      <CellSelect value={row.storage_type} onValueChange={(v) => updateRow(idx, "storage_type", v)} options={stypeOpts} placeholder="Type" />
                    </td>
                    <td className="px-0 py-0 border-r">
                      <CellSelect value={row.procurement_type} onValueChange={(v) => updateRow(idx, "procurement_type", v)} options={PROCUREMENT_TYPES} placeholder="Proc." />
                    </td>
                    <td className="px-0 py-0 border-r">
                      <CellInput
                        value={row.ean}
                        onChange={(v) => updateRow(idx, "ean", v.replace(/\D/g, ""))}
                        placeholder="Numeric only..."
                        field="ean"
                      />
                    </td>
                    <td className="px-0 py-0 border-r">
                      <CellInput value={row.hsn_code} onChange={(v) => updateRow(idx, "hsn_code", v)} placeholder="HSN..." maxLen={10} />
                    </td>
                    <td className="px-0 py-0 border-r">
                      <CellSelect value={row.tax_classification} onValueChange={(v) => updateRow(idx, "tax_classification", v)} options={TAX_CLASSIFICATIONS} placeholder="Tax" />
                    </td>
                    <td className="px-0 py-0 border-r">
                      <CellInput value={row.shelf_life_total} onChange={(v) => updateRow(idx, "shelf_life_total", v)} placeholder="Days" type="number" />
                    </td>
                    <td className="px-0 py-0 border-r">
                      <CellInput value={row.shelf_life_remaining} onChange={(v) => updateRow(idx, "shelf_life_remaining", v)} placeholder="Days" type="number" />
                    </td>
                    {!readOnly && (
                      <td className="px-1 py-0">
                        <div className="flex items-center gap-0.5">
                          <button onClick={() => duplicateRow(idx)} className="p-1 hover:bg-muted rounded" title="Duplicate">
                            <Copy className="w-3 h-3 text-muted-foreground" />
                          </button>
                          <button onClick={() => removeRow(idx)} className="p-1 hover:bg-red-50 rounded" title="Remove">
                            <Trash2 className="w-3 h-3 text-red-400" />
                          </button>
                        </div>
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
            <Button variant="ghost" size="sm" onClick={addRow} className="gap-1 text-xs">
              <Plus className="w-3 h-3" /> Add Row
            </Button>
            <span className="text-[10px] text-muted-foreground">
              Amber rows = missing required fields (Description, UOM, Plant). EAN must be numeric only. Max lengths enforced per SAP ABAP dictionary.
            </span>
          </div>
        )}
      </div>
    </TooltipProvider>
  );
}