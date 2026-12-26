import React from "react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Trash2, Plus } from "lucide-react";
import { UOM_OPTIONS, PLANT_OPTIONS, STORAGE_TYPES, SCRAP_REASONS } from "@/lib/constants";

const SCRAP_EMPTY = { article_number: "", batch_number: "", quantity: "", uom: "", storage_location: "", storage_type: "", reason_code: "" };
const COST_EMPTY = { cost_center: "", gl_account: "", article_number: "", quantity: "", uom: "", amount: "", brand: "", narration: "" };
const FG_EMPTY = { process_order: "", article_number: "", quantity: "", uom: "", storage_location: "", storage_type: "", production_date: "" };
const GRV_EMPTY = { po_number: "", article_number: "", batch_number: "", quantity: "", uom: "", storage_location: "", storage_type: "", return_reason: "" };

export function getEmptyMovementRows(subtype, count = 10) {
  const tpl = subtype === "scrap_551" ? SCRAP_EMPTY : subtype === "cost_center_201" ? COST_EMPTY : subtype === "fg_receipt_101" ? FG_EMPTY : GRV_EMPTY;
  return Array.from({ length: count }, () => ({ ...tpl }));
}

export default function MovementGrid({ subtype, rows, onChange, brands = [], readOnly = false }) {
  const updateRow = (idx, field, value) => {
    const updated = [...rows];
    updated[idx] = { ...updated[idx], [field]: value };
    onChange(updated);
  };

  const addRow = () => {
    const tpl = subtype === "scrap_551" ? SCRAP_EMPTY : subtype === "cost_center_201" ? COST_EMPTY : subtype === "fg_receipt_101" ? FG_EMPTY : GRV_EMPTY;
    onChange([...rows, { ...tpl }]);
  };

  const removeRow = (idx) => {
    if (rows.length <= 1) return;
    onChange(rows.filter((_, i) => i !== idx));
  };

  const CellInput = ({ value, onChange: onInputChange, placeholder, type = "text", disabled: d = false }) => (
    <Input type={type} value={value || ""} onChange={(e) => onInputChange(e.target.value)} placeholder={placeholder} disabled={readOnly || d}
      className="h-8 text-xs border-0 bg-transparent shadow-none focus:ring-1 focus:ring-primary/30 rounded-none" />
  );

  const CellSelect = ({ value, onValueChange, options, placeholder }) => (
    <Select value={value || ""} onValueChange={onValueChange} disabled={readOnly}>
      <SelectTrigger className="h-8 text-xs border-0 bg-transparent shadow-none focus:ring-1 focus:ring-primary/30 rounded-none">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>{options.map((o) => (<SelectItem key={o.value} value={o.value} className="text-xs">{o.label}</SelectItem>))}</SelectContent>
    </Select>
  );

  const renderScrap = () => (
    <table className="w-full text-xs" style={{ minWidth: "1000px" }}>
      <thead>
        <tr className="bg-muted/60 border-b">
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground w-8">#</th>
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[110px]">Article No.</th>
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[100px]">Batch No.</th>
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[80px]">Qty</th>
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[80px]">UOM</th>
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[110px]">Storage Loc.</th>
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[110px]">Storage Type</th>
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[130px]">Reason Code</th>
          {!readOnly && <th className="px-2 py-2 w-10"></th>}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, idx) => (
          <tr key={idx} className="border-b hover:bg-muted/10">
            <td className="px-2 py-0.5 text-muted-foreground font-mono">{idx + 1}</td>
            <td className="px-0 py-0 border-r"><CellInput value={row.article_number} onChange={(v) => updateRow(idx, "article_number", v)} placeholder="Art. No." /></td>
            <td className="px-0 py-0 border-r"><CellInput value={row.batch_number} onChange={(v) => updateRow(idx, "batch_number", v)} placeholder="Optional" /></td>
            <td className="px-0 py-0 border-r"><CellInput value={row.quantity} onChange={(v) => updateRow(idx, "quantity", v)} placeholder="Qty" type="number" /></td>
            <td className="px-0 py-0 border-r"><CellSelect value={row.uom} onValueChange={(v) => updateRow(idx, "uom", v)} options={UOM_OPTIONS} placeholder="UOM" /></td>
            <td className="px-0 py-0 border-r"><CellSelect value={row.storage_location} onValueChange={(v) => updateRow(idx, "storage_location", v)} options={PLANT_OPTIONS} placeholder="Loc." /></td>
            <td className="px-0 py-0 border-r"><CellSelect value={row.storage_type} onValueChange={(v) => updateRow(idx, "storage_type", v)} options={STORAGE_TYPES} placeholder="Type" /></td>
            <td className="px-0 py-0 border-r"><CellSelect value={row.reason_code} onValueChange={(v) => updateRow(idx, "reason_code", v)} options={SCRAP_REASONS} placeholder="Reason" /></td>
            {!readOnly && (<td className="px-1 py-0"><button onClick={() => removeRow(idx)} className="p-1 hover:bg-red-50 rounded"><Trash2 className="w-3 h-3 text-red-400" /></button></td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );

  const renderCostCenter = () => (
    <table className="w-full text-xs" style={{ minWidth: "1100px" }}>
      <thead>
        <tr className="bg-muted/60 border-b">
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground w-8">#</th>
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[100px]">Cost Center</th>
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[100px]">GL Account</th>
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[110px]">Article No.</th>
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[80px]">Qty</th>
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[80px]">UOM</th>
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[90px]">Amount</th>
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[100px]">Brand</th>
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[160px]">Narration</th>
          {!readOnly && <th className="px-2 py-2 w-10"></th>}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, idx) => (
          <tr key={idx} className="border-b hover:bg-muted/10">
            <td className="px-2 py-0.5 text-muted-foreground font-mono">{idx + 1}</td>
            <td className="px-0 py-0 border-r"><CellInput value={row.cost_center} onChange={(v) => updateRow(idx, "cost_center", v)} placeholder="CC Code" /></td>
            <td className="px-0 py-0 border-r"><CellInput value={row.gl_account} onChange={(v) => updateRow(idx, "gl_account", v)} placeholder="GL Acct" /></td>
            <td className="px-0 py-0 border-r"><CellInput value={row.article_number} onChange={(v) => updateRow(idx, "article_number", v)} placeholder="Art. No." /></td>
            <td className="px-0 py-0 border-r"><CellInput value={row.quantity} onChange={(v) => updateRow(idx, "quantity", v)} placeholder="Qty" type="number" /></td>
            <td className="px-0 py-0 border-r"><CellSelect value={row.uom} onValueChange={(v) => updateRow(idx, "uom", v)} options={UOM_OPTIONS} placeholder="UOM" /></td>
            <td className="px-0 py-0 border-r"><CellInput value={row.amount} onChange={(v) => updateRow(idx, "amount", v)} placeholder="0.00" type="number" /></td>
            <td className="px-0 py-0 border-r"><CellSelect value={row.brand} onValueChange={(v) => updateRow(idx, "brand", v)} options={brands.map((b) => ({ value: b.name, label: b.name }))} placeholder="Brand" /></td>
            <td className="px-0 py-0 border-r"><CellInput value={row.narration} onChange={(v) => updateRow(idx, "narration", v)} placeholder="Narration text..." /></td>
            {!readOnly && (<td className="px-1 py-0"><button onClick={() => removeRow(idx)} className="p-1 hover:bg-red-50 rounded"><Trash2 className="w-3 h-3 text-red-400" /></button></td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );

  const renderFGReceipt = () => (
    <table className="w-full text-xs" style={{ minWidth: "1000px" }}>
      <thead>
        <tr className="bg-muted/60 border-b">
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground w-8">#</th>
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[120px]">Process Order</th>
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[110px]">Article No. (FG)</th>
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[80px]">Qty</th>
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[80px]">UOM</th>
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[110px]">Storage Loc.</th>
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[110px]">Storage Type</th>
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[110px]">Prod. Date</th>
          {!readOnly && <th className="px-2 py-2 w-10"></th>}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, idx) => (
          <tr key={idx} className="border-b hover:bg-muted/10">
            <td className="px-2 py-0.5 text-muted-foreground font-mono">{idx + 1}</td>
            <td className="px-0 py-0 border-r"><CellInput value={row.process_order} onChange={(v) => updateRow(idx, "process_order", v)} placeholder="Order No." /></td>
            <td className="px-0 py-0 border-r"><CellInput value={row.article_number} onChange={(v) => updateRow(idx, "article_number", v)} placeholder="Art. No." /></td>
            <td className="px-0 py-0 border-r"><CellInput value={row.quantity} onChange={(v) => updateRow(idx, "quantity", v)} placeholder="Qty" type="number" /></td>
            <td className="px-0 py-0 border-r"><CellSelect value={row.uom} onValueChange={(v) => updateRow(idx, "uom", v)} options={UOM_OPTIONS} placeholder="UOM" /></td>
            <td className="px-0 py-0 border-r"><CellSelect value={row.storage_location} onValueChange={(v) => updateRow(idx, "storage_location", v)} options={PLANT_OPTIONS} placeholder="Loc." /></td>
            <td className="px-0 py-0 border-r"><CellSelect value={row.storage_type} onValueChange={(v) => updateRow(idx, "storage_type", v)} options={STORAGE_TYPES} placeholder="Type" /></td>
            <td className="px-0 py-0 border-r"><CellInput value={row.production_date} onChange={(v) => updateRow(idx, "production_date", v)} placeholder="YYYY-MM-DD" type="date" /></td>
            {!readOnly && (<td className="px-1 py-0"><button onClick={() => removeRow(idx)} className="p-1 hover:bg-red-50 rounded"><Trash2 className="w-3 h-3 text-red-400" /></button></td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );

  const renderGRV = () => (
    <table className="w-full text-xs" style={{ minWidth: "1050px" }}>
      <thead>
        <tr className="bg-muted/60 border-b">
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground w-8">#</th>
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[120px]">PO Number</th>
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[110px]">Article No.</th>
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[100px]">Batch No.</th>
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[80px]">Qty</th>
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[80px]">UOM</th>
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[110px]">Storage Loc.</th>
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[110px]">Storage Type</th>
          <th className="px-2 py-2 text-left font-semibold text-muted-foreground min-w-[140px]">Return Reason</th>
          {!readOnly && <th className="px-2 py-2 w-10"></th>}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, idx) => (
          <tr key={idx} className="border-b hover:bg-muted/10">
            <td className="px-2 py-0.5 text-muted-foreground font-mono">{idx + 1}</td>
            <td className="px-0 py-0 border-r"><CellInput value={row.po_number} onChange={(v) => updateRow(idx, "po_number", v)} placeholder="PO No." /></td>
            <td className="px-0 py-0 border-r"><CellInput value={row.article_number} onChange={(v) => updateRow(idx, "article_number", v)} placeholder="Art. No." /></td>
            <td className="px-0 py-0 border-r"><CellInput value={row.batch_number} onChange={(v) => updateRow(idx, "batch_number", v)} placeholder="Optional" /></td>
            <td className="px-0 py-0 border-r"><CellInput value={row.quantity} onChange={(v) => updateRow(idx, "quantity", v)} placeholder="Qty" type="number" /></td>
            <td className="px-0 py-0 border-r"><CellSelect value={row.uom} onValueChange={(v) => updateRow(idx, "uom", v)} options={UOM_OPTIONS} placeholder="UOM" /></td>
            <td className="px-0 py-0 border-r"><CellSelect value={row.storage_location} onValueChange={(v) => updateRow(idx, "storage_location", v)} options={PLANT_OPTIONS} placeholder="Loc." /></td>
            <td className="px-0 py-0 border-r"><CellSelect value={row.storage_type} onValueChange={(v) => updateRow(idx, "storage_type", v)} options={STORAGE_TYPES} placeholder="Type" /></td>
            <td className="px-0 py-0 border-r"><CellInput value={row.return_reason} onChange={(v) => updateRow(idx, "return_reason", v)} placeholder="Reason for return..." /></td>
            {!readOnly && (<td className="px-1 py-0"><button onClick={() => removeRow(idx)} className="p-1 hover:bg-red-50 rounded"><Trash2 className="w-3 h-3 text-red-400" /></button></td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <div className="border rounded-lg overflow-hidden">
      <div className="overflow-x-auto custom-scrollbar">
        {subtype === "scrap_551" && renderScrap()}
        {subtype === "cost_center_201" && renderCostCenter()}
        {subtype === "fg_receipt_101" && renderFGReceipt()}
        {subtype === "grv_122" && renderGRV()}
      </div>
      {!readOnly && (
        <div className="p-2 bg-muted/20 border-t">
          <Button variant="ghost" size="sm" onClick={addRow} className="gap-1 text-xs"><Plus className="w-3 h-3" /> Add Row</Button>
        </div>
      )}
    </div>
  );
}