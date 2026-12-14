import { useState } from "react";
import { History, Send } from "lucide-react";
import { ApiError } from "@/api/client";
import { useRecordVersions, useSubmitRecord } from "@/api/governance";
import type { VerificationStatus, VisibilityLevel } from "@/api/types";
import { Alert } from "@/components/ui/Alert";

export function RecordWorkflowControls({
  entityType,
  entityId,
  verificationStatus,
  canSubmit,
}: {
  entityType: string;
  entityId: string;
  verificationStatus: VerificationStatus;
  canSubmit: boolean;
}) {
  const [proposedVisibility, setProposedVisibility] =
    useState<VisibilityLevel>("DEMO");
  const [notes, setNotes] = useState("");
  const [showVersions, setShowVersions] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "info" | "danger";
    text: string;
  } | null>(null);

  const submitMutation = useSubmitRecord();
  const versionsQuery = useRecordVersions(
    entityType,
    showVersions ? entityId : undefined,
  );

  const submittable =
    canSubmit &&
    (verificationStatus === "draft" ||
      verificationStatus === "correction_required");

  const handleSubmit = async () => {
    setStatusMessage(null);
    try {
      await submitMutation.mutateAsync({
        entityType,
        entityId,
        proposedVisibility,
        submissionNotes: notes,
      });
      setNotes("");
      setStatusMessage({
        type: "info",
        text: "Submitted for review. Awaiting authorized Block/District reviewer.",
      });
    } catch (err) {
      setStatusMessage({
        type: "danger",
        text:
          err instanceof ApiError
            ? err.message
            : "Could not submit record for review.",
      });
    }
  };

  return (
    <div className="rounded-xl border border-[#DCE5EC] bg-white p-4 space-y-3 text-xs">
      {statusMessage && (
        <Alert variant={statusMessage.type === "danger" ? "danger" : "info"}>
          {statusMessage.text}
        </Alert>
      )}

      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5">
        {submittable ? (
          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 flex-1">
            <select
              aria-label="Proposed visibility"
              value={proposedVisibility}
              onChange={(e) =>
                setProposedVisibility(e.target.value as VisibilityLevel)
              }
              className="h-11 sm:h-9 w-full sm:w-auto rounded-lg border border-[#CBD8E4] bg-[#FAFBFD] px-3 sm:px-2.5 text-base sm:text-xs font-medium text-[#102438] focus:outline-none focus:ring-2 focus:ring-[#087F80]"
            >
              <option value="DEMO">Propose DEMO</option>
              <option value="PUBLIC">Propose PUBLIC</option>
              <option value="INTERNAL">Propose INTERNAL</option>
            </select>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Submission notes (optional)"
              className="h-11 sm:h-9 w-full sm:flex-1 sm:min-w-[180px] sm:max-w-xs rounded-lg border border-[#CBD8E4] bg-[#FAFBFD] px-3 text-base sm:text-xs text-[#102438] placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#087F80]"
            />
            <button
              type="button"
              disabled={submitMutation.isPending}
              onClick={handleSubmit}
              className="inline-flex min-h-[44px] sm:min-h-0 sm:h-9 w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg bg-[#087F80] hover:bg-[#004D60] px-3.5 text-xs font-semibold text-white shadow-sm disabled:opacity-50 transition-colors"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>
                {submitMutation.isPending ? "Submitting..." : "Submit for Review"}
              </span>
            </button>
          </div>
        ) : (
          <span className="text-[#64748B]">
            Status:{" "}
            <span className="font-semibold text-[#06283B]">
              {verificationStatus}
            </span>
          </span>
        )}

        <button
          type="button"
          onClick={() => setShowVersions((prev) => !prev)}
          className="inline-flex min-h-[44px] sm:min-h-0 sm:h-9 w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg border border-[#DCE5EC] bg-white hover:bg-slate-50 px-3 text-xs font-semibold text-[#102438] transition-colors"
        >
          <History className="h-3.5 w-3.5 text-[#087F80]" aria-hidden="true" />
          <span>{showVersions ? "Hide Versions" : "Version History"}</span>
        </button>
      </div>

      {showVersions && (
        <div className="border-t border-slate-100 pt-2.5 space-y-1.5">
          {versionsQuery.isLoading ? (
            <p className="text-[#64748B]">Loading versions...</p>
          ) : !versionsQuery.data?.length ? (
            <p className="text-[#64748B]">No approved version snapshots yet.</p>
          ) : (
            <ul className="space-y-1.5">
              {versionsQuery.data.map((v) => (
                <li
                  key={v.id}
                  className="flex flex-wrap justify-between gap-2 rounded-lg border border-slate-100 bg-[#F8FAFC] px-3 py-2"
                >
                  <span>
                    <strong className="text-[#06283B]">v{v.version_number}</strong>{" "}
                    ({v.visibility}) — {v.change_summary}
                  </span>
                  <span className="text-[#64748B]">
                    {v.created_by_username ?? "System"} •{" "}
                    {new Date(v.created_at).toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
