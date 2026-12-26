import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, Save } from "lucide-react";
import { toast } from "@/components/ui/use-toast";
import PageHeader from "@/components/shared/PageHeader";
import { ROLE_LABELS, USER_TYPE_LABELS, DEPARTMENT_LABELS } from "@/lib/constants";
import ArticleMasterUpload from "@/components/admin/ArticleMasterUpload";
import StoreRoutingManager from "@/components/admin/StoreRoutingManager";
import StoreGroupManager from "@/components/admin/StoreGroupManager";

export default function Settings() {
  return (
    <div>
      <PageHeader title="Admin Settings" subtitle="Manage users, lookup tables, plants, brands, merchandise groups, and reference data" />
      <Tabs defaultValue="users">
        <TabsList className="mb-4 flex flex-wrap gap-1">
          <TabsTrigger value="users">Users &amp; Roles</TabsTrigger>
          <TabsTrigger value="plants">Plants &amp; Storage</TabsTrigger>
          <TabsTrigger value="brands">Brands</TabsTrigger>
          <TabsTrigger value="merch">Merchandise Groups</TabsTrigger>
          <TabsTrigger value="reference">Reference Data</TabsTrigger>
          <TabsTrigger value="masterdata">Article Master Upload</TabsTrigger>
          <TabsTrigger value="routing">Store Routing Matrix</TabsTrigger>
          <TabsTrigger value="storegroups">Store Groups</TabsTrigger>
        </TabsList>
        <TabsContent value="users"><UserManager /></TabsContent>
        <TabsContent value="plants"><PlantManager /></TabsContent>
        <TabsContent value="brands"><BrandManager /></TabsContent>
        <TabsContent value="merch"><MerchGroupManager /></TabsContent>
        <TabsContent value="reference"><ReferenceManager /></TabsContent>
        <TabsContent value="masterdata"><ArticleMasterUpload /></TabsContent>
        <TabsContent value="routing"><StoreRoutingManager /></TabsContent>
        <TabsContent value="storegroups"><StoreGroupManager /></TabsContent>
      </Tabs>
    </div>
  );
}

function UserManager() {
  const queryClient = useQueryClient();
  const { data: users = [], isLoading } = useQuery({
    queryKey: ["allUsers"],
    queryFn: () => base44.entities.User.list(),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => base44.entities.User.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["allUsers"] });
      toast({ title: "User updated" });
    },
  });

  return (
    <Card className="border shadow-sm">
      <CardHeader className="py-3 px-4 border-b bg-muted/30">
        <CardTitle className="text-sm font-semibold">Registered Users &amp; Role Assignment</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b bg-muted/30">
                <th className="text-left px-3 py-2 font-semibold">Name</th>
                <th className="text-left px-3 py-2 font-semibold">Email</th>
                <th className="text-left px-3 py-2 font-semibold">Employee ID</th>
                <th className="text-left px-3 py-2 font-semibold">Plant Code</th>
                <th className="text-left px-3 py-2 font-semibold">Cost Centre</th>
                <th className="text-left px-3 py-2 font-semibold">Department</th>
                <th className="text-left px-3 py-2 font-semibold">User Type</th>
                <th className="text-left px-3 py-2 font-semibold">Workflow Role</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={7} className="text-center py-8 text-muted-foreground">Loading...</td></tr>
              ) : users.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-8 text-muted-foreground">No users found.</td></tr>
              ) : (
                users.map((u) => <UserRow key={u.id} user={u} onSave={(data) => updateMutation.mutate({ id: u.id, data })} />)
              )}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-muted-foreground px-4 py-3 border-t">
          To add new users, invite them via the platform Invite User feature. Role assignments here take effect immediately.
        </p>
      </CardContent>
    </Card>
  );
}

function UserRow({ user, onSave }) {
  const [role, setRole] = useState(user.role || "requestor");
  const [dept, setDept] = useState(user.department || "");
  const [userType, setUserType] = useState(user.user_type || "");
  const [empId, setEmpId] = useState(user.employee_id || "");
  const [plantCode, setPlantCode] = useState(user.plant_code || "");
  const [costCenter, setCostCenter] = useState(user.cost_center || "");
  const [dirty, setDirty] = useState(false);

  const update = (field, val) => {
    if (field === "role") setRole(val);
    if (field === "dept") setDept(val);
    if (field === "userType") setUserType(val);
    if (field === "empId") setEmpId(val);
    if (field === "plantCode") setPlantCode(val);
    if (field === "costCenter") setCostCenter(val);
    setDirty(true);
  };

  return (
    <tr className="border-b hover:bg-muted/10">
      <td className="px-3 py-2 font-medium">{user.full_name || "—"}</td>
      <td className="px-3 py-2 text-muted-foreground">{user.email}</td>
      <td className="px-3 py-2">
        <Input value={empId} onChange={(e) => update("empId", e.target.value)} className="h-7 text-xs w-24 font-mono" placeholder="e.g. 1722SM" />
      </td>
      <td className="px-3 py-2">
        <Input
          value={plantCode}
          onChange={(e) => update("plantCode", e.target.value.toUpperCase().slice(0, 4))}
          className="h-7 text-xs w-20 font-mono"
          placeholder="ST01"
          maxLength={4}
          title="SAP Plant Code (store users only)"
        />
      </td>
      <td className="px-3 py-2">
        <Input
          value={costCenter}
          onChange={(e) => update("costCenter", e.target.value.toUpperCase().slice(0, 10))}
          className="h-7 text-xs w-24 font-mono"
          placeholder="CC0010"
          maxLength={10}
          title="Default Store Cost Center"
        />
      </td>
      <td className="px-3 py-2">
        <Select value={dept} onValueChange={(v) => update("dept", v)}>
          <SelectTrigger className="h-7 text-xs w-32"><SelectValue placeholder="Department" /></SelectTrigger>
          <SelectContent>
            {Object.entries(DEPARTMENT_LABELS).map(([k, v]) => (
              <SelectItem key={k} value={k} className="text-xs">{v}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </td>
      <td className="px-3 py-2">
        <Select value={userType} onValueChange={(v) => update("userType", v)}>
          <SelectTrigger className="h-7 text-xs w-32"><SelectValue placeholder="User Type" /></SelectTrigger>
          <SelectContent>
            {Object.entries(USER_TYPE_LABELS).map(([k, v]) => (
              <SelectItem key={k} value={k} className="text-xs">{v}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </td>
      <td className="px-3 py-2">
        <Select value={role} onValueChange={(v) => update("role", v)}>
          <SelectTrigger className="h-7 text-xs w-40"><SelectValue /></SelectTrigger>
          <SelectContent>
            {Object.entries(ROLE_LABELS).map(([k, v]) => (
              <SelectItem key={k} value={k} className="text-xs">{v}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </td>
      <td className="px-3 py-2">
        {dirty && (
          <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => {
            onSave({ role, department: dept, user_type: userType, employee_id: empId, plant_code: plantCode, cost_center: costCenter });
            setDirty(false);
          }}>
            <Save className="w-3 h-3" /> Save
          </Button>
        )}
      </td>
    </tr>
  );
}

function PlantManager() {
  const queryClient = useQueryClient();
  const [plantCode, setPlantCode] = useState("");
  const [plantName, setPlantName] = useState("");
  const [slocCode, setSlocCode] = useState("");
  const [slocName, setSlocName] = useState("");

  const { data: plants = [], isLoading } = useQuery({
    queryKey: ["allPlants"],
    queryFn: () => base44.entities.PlantLocation.list("plant_code"),
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.PlantLocation.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["allPlants"] });
      queryClient.invalidateQueries({ queryKey: ["plants"] });
      setPlantCode(""); setPlantName(""); setSlocCode(""); setSlocName("");
      toast({ title: "Plant / Storage location added" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.PlantLocation.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["allPlants"] }),
  });

  return (
    <Card className="border shadow-sm">
      <CardHeader className="py-3 px-4 border-b bg-muted/30">
        <CardTitle className="text-sm font-semibold">Plants &amp; Storage Locations</CardTitle>
      </CardHeader>
      <CardContent className="p-4">
        <p className="text-xs text-muted-foreground mb-3">
          Define SAP Plant (WERKS) and Storage Location (LGORT) combinations. These populate the dropdowns in all module grids.
        </p>
        <div className="flex gap-2 mb-4 flex-wrap items-end">
          <div>
            <p className="text-xs text-muted-foreground mb-1">Plant Code *</p>
            <Input value={plantCode} onChange={(e) => setPlantCode(e.target.value.toUpperCase().slice(0, 4))} placeholder="WZ01" className="h-8 text-sm w-20 font-mono" maxLength={4} />
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">Plant Name</p>
            <Input value={plantName} onChange={(e) => setPlantName(e.target.value)} placeholder="Retail DC" className="h-8 text-sm w-40" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">Storage Loc. *</p>
            <Input value={slocCode} onChange={(e) => setSlocCode(e.target.value.toUpperCase().slice(0, 4))} placeholder="ST01" className="h-8 text-sm w-20 font-mono" maxLength={4} />
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-1">Sloc Name</p>
            <Input value={slocName} onChange={(e) => setSlocName(e.target.value)} placeholder="Main Store" className="h-8 text-sm w-36" />
          </div>
          <Button size="sm" onClick={() => plantCode && slocCode && createMutation.mutate({ plant_code: plantCode, plant_name: plantName, storage_location: slocCode, storage_location_name: slocName, active: true })} disabled={!plantCode || !slocCode} className="gap-1 self-end">
            <Plus className="w-3 h-3" /> Add
          </Button>
        </div>
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b bg-muted/20">
                <th className="text-left px-3 py-2 font-semibold">Plant</th>
                <th className="text-left px-3 py-2 font-semibold">Plant Name</th>
                <th className="text-left px-3 py-2 font-semibold">SLoc</th>
                <th className="text-left px-3 py-2 font-semibold">SLoc Name</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {plants.map((p) => (
                <tr key={p.id} className="border-b hover:bg-muted/10">
                  <td className="px-3 py-1.5 font-mono font-semibold text-primary">{p.plant_code}</td>
                  <td className="px-3 py-1.5">{p.plant_name || "—"}</td>
                  <td className="px-3 py-1.5 font-mono">{p.storage_location}</td>
                  <td className="px-3 py-1.5">{p.storage_location_name || "—"}</td>
                  <td className="px-3 py-1.5">
                    <button onClick={() => deleteMutation.mutate(p.id)} className="p-0.5 hover:bg-red-50 rounded">
                      <Trash2 className="w-3 h-3 text-red-400" />
                    </button>
                  </td>
                </tr>
              ))}
              {plants.length === 0 && !isLoading && (
                <tr><td colSpan={5} className="text-center py-6 text-muted-foreground">No plants configured. Add plants to populate module dropdowns.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

function BrandManager() {
  const queryClient = useQueryClient();
  const [newBrand, setNewBrand] = useState("");

  const { data: brands = [], isLoading } = useQuery({
    queryKey: ["allBrands"],
    queryFn: () => base44.entities.Brand.list("name"),
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.Brand.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["allBrands"] });
      queryClient.invalidateQueries({ queryKey: ["brands"] });
      setNewBrand("");
      toast({ title: "Brand added" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.Brand.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["allBrands"] });
      queryClient.invalidateQueries({ queryKey: ["brands"] });
    },
  });

  return (
    <Card className="border shadow-sm">
      <CardHeader className="py-3 px-4 border-b bg-muted/30">
        <CardTitle className="text-sm font-semibold">Brand Registry</CardTitle>
      </CardHeader>
      <CardContent className="p-4">
        <div className="flex gap-2 mb-4">
          <Input value={newBrand} onChange={(e) => setNewBrand(e.target.value)} placeholder="New brand name..." className="h-8 text-sm max-w-xs" />
          <Button size="sm" onClick={() => newBrand && createMutation.mutate({ name: newBrand, active: true })} disabled={!newBrand} className="gap-1">
            <Plus className="w-3 h-3" /> Add
          </Button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
          {brands.map((b) => (
            <div key={b.id} className="flex items-center justify-between px-3 py-1.5 border rounded text-sm bg-muted/20">
              <span>{b.name}</span>
              <button onClick={() => deleteMutation.mutate(b.id)} className="p-0.5 hover:bg-red-50 rounded">
                <Trash2 className="w-3 h-3 text-red-400" />
              </button>
            </div>
          ))}
        </div>
        {brands.length === 0 && !isLoading && (
          <p className="text-sm text-muted-foreground text-center py-4">No brands registered yet.</p>
        )}
      </CardContent>
    </Card>
  );
}

function MerchGroupManager() {
  const queryClient = useQueryClient();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");

  const { data: groups = [], isLoading } = useQuery({
    queryKey: ["allMerchGroups"],
    queryFn: () => base44.entities.MerchandiseGroup.list("code"),
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.MerchandiseGroup.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["allMerchGroups"] });
      queryClient.invalidateQueries({ queryKey: ["merchGroups"] });
      setCode(""); setName("");
      toast({ title: "Merchandise group added" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.MerchandiseGroup.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["allMerchGroups"] });
      queryClient.invalidateQueries({ queryKey: ["merchGroups"] });
    },
  });

  return (
    <Card className="border shadow-sm">
      <CardHeader className="py-3 px-4 border-b bg-muted/30">
        <CardTitle className="text-sm font-semibold">Merchandise Groups</CardTitle>
      </CardHeader>
      <CardContent className="p-4">
        <div className="flex gap-2 mb-4">
          <Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 9))} placeholder="Code (e.g. MG001)" className="h-8 text-sm w-32 font-mono" maxLength={9} />
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Group name..." className="h-8 text-sm max-w-xs" />
          <Button size="sm" onClick={() => code && name && createMutation.mutate({ code, name, active: true })} disabled={!code || !name} className="gap-1">
            <Plus className="w-3 h-3" /> Add
          </Button>
        </div>
        <div className="space-y-1">
          {groups.map((g) => (
            <div key={g.id} className="flex items-center justify-between px-3 py-1.5 border rounded text-sm bg-muted/20">
              <span><span className="font-mono text-primary">{g.code}</span>{" — "}{g.name}</span>
              <button onClick={() => deleteMutation.mutate(g.id)} className="p-0.5 hover:bg-red-50 rounded">
                <Trash2 className="w-3 h-3 text-red-400" />
              </button>
            </div>
          ))}
        </div>
        {groups.length === 0 && !isLoading && (
          <p className="text-sm text-muted-foreground text-center py-4">No merchandise groups registered.</p>
        )}
      </CardContent>
    </Card>
  );
}

function ReferenceManager() {
  const queryClient = useQueryClient();
  const [articleNo, setArticleNo] = useState("");
  const [desc, setDesc] = useState("");
  const [uom, setUom] = useState("");
  const [brand, setBrand] = useState("");
  const [plant, setPlant] = useState("");

  const { data: refs = [], isLoading } = useQuery({
    queryKey: ["allMaterialRefs"],
    queryFn: () => base44.entities.MaterialReference.list("article_number", 200),
  });

  const createMutation = useMutation({
    mutationFn: (data) => base44.entities.MaterialReference.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["allMaterialRefs"] });
      queryClient.invalidateQueries({ queryKey: ["materialRefs"] });
      setArticleNo(""); setDesc(""); setUom(""); setBrand(""); setPlant("");
      toast({ title: "Reference record added" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.MaterialReference.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["allMaterialRefs"] }),
  });

  return (
    <Card className="border shadow-sm">
      <CardHeader className="py-3 px-4 border-b bg-muted/30">
        <CardTitle className="text-sm font-semibold">Reference Master Data</CardTitle>
      </CardHeader>
      <CardContent className="p-4">
        <p className="text-xs text-muted-foreground mb-3">
          Add reference article data for Module 2 (Amend) and Module 3 (Block) auto-population lookups.
        </p>
        <div className="flex gap-2 mb-4 flex-wrap">
          <Input value={articleNo} onChange={(e) => setArticleNo(e.target.value)} placeholder="Article No. *" className="h-8 text-sm w-32 font-mono" />
          <Input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Description" className="h-8 text-sm w-48" />
          <Input value={uom} onChange={(e) => setUom(e.target.value.toUpperCase().slice(0, 3))} placeholder="UOM" className="h-8 text-sm w-16 font-mono" maxLength={3} />
          <Input value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="Brand" className="h-8 text-sm w-28" />
          <Input value={plant} onChange={(e) => setPlant(e.target.value.toUpperCase().slice(0, 4))} placeholder="Plant" className="h-8 text-sm w-20 font-mono" maxLength={4} />
          <Button size="sm" onClick={() => articleNo && createMutation.mutate({ article_number: articleNo, description: desc, uom, brand, plant })} disabled={!articleNo} className="gap-1">
            <Plus className="w-3 h-3" /> Add
          </Button>
        </div>
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b bg-muted/30">
                <th className="text-left px-3 py-2 font-semibold">Article No.</th>
                <th className="text-left px-3 py-2 font-semibold">Description</th>
                <th className="text-left px-3 py-2 font-semibold">UOM</th>
                <th className="text-left px-3 py-2 font-semibold">Brand</th>
                <th className="text-left px-3 py-2 font-semibold">Plant</th>
                <th className="px-3 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {refs.map((r) => (
                <tr key={r.id} className="border-b hover:bg-muted/10">
                  <td className="px-3 py-1.5 font-mono text-primary">{r.article_number}</td>
                  <td className="px-3 py-1.5">{r.description || "—"}</td>
                  <td className="px-3 py-1.5 font-mono">{r.uom || "—"}</td>
                  <td className="px-3 py-1.5">{r.brand || "—"}</td>
                  <td className="px-3 py-1.5 font-mono">{r.plant || "—"}</td>
                  <td className="px-3 py-1.5">
                    <button onClick={() => deleteMutation.mutate(r.id)} className="p-0.5 hover:bg-red-50 rounded">
                      <Trash2 className="w-3 h-3 text-red-400" />
                    </button>
                  </td>
                </tr>
              ))}
              {refs.length === 0 && !isLoading && (
                <tr><td colSpan={6} className="text-center py-6 text-muted-foreground">No reference data loaded.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}