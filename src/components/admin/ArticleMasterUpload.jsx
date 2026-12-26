import React, { useState, useRef } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Upload, Download, FileSpreadsheet, CheckCircle2, AlertCircle, Loader2, Trash2 } from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import { format } from "date-fns";

export default function ArticleMasterUpload() {
  const queryClient = useQueryClient();
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [importStatus, setImportStatus] = useState(null); // {success, count, errors}

  const { data: files = [], isLoading } = useQuery({
    queryKey: ["articleMasterFiles"],
    queryFn: () => base44.entities.ArticleMasterFile.list("-created_date", 10),
  });

  const { data: currentUser } = useQuery({
    queryKey: ["currentUser"],
    queryFn: () => base44.auth.me(),
  });

  // Check if user is admin or super_user
  const canUpload = currentUser && (currentUser.role === "admin" || currentUser.role === "super_user");

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.ArticleMasterFile.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["articleMasterFiles"] }),
  });

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const validTypes = [
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-excel",
      "text/csv",
    ];
    if (!validTypes.includes(file.type) && !file.name.match(/\.(xlsx|xls|csv)$/i)) {
      toast({ title: "Invalid file type", description: "Please upload an Excel (.xlsx/.xls) or CSV file.", variant: "destructive" });
      return;
    }

    setUploading(true);
    setImportStatus(null);

    const { file_url } = await base44.integrations.Core.UploadFile({ file });

    // Save the file record
    const fileRecord = await base44.entities.ArticleMasterFile.create({
      file_name: file.name,
      file_url,
      uploaded_by_name: currentUser?.full_name || "",
      uploaded_by_email: currentUser?.email || "",
      status: "uploaded",
      upload_date: new Date().toISOString(),
    });

    queryClient.invalidateQueries({ queryKey: ["articleMasterFiles"] });
    setUploading(false);
    setImportStatus({ type: "success", message: `File "${file.name}" uploaded successfully. It is now available for download. Use the Import button below to load records into the Reference Data store.` });
    toast({ title: "File uploaded", description: file.name });

    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleImport = async (fileRecord) => {
    setImportStatus({ type: "importing", message: `Importing records from "${fileRecord.file_name}"... This may take a moment for large files.` });

    await base44.entities.ArticleMasterFile.update(fileRecord.id, { status: "processing" });
    queryClient.invalidateQueries({ queryKey: ["articleMasterFiles"] });

    const result = await base44.integrations.Core.ExtractDataFromUploadedFile({
      file_url: fileRecord.file_url,
      json_schema: {
        type: "object",
        properties: {
          records: {
            type: "array",
            items: {
              type: "object",
              properties: {
                article_number: { type: "string" },
                barcode: { type: "string" },
                uom: { type: "string" },
                merchandise_group: { type: "string" },
                merchandise_group_desc: { type: "string" },
                plu: { type: "string" },
                description: { type: "string" },
                size_dimensions: { type: "string" },
                tax_class: { type: "string" },
                brand: { type: "string" },
                conversion: { type: "string" }
              }
            }
          }
        }
      },
      extraction_prompt: `Extract all article master records from this spreadsheet. The columns are: Material (article_number), Barcode (barcode), Unit (uom), Matl Group (merchandise_group), Matl Grp Desc (merchandise_group_desc), PLU (plu), Material Description (description), Size/dimensions (size_dimensions), Tax class (tax_class), BUom (ignore - same as Unit), Material Brand (brand), Conversion (conversion). Skip header rows and empty rows. Return all data rows.`
    });

    const records = result?.records || [];
    const batchId = `IMPORT-${Date.now()}`;
    let imported = 0;
    const chunkSize = 50;

    // Import in chunks
    for (let i = 0; i < records.length; i += chunkSize) {
      const chunk = records.slice(i, i + chunkSize).filter(r => r.article_number);
      if (chunk.length === 0) continue;
      const payload = chunk.map(r => ({
        article_number: String(r.article_number || "").trim(),
        barcode: String(r.barcode || "").trim(),
        uom: String(r.uom || "").trim(),
        merchandise_group: String(r.merchandise_group || "").trim(),
        merchandise_group_desc: String(r.merchandise_group_desc || "").trim(),
        plu: String(r.plu || "").trim(),
        description: String(r.description || "").trim(),
        size_dimensions: String(r.size_dimensions || "").trim(),
        tax_class: String(r.tax_class || "").trim(),
        brand: String(r.brand || "").trim(),
        conversion: String(r.conversion || "").trim(),
        source_file_url: fileRecord.file_url,
        upload_batch: batchId,
      }));
      await base44.entities.MaterialReference.bulkCreate(payload);
      imported += payload.length;
    }

    await base44.entities.ArticleMasterFile.update(fileRecord.id, {
      status: "imported",
      record_count: imported,
      notes: `Imported ${imported} records on ${new Date().toLocaleString()}`
    });

    queryClient.invalidateQueries({ queryKey: ["articleMasterFiles"] });
    queryClient.invalidateQueries({ queryKey: ["allMaterialRefs"] });
    queryClient.invalidateQueries({ queryKey: ["materialRefs"] });

    setImportStatus({ type: "success", message: `Successfully imported ${imported} article records into Reference Data.` });
    toast({ title: "Import complete", description: `${imported} records imported.` });
  };

  const handleDownload = (fileRecord) => {
    window.open(fileRecord.file_url, "_blank");
  };

  const latestFile = files[0];

  return (
    <div className="space-y-4">
      {/* Upload Panel */}
      <Card className="border shadow-sm">
        <CardHeader className="py-3 px-4 border-b bg-muted/30">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-primary" />
            Article Master Data Upload
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4">
          <p className="text-xs text-muted-foreground mb-4">
            Upload the SAP live production Article Master Excel file (.xlsx). The file is stored as the latest download reference.
            Admin and Super User roles can upload and import. After upload, click <strong>Import to Reference DB</strong> to load records into the lookup database used by amendment and block modules.
          </p>

          {!canUpload && (
            <div className="flex items-center gap-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-3 py-2 mb-3">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              Only Admin and Super User roles can upload article master files.
            </div>
          )}

          {canUpload && (
            <div className="flex gap-2 items-center mb-4">
              <Input
                type="file"
                ref={fileInputRef}
                accept=".xlsx,.xls,.csv"
                onChange={handleFileUpload}
                disabled={uploading}
                className="h-8 text-xs max-w-xs cursor-pointer"
              />
              {uploading && (
                <div className="flex items-center gap-1.5 text-xs text-primary">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Uploading...
                </div>
              )}
            </div>
          )}

          {importStatus && (
            <div className={`flex items-start gap-2 text-xs rounded px-3 py-2 mb-3 border ${
              importStatus.type === "success" ? "bg-green-50 border-green-200 text-green-800" :
              importStatus.type === "importing" ? "bg-blue-50 border-blue-200 text-blue-800" :
              "bg-red-50 border-red-200 text-red-800"
            }`}>
              {importStatus.type === "importing" ? <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0 mt-0.5" /> :
               importStatus.type === "success" ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" /> :
               <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />}
              {importStatus.message}
            </div>
          )}

          {/* Latest file quick-download */}
          {latestFile && (
            <div className="flex items-center justify-between px-3 py-2 bg-primary/5 border border-primary/20 rounded mb-4">
              <div className="flex items-center gap-2 min-w-0">
                <FileSpreadsheet className="w-4 h-4 text-primary shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-semibold truncate">{latestFile.file_name}</p>
                  <p className="text-[11px] text-muted-foreground">
                    Latest file — uploaded {latestFile.upload_date ? format(new Date(latestFile.upload_date), "dd MMM yyyy HH:mm") : "—"}
                    {latestFile.record_count ? ` · ${latestFile.record_count.toLocaleString()} records` : ""}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 ml-2">
                {canUpload && latestFile.status !== "imported" && (
                  <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => handleImport(latestFile)}
                    disabled={latestFile.status === "processing" || importStatus?.type === "importing"}>
                    {latestFile.status === "processing" ? <Loader2 className="w-3 h-3 animate-spin" /> : <Upload className="w-3 h-3" />}
                    Import to Reference DB
                  </Button>
                )}
                <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => handleDownload(latestFile)}>
                  <Download className="w-3 h-3" /> Download
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Upload History */}
      <Card className="border shadow-sm">
        <CardHeader className="py-3 px-4 border-b bg-muted/30">
          <CardTitle className="text-sm font-semibold">Upload History</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b bg-muted/20">
                  <th className="text-left px-3 py-2 font-semibold">File Name</th>
                  <th className="text-left px-3 py-2 font-semibold">Uploaded By</th>
                  <th className="text-left px-3 py-2 font-semibold">Date</th>
                  <th className="text-left px-3 py-2 font-semibold">Records</th>
                  <th className="text-left px-3 py-2 font-semibold">Status</th>
                  <th className="px-3 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan={6} className="text-center py-6 text-muted-foreground">Loading...</td></tr>
                ) : files.length === 0 ? (
                  <tr><td colSpan={6} className="text-center py-6 text-muted-foreground">No files uploaded yet.</td></tr>
                ) : files.map((f) => (
                  <tr key={f.id} className="border-b hover:bg-muted/10">
                    <td className="px-3 py-2 font-medium">{f.file_name}</td>
                    <td className="px-3 py-2 text-muted-foreground">{f.uploaded_by_name || f.uploaded_by_email || "—"}</td>
                    <td className="px-3 py-2 text-muted-foreground">{f.upload_date ? format(new Date(f.upload_date), "dd MMM yyyy HH:mm") : "—"}</td>
                    <td className="px-3 py-2">{f.record_count ? f.record_count.toLocaleString() : "—"}</td>
                    <td className="px-3 py-2">
                      <StatusPill status={f.status} />
                    </td>
                    <td className="px-3 py-2 flex items-center gap-1">
                      <button onClick={() => handleDownload(f)} className="p-0.5 hover:bg-primary/10 rounded" title="Download">
                        <Download className="w-3 h-3 text-primary" />
                      </button>
                      {canUpload && (
                        <>
                          {f.status !== "imported" && f.status !== "processing" && (
                            <button onClick={() => handleImport(f)} className="p-0.5 hover:bg-green-50 rounded" title="Import to Reference DB">
                              <Upload className="w-3 h-3 text-green-600" />
                            </button>
                          )}
                          <button onClick={() => deleteMutation.mutate(f.id)} className="p-0.5 hover:bg-red-50 rounded" title="Delete record">
                            <Trash2 className="w-3 h-3 text-red-400" />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function StatusPill({ status }) {
  const map = {
    uploaded: "bg-blue-50 text-blue-700 border-blue-200",
    processing: "bg-amber-50 text-amber-700 border-amber-200",
    imported: "bg-green-50 text-green-700 border-green-200",
    failed: "bg-red-50 text-red-700 border-red-200",
  };
  const labels = {
    uploaded: "Uploaded",
    processing: "Processing",
    imported: "Imported",
    failed: "Failed",
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${map[status] || map.uploaded}`}>
      {labels[status] || status}
    </span>
  );
}