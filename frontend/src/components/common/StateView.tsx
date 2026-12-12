import { AlertCircle, Inbox, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/Button";

export function LoadingState({ message }: { message?: string }) {
  const { t } = useTranslation();
  return (
    <div
      role="status"
      className="flex flex-col items-center justify-center rounded-lg border border-slate-200 bg-white py-12 px-4 text-center"
    >
      <Loader2
        className="h-6 w-6 animate-spin text-teal-600"
        aria-hidden="true"
      />
      <p className="mt-3 text-sm text-slate-600">
        {message ?? t("common.loading")}
      </p>
    </div>
  );
}

export function EmptyState({
  title,
  description,
}: {
  title?: string;
  description?: string;
}) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white py-12 px-4 text-center">
      <Inbox className="h-7 w-7 text-slate-400" aria-hidden="true" />
      <h3 className="mt-3 text-sm font-semibold text-navy-800">
        {title ?? t("common.emptyTitle")}
      </h3>
      <p className="mt-1 max-w-md text-xs sm:text-sm text-slate-600">
        {description ?? t("common.emptyDescription")}
      </p>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
}) {
  const { t } = useTranslation();
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-lg border border-red-200 bg-red-50 py-10 px-4 text-center"
    >
      <AlertCircle className="h-6 w-6 text-red-700" aria-hidden="true" />
      <p className="mt-2 text-sm font-medium text-red-900">
        {message ?? t("common.errorDefault")}
      </p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-4">
          {t("common.retry")}
        </Button>
      )}
    </div>
  );
}
