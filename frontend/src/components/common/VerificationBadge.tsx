import { useTranslation } from "react-i18next";
import { Badge, type BadgeProps } from "@/components/ui/Badge";
import type { VerificationStatus } from "@/api/types";

const STATUS_VARIANTS: Record<VerificationStatus, BadgeProps["variant"]> = {
  verified: "verified",
  submitted: "pending",
  under_review: "pending",
  correction_required: "danger",
  rejected: "danger",
  draft: "neutral",
  archived: "neutral",
};

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  const { t } = useTranslation();
  return (
    <Badge variant={STATUS_VARIANTS[status] ?? "neutral"}>
      {t(`verificationStatus.${status}`, { defaultValue: status })}
    </Badge>
  );
}
