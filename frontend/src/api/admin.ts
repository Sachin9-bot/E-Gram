import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "./client";
import type { PaginatedResponse } from "./directory";
import type { VerificationStatus, VisibilityLevel } from "./types";
import type { AnnouncementType, FacilityOperationalStatus, WorkStatus } from "./civic";

export interface DataSourceItem {
  id: string;
  name: string;
  publisher: string;
  source_type: string;
  base_url: string;
  reuse_permitted: boolean;
}

export interface AdminBlockOverview {
  id: string;
  lgd_code: string;
  name_en: string;
  name_ta: string;
  headquarters_en: string;
  counts_verified: boolean;
  verification_status: VerificationStatus;
  visibility: VisibilityLevel;
  panchayat_count: number;
  verified_panchayat_count: number;
  last_updated_at: string;
}

export interface AdminPanchayat {
  id: string;
  lgd_code: string;
  name_en: string;
  name_ta: string;
  block_name_en: string;
  block_name_ta: string;
  overview_en: string;
  overview_ta: string;
  office_address: string;
  latitude: string | null;
  longitude: string | null;
  official_portal_url: string;
  source: string | null;
  source_url_or_ref: string;
  source_name: string | null;
  verification_status: VerificationStatus;
  visibility: VisibilityLevel;
  last_updated_at: string;
  draft_count: number;
  submitted_count: number;
  verified_count: number;
}

export interface AdminFacility {
  id: string;
  panchayat: string;
  panchayat_name_en: string;
  category: string;
  category_name_en: string;
  name_en: string;
  name_ta: string;
  description_en: string;
  description_ta: string;
  operational_status: FacilityOperationalStatus;
  location_text: string;
  source: string | null;
  source_url_or_ref: string;
  source_name: string | null;
  verification_status: VerificationStatus;
  visibility: VisibilityLevel;
  last_updated_at: string;
}

export interface AdminWork {
  id: string;
  panchayat: string;
  panchayat_name_en: string;
  work_code: string;
  title_en: string;
  title_ta: string;
  category: string;
  financial_year: string;
  work_status: WorkStatus;
  sanctioned_amount_inr: string | null;
  scheme_name: string;
  source: string | null;
  source_url_or_ref: string;
  source_name: string | null;
  verification_status: VerificationStatus;
  visibility: VisibilityLevel;
  last_updated_at: string;
}

export interface AdminAnnouncement {
  id: string;
  panchayat: string;
  panchayat_name_en: string | null;
  announcement_type: AnnouncementType;
  title_en: string;
  title_ta: string;
  summary_en: string;
  summary_ta: string;
  event_date: string | null;
  event_venue: string;
  official_notice_url: string;
  source: string | null;
  source_url_or_ref: string;
  source_name: string | null;
  verification_status: VerificationStatus;
  visibility: VisibilityLevel;
  last_updated_at: string;
}

export interface AdminAttachmentItem {
  id: string;
  entity_type: string;
  entity_id: string;
  original_filename: string;
  mime_type: string;
  file_size_bytes: number;
  is_public_approved: boolean;
  uploaded_at: string;
  download_url: string;
}

export function useAdminSources() {
  return useQuery({
    queryKey: ["admin", "sources"],
    queryFn: () => apiFetch<DataSourceItem[]>("/admin/sources/"),
  });
}

export function useAdminBlocks() {
  return useQuery({
    queryKey: ["admin", "blocks"],
    queryFn: () => apiFetch<AdminBlockOverview[]>("/admin/blocks/"),
  });
}

export function useAdminPanchayats() {
  return useQuery({
    queryKey: ["admin", "panchayats"],
    queryFn: () => apiFetch<AdminPanchayat[]>("/admin/panchayats/"),
  });
}

export function useUpdateAdminPanchayat() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<AdminPanchayat> }) =>
      apiFetch<AdminPanchayat>(`/admin/panchayats/${id}/`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "panchayats"] });
    },
  });
}

export function useAdminFacilities(panchayatId?: string) {
  const qs = panchayatId ? `?panchayat=${encodeURIComponent(panchayatId)}` : "";
  return useQuery({
    queryKey: ["admin", "facilities", panchayatId],
    queryFn: () =>
      apiFetch<PaginatedResponse<AdminFacility>>(`/admin/facilities/${qs}`),
  });
}

export function useCreateAdminFacility() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      apiFetch<AdminFacility>("/admin/facilities/", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "facilities"] });
      qc.invalidateQueries({ queryKey: ["admin", "panchayats"] });
    },
  });
}

export function useAdminWorks(panchayatId?: string) {
  const qs = panchayatId ? `?panchayat=${encodeURIComponent(panchayatId)}` : "";
  return useQuery({
    queryKey: ["admin", "works", panchayatId],
    queryFn: () => apiFetch<PaginatedResponse<AdminWork>>(`/admin/works/${qs}`),
  });
}

export function useCreateAdminWork() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      apiFetch<AdminWork>("/admin/works/", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "works"] });
      qc.invalidateQueries({ queryKey: ["admin", "panchayats"] });
    },
  });
}

export function useAdminAnnouncements(panchayatId?: string) {
  const qs = panchayatId ? `?panchayat=${encodeURIComponent(panchayatId)}` : "";
  return useQuery({
    queryKey: ["admin", "announcements", panchayatId],
    queryFn: () =>
      apiFetch<PaginatedResponse<AdminAnnouncement>>(`/admin/announcements/${qs}`),
  });
}

export function useCreateAdminAnnouncement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      apiFetch<AdminAnnouncement>("/admin/announcements/", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "announcements"] });
    },
  });
}

export function useAdminAttachments(entityType: string, entityId: string | undefined) {
  return useQuery({
    queryKey: ["admin", "attachments", entityType, entityId],
    enabled: Boolean(entityId),
    queryFn: () =>
      apiFetch<AdminAttachmentItem[]>(
        `/admin/attachments/?entity_type=${encodeURIComponent(entityType)}&entity_id=${encodeURIComponent(entityId!)}`,
      ),
  });
}

export function useUploadAdminAttachment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      entityType,
      entityId,
      file,
    }: {
      entityType: string;
      entityId: string;
      file: File;
    }) => {
      const formData = new FormData();
      formData.append("entity_type", entityType);
      formData.append("entity_id", entityId);
      formData.append("file", file);
      return apiFetch<AdminAttachmentItem>("/admin/attachments/", {
        method: "POST",
        body: formData,
      });
    },
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({
        queryKey: ["admin", "attachments", vars.entityType, vars.entityId],
      });
    },
  });
}
