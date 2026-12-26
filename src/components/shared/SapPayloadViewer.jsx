import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, Code2 } from "lucide-react";

export default function SapPayloadViewer({ requestDbId }) {
  const [expanded, setExpanded] = useState(false);

  const { data: stagingRecords = [] } = useQuery({
    queryKey: ["stagingPayload", requestDbId],
    queryFn: () => base44.entities.StagingProductPayload.filter({ request_id: requestDbId }),
    enabled: !!requestDbId,
  });

  const staging = stagingRecords[0];
  if (!staging) return null;

  const payload = staging.sap_payload;
  const json = JSON.stringify(payload, null, 2);

  const handleDownload = () => {
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${staging.voucher_id}_SAP_PAYLOAD.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Card className="border shadow-sm mb-4 border-primary/20">
      <CardHeader className="py-3 px-4 border-b bg-primary/5 flex flex-row items-center justify-between">
        <div className="flex items-center gap-2">
          <Code2 className="w-4 h-4 text-primary" />
          <CardTitle className="text-sm font-semibold">SAP API_PRODUCT_SRV Payload (Staging Buffer)</CardTitle>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => setExpanded((p) => !p)} className="text-xs h-7">
            {expanded ? "Collapse" : "View JSON"}
          </Button>
          <Button size="sm" variant="outline" onClick={handleDownload} className="text-xs h-7 gap-1">
            <Download className="w-3 h-3" /> Download
          </Button>
        </div>
      </CardHeader>
      {expanded && (
        <CardContent className="p-0">
          {/* Metadata block */}
          <div className="px-4 py-3 border-b bg-muted/20 grid grid-cols-3 gap-4 text-xs">
            <div>
              <p className="text-muted-foreground">Base44 Voucher ID</p>
              <p className="font-mono font-semibold">{payload?._metadata?.Base44_Voucher_ID || staging.voucher_id}</p>
            </div>
            <div>
              <p className="text-muted-foreground">L4 Approver</p>
              <p className="font-mono">{payload?._metadata?.Level_4_Approver_User_ID || staging.final_approver_email}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Compiled At</p>
              <p className="font-mono">{payload?._metadata?.Compiled_At ? new Date(payload._metadata.Compiled_At).toLocaleString() : "—"}</p>
            </div>
          </div>
          <pre className="p-4 text-xs font-mono bg-slate-950 text-emerald-400 overflow-x-auto custom-scrollbar max-h-80">
            {json}
          </pre>
        </CardContent>
      )}
    </Card>
  );
}