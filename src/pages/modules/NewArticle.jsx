import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import RequestFormWrapper from "@/components/shared/RequestFormWrapper";
import NewArticleGrid from "@/components/grids/NewArticleGrid";
import { getEmptyLineItems } from "@/lib/constants";

const EMPTY_ROW = {
  description: "", article_category: "", article_type: "", uom: "",
  merchandise_group: "", brand: "", plant: "", storage_location: "",
  storage_type: "", procurement_type: "", ean: "", hsn_code: "",
  tax_classification: "", shelf_life_total: "", shelf_life_remaining: "",
};

export default function NewArticle() {
  const [rows, setRows] = useState(getEmptyLineItems(10, EMPTY_ROW));

  const { data: brands = [] } = useQuery({ queryKey: ["brands"], queryFn: () => base44.entities.Brand.filter({ active: true }), initialData: [] });
  const { data: merchGroups = [] } = useQuery({ queryKey: ["merchGroups"], queryFn: () => base44.entities.MerchandiseGroup.filter({ active: true }), initialData: [] });

  return (
    <RequestFormWrapper
      moduleType="new_article"
      title="Module 1 — New Article Creation"
      subtitle="ART-2026-XXXXX | SAP IS-R API_PRODUCT_SRV compliant batch entry"
      lineItems={rows}
    >
      <NewArticleGrid rows={rows} onChange={setRows} brands={brands} merchGroups={merchGroups} />
    </RequestFormWrapper>
  );
}