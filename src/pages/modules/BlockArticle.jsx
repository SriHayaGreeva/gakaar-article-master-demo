import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import RequestFormWrapper from "@/components/shared/RequestFormWrapper";
import BlockArticleGrid from "@/components/grids/BlockArticleGrid";
import { getEmptyLineItems } from "@/lib/constants";

const EMPTY_ROW = {
  article_number: "", description: "", plant: "", storage_location: "",
  block_type: "", brand: "", storage_type: "", effective_date: "",
};

export default function BlockArticle() {
  const [rows, setRows] = useState(getEmptyLineItems(10, EMPTY_ROW));

  const { data: materialRefs = [] } = useQuery({ queryKey: ["materialRefs"], queryFn: () => base44.entities.MaterialReference.list(), initialData: [] });
  const { data: brands = [] } = useQuery({ queryKey: ["brands"], queryFn: () => base44.entities.Brand.filter({ active: true }), initialData: [] });

  return (
    <RequestFormWrapper
      moduleType="block_article"
      title="Module 3 — Article Block / Freeze"
      subtitle="BLK-2026-XXXXX | Enforce logistical freezes on discontinued or problematic lines"
      lineItems={rows}
    >
      <BlockArticleGrid rows={rows} onChange={setRows} materialRefs={materialRefs} brands={brands} />
    </RequestFormWrapper>
  );
}