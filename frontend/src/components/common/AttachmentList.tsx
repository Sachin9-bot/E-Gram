import { FileDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { PublicAttachmentItem } from "@/api/civic";

export function AttachmentList({
  attachments,
  includeDemo,
}: {
  attachments: PublicAttachmentItem[];
  includeDemo: boolean;
}) {
  const { t } = useTranslation();
  if (!attachments.length) return null;

  return (
    <div className="space-y-1.5 pt-1">
      <div className="text-xs font-medium text-navy-800">
        {t("civic.attachmentsLabel")}:
      </div>
      <div className="flex flex-wrap gap-2">
        {attachments.map((att) => {
          const href = includeDemo
            ? `${att.download_url}?include_demo=true`
            : att.download_url;
          return (
            <a
              key={att.id}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-teal-700 hover:bg-teal-50"
            >
              <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{att.original_filename}</span>
            </a>
          );
        })}
      </div>
    </div>
  );
}
