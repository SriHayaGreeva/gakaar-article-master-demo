// SAP S/4HANA IS-R Field Validation Rules
// Mirrors ABAP data dictionary constraints exactly

export const SAP_FIELD_RULES = {
  // MATNR — Article Number
  article_number: {
    label: "Article Number (MATNR)",
    maxLength: 40,
    pattern: /^[A-Za-z0-9\-_./]*$/,
    patternMsg: "Alphanumeric only (no special chars)",
    required: false,
  },
  // MARC-WERKS — Plant
  plant: {
    label: "Plant (WERKS)",
    maxLength: 4,
    pattern: /^[A-Z0-9]{0,4}$/,
    patternMsg: "Max 4 chars, UPPERCASE alphanumeric",
    required: true,
    uppercase: true,
  },
  // MARC-LGORT — Storage Location
  storage_location: {
    label: "Storage Location (LGORT)",
    maxLength: 4,
    pattern: /^[A-Z0-9]{0,4}$/,
    patternMsg: "Max 4 chars, UPPERCASE alphanumeric",
    required: false,
    uppercase: true,
  },
  // MARA-MEINS — Base UOM
  uom: {
    label: "Base UOM (MEINS)",
    maxLength: 3,
    allowedValues: ["PC", "BOX", "CRT", "KG", "L"],
    required: true,
  },
  // MLGT-LGTYP — Storage Type
  storage_type: {
    label: "Storage Type (LGTYP)",
    maxLength: 3,
    pattern: /^[A-Za-z0-9]{0,3}$/,
    patternMsg: "Max 3 chars, alphanumeric",
    required: false,
  },
  // MARA-EAN11 — EAN/Barcode
  ean: {
    label: "EAN / Barcode (EAN11)",
    maxLength: 18,
    pattern: /^[0-9]*$/,
    patternMsg: "Numeric digits only",
    required: false,
  },
  // MARA-MATKL — Merchandise Group / Product Group
  merchandise_group: {
    label: "Merchandise Group (MATKL)",
    maxLength: 9,
    pattern: /^[A-Z0-9]*$/,
    patternMsg: "Max 9 chars, UPPERCASE alphanumeric",
    required: false,
    uppercase: true,
  },
  // Article Description
  description: {
    label: "Article Description",
    maxLength: 40,
    required: true,
  },
};

/**
 * Validate a single row against SAP field rules.
 * Returns array of error strings (empty = valid).
 */
export function validateRow(row, moduleType = "new_article") {
  const errors = [];

  // Fields to check depend on module
  const checks = moduleType === "new_article"
    ? ["description", "uom", "merchandise_group", "ean"]
    : ["article_number", "uom", "ean"];

  for (const field of checks) {
    const rule = SAP_FIELD_RULES[field];
    if (!rule) continue;
    const val = (row[field] || "").toString().trim();

    if (rule.required && !val) {
      errors.push(`${rule.label} is required`);
      continue;
    }

    if (val && rule.maxLength && val.length > rule.maxLength) {
      errors.push(`${rule.label} exceeds max ${rule.maxLength} chars`);
    }

    if (val && rule.pattern && !rule.pattern.test(val)) {
      errors.push(`${rule.label}: ${rule.patternMsg}`);
    }

    if (val && rule.allowedValues && !rule.allowedValues.includes(val)) {
      errors.push(`${rule.label} must be one of: ${rule.allowedValues.join(", ")}`);
    }
  }

  return errors;
}

/**
 * Determine if a row is "incomplete" (amber highlight trigger).
 * Flags rows where required structural fields are blank.
 */
export function isRowIncomplete(row, moduleType = "new_article") {
  if (moduleType === "new_article") {
    return !row.description || !row.uom || !row.plant;
  }
  if (moduleType === "amend_article") {
    return !row.article_number;
  }
  if (moduleType === "block_article") {
    return !row.article_number || !row.plant || !row.block_type;
  }
  return false;
}

/**
 * Compile approved line items into SAP API_PRODUCT_SRV OData V2 payload.
 */
export function compileSapPayload(request, approvalStep) {
  const items = request.line_items || [];

  const products = items.map((item) => ({
    d: {
      Product: item.article_number || item.description || "",
      ProductType: item.article_type || "HAWA",
      BaseUnit: item.uom || "",
      ProductGroup: item.merchandise_group || "",
      IndustrySector: "H",
      to_Plant: [
        {
          Plant: (item.plant || "").split("/")[0]?.trim() || item.plant || "",
          to_StorageLocation: [
            {
              StorageLocation: (item.storage_location || item.plant || "").split("/")[1]?.trim() || "0001",
            },
          ],
        },
      ],
    },
  }));

  return {
    _metadata: {
      Base44_Voucher_ID: request.request_id,
      Final_Approver_Timestamp: approvalStep?.timestamp || new Date().toISOString(),
      Level_4_Approver_User_ID: approvalStep?.actor_email || "",
      Compiled_At: new Date().toISOString(),
      API_Version: "API_PRODUCT_SRV_v2",
    },
    products,
  };
}

/**
 * Enforce max-length and uppercase constraints on field input.
 */
export function enforceFieldConstraints(field, value) {
  const rule = SAP_FIELD_RULES[field];
  if (!rule) return value;

  let v = value;
  if (rule.uppercase) v = v.toUpperCase();
  if (rule.maxLength && v.length > rule.maxLength) v = v.slice(0, rule.maxLength);

  return v;
}