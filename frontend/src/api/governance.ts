import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "./client";
import type { PaginatedResponse } from "./directory";
import type { VerificationStatus, VisibilityLevel } from "./types";

export interface RecordSubmissionItem {
  id: string;
  entity_type: string;
  entity_id: string;
  submitted_by_username: string;
  submitted_at: string;
  submission_notes: string;
  current_status: VerificationStatus;
  proposed_visibility: VisibilityLevel;
  snapshot_data: Record<string, unknown>;
}

export interface ReviewRequestItem {
  id: string;
  submission: RecordSubmissionItem;
  reviewer_username: string | null;
  decision: "pending" | "under_review" | "approved" | "correction_required" | "rejected";
  decision_reason: string;
  reviewed_at: string | null;
  created_at: string;
}

export interface RecordVersionItem {
  id: string;
  entity_type: string;
  entity_id: string;
  version_number: number;
  data_snapshot: Record<string, unknown>;
  verification_status: VerificationStatus;
  visibility: VisibilityLevel;
  created_by_username: string | null;
  created_at: string;
  change_summary: string;
}

export interface AuditEventItem {
  id: string;
  actor_username: string | null;
  actor_role: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export function useSubmitRecord() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      entityType,
      entityId,
      proposedVisibility,
      submissionNotes,
    }: {
      entityType: string;
      entityId: string;
      proposedVisibility: VisibilityLevel;
      submissionNotes?: string;
    }) =>
      apiFetch<RecordSubmissionItem>(
        `/admin/records/${encodeURIComponent(entityType)}/${encodeURIComponent(entityId)}/submit/`,
        {
          method: "POST",
          body: JSON.stringify({
            proposed_visibility: proposedVisibility,
            submission_notes: submissionNotes ?? "",
          }),
        },
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin"] });
    },
  });
}

export function useReviewQueue(
  decision?: string,
  options?: { enabled?: boolean },
) {
  const qs = decision ? `?decision=${encodeURIComponent(decision)}` : "";
  return useQuery({
    queryKey: ["admin", "reviews", decision ?? ""],
    enabled: options?.enabled ?? true,
    queryFn: () =>
      apiFetch<PaginatedResponse<ReviewRequestItem>>(`/admin/reviews/${qs}`),
  });
}

export function useClaimReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (reviewId: string) =>
      apiFetch<ReviewRequestItem>(`/admin/reviews/${reviewId}/claim/`, {
        method: "POST",
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "reviews"] });
    },
  });
}

export function useDecideReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      reviewId,
      action,
      reason,
      approvePublicAttachments = false,
    }: {
      reviewId: string;
      action: "approve" | "request-correction" | "reject";
      reason?: string;
      approvePublicAttachments?: boolean;
    }) =>
      apiFetch<ReviewRequestItem>(`/admin/reviews/${reviewId}/${action}/`, {
        method: "POST",
        body: JSON.stringify({
          reason: reason ?? "",
          approve_public_attachments: approvePublicAttachments,
        }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin"] });
      qc.invalidateQueries({ queryKey: ["public"] });
    },
  });
}

export function useRecordVersions(entityType: string, entityId: string | undefined) {
  return useQuery({
    queryKey: ["admin", "versions", entityType, entityId],
    enabled: Boolean(entityId),
    queryFn: () =>
      apiFetch<RecordVersionItem[]>(
        `/admin/versions/${encodeURIComponent(entityType)}/${encodeURIComponent(entityId!)}/`,
      ),
  });
}

export function useAuditLogs(actionFilter?: string) {
  const qs = actionFilter ? `?action=${encodeURIComponent(actionFilter)}` : "";
  return useQuery({
    queryKey: ["admin", "audit-logs", actionFilter ?? ""],
    queryFn: () =>
      apiFetch<PaginatedResponse<AuditEventItem>>(`/admin/audit-logs/${qs}`),
  });
}
