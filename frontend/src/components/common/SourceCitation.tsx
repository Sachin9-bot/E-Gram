import { useTranslation } from "react-i18next";
import { ExternalLink, FileCheck2 } from "lucide-react";
import { NotAvailableText } from "./NotAvailableText";

interface SourceCitationProps {
  sourceName?: string | null;
  sourceUrl?: string | null;
  retrievedAt?: string | null;
  lastUpdatedAt?: string | null;
}

function formatDate(iso?: string | null): string | null {
  if (!iso) return null;
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString();
}

export function SourceCitation({
  sourceName,
  sourceUrl,
  retrievedAt,
  lastUpdatedAt,
}: SourceCitationProps) {
  const { t } = useTranslation();
  const formattedRetrieved = formatDate(retrievedAt);
  const formattedUpdated = formatDate(lastUpdatedAt);
  const isHttpUrl =
    typeof sourceUrl === "string" && /^https?:\/\//i.test(sourceUrl);

  return (
    <div className="rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700 space-y-1">
      <div className="flex flex-wrap items-center gap-1.5 font-medium text-navy-800">
        <FileCheck2 className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
        <span>{t("governance.sourceLabel")}:</span>
        <span>{sourceName || <NotAvailableText />}</span>
        {isHttpUrl && (
          <a
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 text-teal-700 underline hover:text-teal-600"
          >
            {t("governance.viewSource")}
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        )}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-slate-600">
        <span>
          {t("governance.retrievedLabel")}:{" "}
          {formattedRetrieved ?? <NotAvailableText />}
        </span>
        <span>
          {t("governance.lastUpdatedLabel")}:{" "}
          {formattedUpdated ?? <NotAvailableText />}
        </span>
      </div>
    </div>
  );
}
