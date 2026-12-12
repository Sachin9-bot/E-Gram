import { useTranslation } from "react-i18next";

interface NotAvailableTextProps {
  variant?: "notAvailable" | "awaitingVerification";
  className?: string;
}

export function NotAvailableText({
  variant = "notAvailable",
  className = "text-slate-500 italic",
}: NotAvailableTextProps) {
  const { t } = useTranslation();
  return (
    <span className={className}>
      {variant === "awaitingVerification"
        ? t("governance.awaitingVerification")
        : t("governance.notAvailable")}
    </span>
  );
}
