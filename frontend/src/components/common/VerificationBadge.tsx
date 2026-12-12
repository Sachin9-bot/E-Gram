import { useTranslation } from "react-i18next";
import { Badge, type BadgeProps } from "@/components/ui/Badge";
import type { VerificationStatus, VisibilityLevel } from "@/api/types";

const STATUS_VARIANTS: Record<VerificationStatus, BadgeProps["variant"]> = {
  verified: "verified",
  submitted: "pending",
  under_review: "pending",
  correction_required: "danger",
  rejected: "danger",
  draft: "neutral",
  archived: "neutral",
};

export function VerificationBadge({
  status,
  visibility,
}: {
  status: VerificationStatus;
  visibility?: VisibilityLevel;
}) {
  const { t } = useTranslation();
  const isDemoApproved = status === "verified" && visibility === "DEMO";
  const label = isDemoApproved
    ? t("verificationStatus.demo_approved")
    : t(`verificationStatus.${status}`, { defaultValue: status });
  const variant: BadgeProps["variant"] = isDemoApproved
    ? "demo"
    : STATUS_VARIANTS[status] ?? "neutral";
  return <Badge variant={variant}>{label}</Badge>;
}
