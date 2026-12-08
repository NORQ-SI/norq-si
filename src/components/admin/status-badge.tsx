import { Badge } from "@/components/ui/misc";
import { STATUS_LABEL } from "@/lib/utils";

const TONE: Record<string, "neutral" | "blue" | "teal" | "amber" | "red" | "navy"> = {
  submitted: "blue",
  under_review: "blue",
  awaiting_clarification: "amber",
  quote_prepared: "neutral",
  quote_sent: "blue",
  awaiting_payment: "amber",
  paid: "teal",
  in_progress: "navy",
  awaiting_feedback: "amber",
  completed: "teal",
  cancelled: "red",
};

export function StatusBadge({ status, customer }: { status: string; customer?: boolean }) {
  // Customers never see internal drafting states.
  const shown = customer && status === "quote_prepared" ? "under_review" : status;
  return <Badge tone={TONE[shown] ?? "neutral"}>{STATUS_LABEL[shown] ?? shown}</Badge>;
}

export function PaymentBadge({ status }: { status: string }) {
  const map: Record<string, ["neutral" | "teal" | "amber" | "red", string]> = {
    none: ["neutral", "Not started"],
    pending: ["amber", "Checkout open"],
    paid: ["teal", "Paid · verified"],
    failed: ["red", "Failed"],
    refunded: ["neutral", "Refunded"],
    open: ["amber", "Open"],
    expired: ["neutral", "Expired"],
    cancelled: ["neutral", "Cancelled"],
  };
  const [tone, label] = map[status] ?? ["neutral", status];
  return <Badge tone={tone}>{label}</Badge>;
}
