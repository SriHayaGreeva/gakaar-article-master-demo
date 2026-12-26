import React from "react";
import { cn } from "@/lib/utils";
import { Check, Clock, X, RotateCcw } from "lucide-react";

const STEPS = [
  { key: "submitted", label: "Submitted" },
  { key: "l1_review", label: "L1 Review" },
  { key: "l2_review", label: "L2 Review" },
  { key: "l3_review", label: "L3 Review" },
  { key: "l4_review", label: "L4 Review" },
  { key: "approved", label: "Final Approved" },
];

const STATUS_ORDER = {
  draft: -1,
  submitted: 0,
  l1_review: 1,
  l2_review: 2,
  l3_review: 3,
  l4_review: 4,
  approved: 5,
  rejected: -2,
  sent_back: -3,
};

export default function ApprovalChevron({ status }) {
  const currentIdx = STATUS_ORDER[status] ?? -1;
  const isRejected = status === "rejected";
  const isSentBack = status === "sent_back";

  return (
    <div className="flex items-center gap-0 overflow-x-auto custom-scrollbar pb-1">
      {STEPS.map((step, idx) => {
        const isCompleted = currentIdx > idx;
        const isCurrent = currentIdx === idx;
        const isPending = currentIdx < idx;

        let bgClass = "bg-muted text-muted-foreground";
        let iconEl = <Clock className="w-3 h-3" />;

        if (isRejected) {
          if (idx <= Math.max(currentIdx, 0)) {
            bgClass = "bg-red-100 text-red-700 border-red-200";
            iconEl = <X className="w-3 h-3" />;
          }
        } else if (isSentBack) {
          bgClass = "bg-yellow-100 text-yellow-700 border-yellow-200";
          iconEl = <RotateCcw className="w-3 h-3" />;
        } else if (isCompleted) {
          bgClass = "bg-emerald-100 text-emerald-700 border-emerald-200";
          iconEl = <Check className="w-3 h-3" />;
        } else if (isCurrent) {
          bgClass = "bg-primary/10 text-primary border-primary/30";
          iconEl = <Clock className="w-3 h-3 animate-pulse" />;
        }

        return (
          <div key={step.key} className="flex items-center">
            <div
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border rounded-md whitespace-nowrap",
                bgClass
              )}
            >
              {iconEl}
              {step.label}
            </div>
            {idx < STEPS.length - 1 && (
              <div
                className={cn(
                  "w-4 h-0.5 shrink-0",
                  isCompleted && !isRejected ? "bg-emerald-400" : "bg-border"
                )}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}