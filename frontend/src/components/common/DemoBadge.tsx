import { useTranslation } from "react-i18next";
import { Badge } from "@/components/ui/Badge";

export function DemoBadge({ className }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <Badge variant="demo" className={className}>
      {t("governance.demoLabel")}
    </Badge>
  );
}
