import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import RequestFormWrapper from "@/components/shared/RequestFormWrapper";
import MovementGrid, { getEmptyMovementRows } from "@/components/grids/MovementGrid";

export default function MovementPosting() {
  const [subtype, setSubtype] = useState("scrap_551");
  const [scrapRows, setScrapRows] = useState(getEmptyMovementRows("scrap_551", 10));
  const [costRows, setCostRows] = useState(getEmptyMovementRows("cost_center_201", 10));
  const [fgRows, setFgRows] = useState(getEmptyMovementRows("fg_receipt_101", 10));
  const [grvRows, setGrvRows] = useState(getEmptyMovementRows("grv_122", 10));

  const { data: brands = [] } = useQuery({
    queryKey: ["brands"],
    queryFn: () => base44.entities.Brand.filter({ active: true }),
    initialData: [],
  });

  const currentRows = subtype === "scrap_551" ? scrapRows : subtype === "cost_center_201" ? costRows : subtype === "fg_receipt_101" ? fgRows : grvRows;
  const setCurrentRows = subtype === "scrap_551" ? setScrapRows : subtype === "cost_center_201" ? setCostRows : subtype === "fg_receipt_101" ? setFgRows : setGrvRows;

  return (
    <RequestFormWrapper
      moduleType="movement_posting"
      title="Module 4 — Store Movement Postings"
      subtitle="High-volume inventory adjustments: Scrap (551), Cost Center (201), FG Receipt (101), Goods Return (122)"
      lineItems={currentRows}
      movementSubtype={subtype}
    >
      <div className="p-3 border-b bg-muted/20">
        <Tabs value={subtype} onValueChange={setSubtype}>
          <TabsList className="h-8">
            <TabsTrigger value="scrap_551" className="text-xs px-3 h-7">MVT 551 — Scrap</TabsTrigger>
            <TabsTrigger value="cost_center_201" className="text-xs px-3 h-7">MVT 201 — Cost Center</TabsTrigger>
            <TabsTrigger value="fg_receipt_101" className="text-xs px-3 h-7">MVT 101 — FG Receipt</TabsTrigger>
            <TabsTrigger value="grv_122" className="text-xs px-3 h-7">MVT 122 — Goods Return</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      <MovementGrid subtype={subtype} rows={currentRows} onChange={setCurrentRows} brands={brands} />
    </RequestFormWrapper>
  );
}