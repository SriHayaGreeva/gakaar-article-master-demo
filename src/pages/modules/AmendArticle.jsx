import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";
import RequestFormWrapper from "@/components/shared/RequestFormWrapper";
import AmendArticleGrid from "@/components/grids/AmendArticleGrid";
import { getEmptyLineItems } from "@/lib/constants";

const EMPTY_ROW = {
  article_number: "", current_description: "", requested_description: "",
  current_uom: "", requested_uom: "", current_ean: "", requested_ean: "",
  current_brand: "", requested_brand: "", current_storage_type: "", requested_storage_type: "",
};

export default function AmendArticle() {
  const [rows, setRows] = useState(getEmptyLineItems(10, EMPTY_ROW));

  const { data: brands = [] } = useQuery({ queryKey: ["brands"], queryFn: () => base44.entities.Brand.filter({ active: true }), initialData: [] });
  const { data: materialRefs = [] } = useQuery({ queryKey: ["materialRefs"], queryFn: () => base44.entities.MaterialReference.list(), initialData: [] });

  return (
    <RequestFormWrapper
      moduleType="amend_article"
      title="Module 2 — Amend Existing Article"
      subtitle="Current MARA/MARC values (read-only grey) vs. requested changes (editable)"
      lineItems={rows}
    >
      <AmendArticleGrid rows={rows} onChange={setRows} brands={brands} materialRefs={materialRefs} />
    </RequestFormWrapper>
  );
}