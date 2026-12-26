import React from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import PageHeader from "@/components/shared/PageHeader";
import CpiConfigPanel from "@/components/cpi/CpiConfigPanel";
import CpiIflowPanel from "@/components/cpi/CpiIflowPanel";
import CpiDispatchLogPanel from "@/components/cpi/CpiDispatchLogPanel";

export default function CpiAdmin() {
  return (
    <div>
      <PageHeader
        title="SAP CPI Integration"
        subtitle="Configure SAP Cloud Platform Integration connections, iFlow mappings, and monitor dispatch logs"
      />
      <Tabs defaultValue="config">
        <TabsList className="mb-4 flex flex-wrap gap-1">
          <TabsTrigger value="config">Connection Config</TabsTrigger>
          <TabsTrigger value="iflows">iFlow Mappings</TabsTrigger>
          <TabsTrigger value="logs">Dispatch Log</TabsTrigger>
        </TabsList>
        <TabsContent value="config"><CpiConfigPanel /></TabsContent>
        <TabsContent value="iflows"><CpiIflowPanel /></TabsContent>
        <TabsContent value="logs"><CpiDispatchLogPanel /></TabsContent>
      </Tabs>
    </div>
  );
}