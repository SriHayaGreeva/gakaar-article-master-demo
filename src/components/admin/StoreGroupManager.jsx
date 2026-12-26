import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Trash2, Edit2, X, Check } from "lucide-react";
import { toast } from "@/components/ui/use-toast";

export default function StoreGroupManager() {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [plantCodesInput, setPlantCodesInput] = useState(""); // comma-separated
  const [editingId, setEditingId] = useState(null);
  const [editData, setEditData] = useState({});

  const { data: groups = [], isLoading } = useQuery({
    queryKey: ["storeGroups"],
    queryFn: () => base44.entities.StoreGroup.list("name"),
  });

  const { data: plants = [] } = useQuery({
    queryKey: ["allPlants"],
    queryFn: () => base44.entities.PlantLocation.list("plant_code"),
  });

  // Unique plant codes from PlantLocation
  const uniquePlants = [...new Map(plants.map(p => [p.plant_code, p])).values()];

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.StoreGroup.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["storeGroups"] });
      setName(""); setCode(""); setDescription(""); setPlantCodesInput("");
      toast({ title: "Store group created" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.StoreGroup.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["storeGroups"] });
      setEditingId(null);
      toast({ title: "Store group updated" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.StoreGroup.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["storeGroups"] }),
  });

  const parsePlantCodes = (str) =>
    str.split(",").map(s => s.trim().toUpperCase()).filter(Boolean);

  const handleCreate = () => {
    if (!name.trim()) { toast({ title: "Group name is required", variant: "destructive" }); return; }
    createMutation.mutate({
      name: name.trim(),
      code: code.trim().toUpperCase(),
      description: description.trim(),
      plant_codes: parsePlantCodes(plantCodesInput),
      active: true,
    });
  };

  const startEdit = (g) => {
    setEditingId(g.id);
    setEditData({ name: g.name, code: g.code || "", description: g.description || "", plantCodesInput: (g.plant_codes || []).join(", ") });
  };

  const saveEdit = () => {
    updateMutation.mutate({
      id: editingId,
      data: {
        name: editData.name,
        code: editData.code?.toUpperCase(),
        description: editData.description,
        plant_codes: parsePlantCodes(editData.plantCodesInput || ""),
      },
    });
  };

  const togglePlantInEdit = (code) => {
    const current = parsePlantCodes(editData.plantCodesInput || "");
    const next = current.includes(code) ? current.filter(c => c !== code) : [...current, code];
    setEditData(d => ({ ...d, plantCodesInput: next.join(", ") }));
  };

  const togglePlantInNew = (code) => {
    const current = parsePlantCodes(plantCodesInput);
    const next = current.includes(code) ? current.filter(c => c !== code) : [...current, code];
    setPlantCodesInput(next.join(", "));
  };

  return (
    <Card className="border shadow-sm">
      <CardHeader className="py-3 px-4 border-b bg-muted/30">
        <CardTitle className="text-sm font-semibold">Store Groups</CardTitle>
      </CardHeader>
      <CardContent className="p-4 space-y-6">
        <p className="text-xs text-muted-foreground">
          Define store groups (e.g. North Zone, Hypermarkets) used in HO price update scoping. Each group contains one or more SAP Plant Codes.
        </p>

        {/* Create New Group */}
        <div className="border rounded-lg p-4 bg-muted/20 space-y-3">
          <p className="text-xs font-semibold text-foreground uppercase tracking-wide">New Store Group</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Group Name <span className="text-destructive">*</span></p>
              <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. North Zone" className="h-8 text-sm" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Code (optional)</p>
              <Input value={code} onChange={e => setCode(e.target.value.toUpperCase().slice(0, 6))} placeholder="NZ" className="h-8 text-sm w-24 font-mono" maxLength={6} />
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Description</p>
              <Input value={description} onChange={e => setDescription(e.target.value)} placeholder="Optional description" className="h-8 text-sm" />
            </div>
          </div>

          {/* Plant picker */}
          <div>
            <p className="text-xs text-muted-foreground mb-1.5">Select Stores / Plants</p>
            {uniquePlants.length === 0 ? (
              <p className="text-xs text-muted-foreground italic">No plants configured yet. Add plants in the Plants tab first.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {uniquePlants.map(p => {
                  const selected = parsePlantCodes(plantCodesInput).includes(p.plant_code);
                  return (
                    <button
                      key={p.plant_code}
                      onClick={() => togglePlantInNew(p.plant_code)}
                      className={`px-2.5 py-1 rounded-md text-xs font-mono border transition-colors ${selected ? "bg-primary text-primary-foreground border-primary" : "bg-white text-muted-foreground border-border hover:border-primary/50"}`}
                    >
                      {p.plant_code}{p.plant_name ? ` — ${p.plant_name}` : ""}
                    </button>
                  );
                })}
              </div>
            )}
            <p className="text-xs text-muted-foreground mt-1.5">
              Or type codes manually: <Input value={plantCodesInput} onChange={e => setPlantCodesInput(e.target.value.toUpperCase())} placeholder="WZ01, ST01, PL02..." className="h-7 text-xs inline-flex w-64 ml-1" />
            </p>
          </div>

          <Button size="sm" onClick={handleCreate} disabled={createMutation.isPending} className="gap-1">
            <Plus className="w-3 h-3" /> Create Group
          </Button>
        </div>

        {/* Groups Table */}
        {isLoading ? (
          <p className="text-xs text-muted-foreground text-center py-4">Loading...</p>
        ) : groups.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-4">No store groups yet. Create one above.</p>
        ) : (
          <div className="space-y-2">
            {groups.map(g => (
              <div key={g.id} className="border rounded-lg p-3 bg-white">
                {editingId === g.id ? (
                  <div className="space-y-2">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                      <Input value={editData.name} onChange={e => setEditData(d => ({ ...d, name: e.target.value }))} className="h-7 text-xs" placeholder="Group name" />
                      <Input value={editData.code || ""} onChange={e => setEditData(d => ({ ...d, code: e.target.value.toUpperCase().slice(0, 6) }))} className="h-7 text-xs w-20 font-mono" placeholder="Code" />
                      <Input value={editData.description || ""} onChange={e => setEditData(d => ({ ...d, description: e.target.value }))} className="h-7 text-xs" placeholder="Description" />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {uniquePlants.map(p => {
                        const selected = parsePlantCodes(editData.plantCodesInput || "").includes(p.plant_code);
                        return (
                          <button key={p.plant_code} onClick={() => togglePlantInEdit(p.plant_code)}
                            className={`px-2 py-0.5 rounded text-xs font-mono border transition-colors ${selected ? "bg-primary text-primary-foreground border-primary" : "bg-muted text-muted-foreground border-border hover:border-primary/50"}`}>
                            {p.plant_code}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" onClick={saveEdit} disabled={updateMutation.isPending} className="h-7 text-xs gap-1">
                        <Check className="w-3 h-3" /> Save
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setEditingId(null)} className="h-7 text-xs gap-1">
                        <X className="w-3 h-3" /> Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-semibold">{g.name}</span>
                        {g.code && <span className="text-xs font-mono bg-primary/10 text-primary px-1.5 py-0.5 rounded">{g.code}</span>}
                        {g.description && <span className="text-xs text-muted-foreground">{g.description}</span>}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {(g.plant_codes || []).length === 0 ? (
                          <span className="text-xs text-muted-foreground italic">No plants assigned</span>
                        ) : (
                          (g.plant_codes || []).map(pc => (
                            <span key={pc} className="text-xs font-mono bg-muted text-foreground px-1.5 py-0.5 rounded border">{pc}</span>
                          ))
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button onClick={() => startEdit(g)} className="p-1.5 hover:bg-muted rounded text-muted-foreground hover:text-foreground">
                        <Edit2 className="w-3 h-3" />
                      </button>
                      <button onClick={() => deleteMutation.mutate(g.id)} className="p-1.5 hover:bg-red-50 rounded text-muted-foreground hover:text-red-600">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}