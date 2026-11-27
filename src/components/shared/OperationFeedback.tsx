import { CircleAlert, CircleCheck, Info } from "lucide-react";

type FeedbackTone = "success" | "error" | "info";

const feedbackStyles = {
  success: { Icon: CircleCheck, iconClass: "text-success", role: "status" },
  error: { Icon: CircleAlert, iconClass: "text-danger", role: "alert" },
  info: { Icon: Info, iconClass: "text-text-secondary", role: "status" },
} as const;

export function OperationFeedback({ message, tone = "info", className = "" }: {
  message: string;
  tone?: FeedbackTone;
  className?: string;
}) {
  const { Icon, iconClass, role } = feedbackStyles[tone];

  return (
    <div role={role} aria-live={role === "alert" ? "assertive" : "polite"}
      className={`flex items-start gap-2 rounded-control border border-border-subtle bg-surface px-3 py-3 text-sm ${className}`}>
      <Icon size={16} aria-hidden="true" className={`mt-0.5 shrink-0 ${iconClass}`} />
      <p className="min-w-0 text-text-secondary">{message}</p>
    </div>
  );
}
