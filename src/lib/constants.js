// SAP IS-R Article Master Constants

export const ARTICLE_CATEGORIES = [
  { value: "single", label: "Single Article" },
  { value: "generic", label: "Generic Article" },
  { value: "variant", label: "Variant" },
  { value: "apparel_footwear", label: "Apparel/Footwear" },
  { value: "variant_creating", label: "Variant-Creating" },
];

export const ARTICLE_TYPES = [
  { value: "HAWA", label: "HAWA — Trading Goods" },
  { value: "FRSH", label: "FRSH — Fresh Products" },
  { value: "FOOD", label: "FOOD — Foodstuffs" },
  { value: "NONF", label: "NONF — Non-Food" },
  { value: "VKWR", label: "VKWR — Promotional Goods" },
];

export const UOM_OPTIONS = [
  { value: "PC", label: "PC — Piece" },
  { value: "BOX", label: "BOX — Box" },
  { value: "CRT", label: "CRT — Carton" },
  { value: "KG", label: "KG — Kilogram" },
  { value: "L", label: "L — Litre" },
];

export const PLANT_OPTIONS = [
  { value: "DC01/ST01", label: "DC01 / ST01" },
  { value: "DC01/ST02", label: "DC01 / ST02" },
  { value: "WZ01/ST01", label: "WZ01 / ST01" },
  { value: "WZ02/ST01", label: "WZ02 / ST01" },
  { value: "PL01/ST01", label: "PL01 / ST01" },
];

export const STORAGE_TYPES = [
  { value: "high_rack", label: "High-Rack" },
  { value: "cold_storage", label: "Cold Storage" },
  { value: "fast_mover", label: "Fast-Mover" },
  { value: "bulk", label: "Bulk" },
  { value: "hazardous", label: "Hazardous" },
];

export const PROCUREMENT_TYPES = [
  { value: "external", label: "External Procurement" },
  { value: "in_house", label: "In-House" },
  { value: "consignment", label: "Consignment" },
];

export const TAX_CLASSIFICATIONS = [
  { value: "0", label: "Taxable 0%" },
  { value: "5", label: "Taxable 5%" },
  { value: "12", label: "Taxable 12%" },
  { value: "18", label: "Taxable 18%" },
  { value: "exempt", label: "Exempt" },
];

export const BLOCK_TYPES = [
  { value: "01", label: "01 — Blocked for Procurement" },
  { value: "02", label: "02 — Blocked for Task/Distribution" },
  { value: "03", label: "03 — Blocked for Inventory/Scrap" },
  { value: "04", label: "04 — Total Block / Discontinuation" },
];

export const SAP_REJECTION_CODES = [
  { value: "ERR01", label: "ERR01 — Wrong Unit of Measure (UOM)" },
  { value: "ERR02", label: "ERR02 — Invalid / Missing Barcode (EAN)" },
  { value: "ERR03", label: "ERR03 — Missing HSN / Tax Classification" },
  { value: "ERR04", label: "ERR04 — Incorrect Storage Type" },
  { value: "ERR05", label: "ERR05 — Duplicate Article Number" },
  { value: "ERR06", label: "ERR06 — Invalid Merchandise Group" },
  { value: "ERR07", label: "ERR07 — Missing Business Justification" },
  { value: "ERR08", label: "ERR08 — Incorrect Plant / Cost Centre" },
  { value: "ERR09", label: "ERR09 — Wrong Article Type / Category" },
  { value: "ERR10", label: "ERR10 — Incomplete Line Items" },
  { value: "ERR11", label: "ERR11 — Policy / Compliance Violation" },
  { value: "ERR12", label: "ERR12 — Other (see notes)" },
];

export const SCRAP_REASONS = [
  { value: "damaged", label: "Damaged" },
  { value: "expired", label: "Expired" },
  { value: "defective_qc", label: "Defective QC" },
];

export const STATUS_CONFIG = {
  draft: { label: "Draft", color: "bg-muted text-muted-foreground", dotColor: "bg-slate-400" },
  submitted: { label: "Submitted", color: "bg-blue-50 text-blue-700 border-blue-200", dotColor: "bg-blue-500" },
  l1_review: { label: "L1 Review", color: "bg-amber-50 text-amber-700 border-amber-200", dotColor: "bg-amber-500" },
  l2_review: { label: "L2 Review", color: "bg-amber-50 text-amber-700 border-amber-200", dotColor: "bg-amber-500" },
  l3_review: { label: "L3 Review", color: "bg-orange-50 text-orange-700 border-orange-200", dotColor: "bg-orange-500" },
  l4_review: { label: "L4 Review", color: "bg-purple-50 text-purple-700 border-purple-200", dotColor: "bg-purple-500" },
  approved: { label: "Approved", color: "bg-emerald-50 text-emerald-700 border-emerald-200", dotColor: "bg-emerald-500" },
  rejected: { label: "Rejected", color: "bg-red-50 text-red-700 border-red-200", dotColor: "bg-red-500" },
  sent_back: { label: "Sent Back", color: "bg-yellow-50 text-yellow-700 border-yellow-200", dotColor: "bg-yellow-500" },
};

export const MODULE_CONFIG = {
  new_article: { label: "New Article Creation", prefix: "ART", icon: "PackagePlus" },
  amend_article: { label: "Article Amendment", prefix: "MDC", icon: "Pencil" },
  block_article: { label: "Article Block / Freeze", prefix: "BLK", icon: "ShieldBan" },
  movement_posting: { label: "Movement Posting", prefix: "MVG", icon: "ArrowRightLeft" },
  price_update: { label: "Cost / RSP Price Update", prefix: "PRC", icon: "DollarSign" },
  promotion: { label: "Promotion Creation", prefix: "PRO", icon: "Tag" },
  ecom_price_update: { label: "ECom Price Update", prefix: "ECP", icon: "ShoppingCart" },
  ecom_promotion: { label: "ECom Promotion Update", prefix: "EPR", icon: "Percent" },
};

export const ROLE_LABELS = {
  admin: "Administrator",
  requestor: "Requestor",
  l1_approver: "L1 — Supervisor / MD Lead",
  l2_approver: "L2 — Merchandise Mgr",
  l3_approver: "L3 — Finance / Compliance",
  l4_approver: "L4 — Final Authority",
  ecom_user: "ECom User (DHIRENL / ECOM1)",
  ecom_approver: "ECom Approver",
};

export const USER_TYPE_LABELS = {
  store_user: "Store User",
  procurement_user: "Procurement User",
  approver: "Approver",
  admin: "Admin",
};

export const DEPARTMENT_LABELS = {
  store: "Store",
  procurement: "Procurement",
  finance: "Finance",
  master_data: "Master Data",
  management: "Management",
  admin: "Administration",
};

export const APPROVAL_LEVELS = [
  { level: 1, label: "L1 — Supervisor", status: "l1_review", role: "l1_approver" },
  { level: 2, label: "L2 — Merchandise", status: "l2_review", role: "l2_approver" },
  { level: 3, label: "L3 — Finance", status: "l3_review", role: "l3_approver" },
  { level: 4, label: "L4 — Final Auth", status: "l4_review", role: "l4_approver" },
];

export function generateRequestId(prefix) {
  const year = new Date().getFullYear();
  const seq = String(Math.floor(Math.random() * 99999) + 1).padStart(5, "0");
  return `${prefix}-${year}-${seq}`;
}

export function getNextStatus(currentStatus) {
  const flow = {
    draft: "submitted",
    submitted: "l1_review",
    l1_review: "l2_review",
    l2_review: "l3_review",
    l3_review: "l4_review",
    l4_review: "approved",
  };
  return flow[currentStatus] || currentStatus;
}

export function canUserApprove(userRole, requestStatus) {
  const mapping = {
    l1_approver: "l1_review",
    l2_approver: "l2_review",
    l3_approver: "l3_review",
    l4_approver: "l4_review",
  };
  return mapping[userRole] === requestStatus;
}

export function getEmptyLineItems(count, template) {
  return Array.from({ length: count }, () => ({ ...template }));
}