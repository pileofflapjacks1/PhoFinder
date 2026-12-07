import type { ReportReason } from "@shared/schema";

// Short descriptions of report reasons, for admin notifications.
export const REPORT_REASON_TEXT: Record<ReportReason, string> = {
  spam: "spam or advertising",
  offensive: "offensive, hateful or abusive",
  off_topic: "not about the restaurant",
  other: "something else",
};
