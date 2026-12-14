import { useState } from "react";
import { FileDown, Paperclip, UploadCloud } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAdminAttachments, useUploadAdminAttachment } from "@/api/admin";
import { ApiError } from "@/api/client";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";

export function PrivateAttachmentManager({
  entityType,
  entityId,
  canUpload,
}: {
  entityType: string;
  entityId: string;
  canUpload: boolean;
}) {
  const { t } = useTranslation();
  const [uploadError, setUploadError] = useState<string | null>(null);
  const attachmentsQuery = useAdminAttachments(entityType, entityId);
  const uploadMutation = useUploadAdminAttachment();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      await uploadMutation.mutateAsync({ entityType, entityId, file });
    } catch (err) {
      setUploadError(
        err instanceof ApiError ? err.message : "Failed to upload attachment.",
      );
    } finally {
      e.target.value = "";
    }
  };

  return (
    <div className="rounded-xl border border-[#DCE5EC] bg-[#F8FAFC] p-4 space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <Paperclip
            className="h-4 w-4 text-[#087F80] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="space-y-0.5">
            <div className="font-bold text-[#06283B]">
              {t("adminPortal.uploadLabel")}
            </div>
            {!attachmentsQuery.data?.length && (
              <p className="text-[#64748B]">
                No supporting documents uploaded yet.
              </p>
            )}
          </div>
        </div>

        {canUpload && (
          <label className="inline-flex min-h-[44px] sm:min-h-0 cursor-pointer items-center gap-1.5 rounded-lg border border-[#DCE5EC] bg-white px-3.5 py-2 font-semibold text-[#004D60] hover:bg-[#E7F6F5] hover:border-[#087F80] shadow-sm transition-colors shrink-0">
            <UploadCloud
              className="h-4 w-4 text-[#087F80]"
              aria-hidden="true"
            />
            <span>
              {uploadMutation.isPending ? "Uploading..." : "Upload Document"}
            </span>
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.csv"
              className="sr-only"
              onChange={handleFileChange}
              disabled={uploadMutation.isPending}
            />
          </label>
        )}
      </div>

      {uploadError && <Alert variant="danger">{uploadError}</Alert>}

      {attachmentsQuery.data && attachmentsQuery.data.length > 0 && (
        <ul className="space-y-1.5">
          {attachmentsQuery.data.map((att) => (
            <li
              key={att.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#DCE5EC] bg-white px-3 py-2"
            >
              <a
                href={att.download_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[36px] items-center gap-1.5 text-[#087F80] hover:underline font-medium break-all"
              >
                <FileDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{att.original_filename}</span>
              </a>
              <Badge variant={att.is_public_approved ? "verified" : "neutral"}>
                {att.is_public_approved ? "Public Approved" : "Private Only"}
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
