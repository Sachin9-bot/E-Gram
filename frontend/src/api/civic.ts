import { useQuery } from "@tanstack/react-query";
import { apiFetch, buildQueryString } from "./client";
import type { PaginatedResponse } from "./directory";
import type { VerificationStatus, VisibilityLevel } from "./types";

export interface PublicAttachmentItem {
  id: string;
  original_filename: string;
  mime_type: string;
  file_size_bytes: number;
  uploaded_at: string;
  download_url: string;
}

export interface FacilityCategoryItem {
  id: string;
  slug: string;
  name_en: string;
  name_ta: string;
  icon_name: string;
  display_order: number;
}

export type FacilityOperationalStatus =
  | "functional"
  | "partial"
  | "non_functional"
  | "not_available";

export interface PublicFacilityItem {
  id: string;
  panchayat_id: string;
  panchayat_name_en: string;
  panchayat_name_ta: string;
  block_name_en: string;
  block_name_ta: string;
  category_slug: string;
  category_name_en: string;
  category_name_ta: string;
  name_en: string;
  name_ta: string;
  description_en: string;
  description_ta: string;
  operational_status: FacilityOperationalStatus;
  location_text: string;
  verification_status: VerificationStatus;
  visibility: VisibilityLevel;
  source_name: string | null;
  source_url: string | null;
  retrieved_at: string | null;
  last_updated_at: string;
  attachments: PublicAttachmentItem[];
}

export type WorkStatus =
  | "planned"
  | "in_progress"
  | "completed"
  | "halted"
  | "not_available";

export interface PublicDevelopmentWorkItem {
  id: string;
  panchayat_id: string;
  panchayat_name_en: string;
  panchayat_name_ta: string;
  block_name_en: string;
  block_name_ta: string;
  work_code: string;
  title_en: string;
  title_ta: string;
  category: string;
  financial_year: string;
  work_status: WorkStatus;
  sanctioned_amount_inr: string | null;
  scheme_name: string;
  start_date: string | null;
  completion_date: string | null;
  verification_status: VerificationStatus;
  visibility: VisibilityLevel;
  source_name: string | null;
  source_url: string | null;
  retrieved_at: string | null;
  last_updated_at: string;
  attachments: PublicAttachmentItem[];
}

export type AnnouncementType = "general" | "grama_sabha" | "public_notice";

export interface PublicAnnouncementItem {
  id: string;
  district_name_en: string;
  district_name_ta: string;
  panchayat_id: string | null;
  panchayat_name_en: string | null;
  panchayat_name_ta: string | null;
  announcement_type: AnnouncementType;
  title_en: string;
  title_ta: string;
  summary_en: string;
  summary_ta: string;
  event_date: string | null;
  event_venue: string;
  official_notice_url: string;
  expires_at: string | null;
  verification_status: VerificationStatus;
  visibility: VisibilityLevel;
  source_name: string | null;
  source_url: string | null;
  retrieved_at: string | null;
  last_updated_at: string;
  attachments: PublicAttachmentItem[];
}

export interface PublicSchemeItem {
  id: string;
  title_en: string;
  title_ta: string;
  department_name: string;
  summary_en: string;
  summary_ta: string;
  eligibility_notes_en: string;
  eligibility_notes_ta: string;
  official_url: string;
  verification_status: VerificationStatus;
  visibility: VisibilityLevel;
  source_name: string | null;
  source_url: string | null;
  retrieved_at: string | null;
  last_updated_at: string;
}

export function useFacilityCategories() {
  return useQuery({
    queryKey: ["public", "facility-categories"],
    queryFn: () => apiFetch<FacilityCategoryItem[]>("/public/facility-categories/"),
  });
}

export function usePublicFacilities(params: {
  includeDemo: boolean;
  panchayat?: string;
  block?: string;
  category?: string;
  operationalStatus?: string;
  search?: string;
  page?: number;
}) {
  const query = buildQueryString({
    include_demo: params.includeDemo,
    panchayat: params.panchayat,
    block: params.block,
    category: params.category,
    operational_status: params.operationalStatus,
    search: params.search?.trim(),
    page: params.page,
  });
  return useQuery({
    queryKey: ["public", "facilities", query],
    queryFn: () =>
      apiFetch<PaginatedResponse<PublicFacilityItem>>(`/public/facilities/${query}`),
  });
}

export function usePublicWorks(params: {
  includeDemo: boolean;
  panchayat?: string;
  block?: string;
  workStatus?: string;
  financialYear?: string;
  search?: string;
  page?: number;
}) {
  const query = buildQueryString({
    include_demo: params.includeDemo,
    panchayat: params.panchayat,
    block: params.block,
    work_status: params.workStatus,
    financial_year: params.financialYear,
    search: params.search?.trim(),
    page: params.page,
  });
  return useQuery({
    queryKey: ["public", "works", query],
    queryFn: () =>
      apiFetch<PaginatedResponse<PublicDevelopmentWorkItem>>(`/public/works/${query}`),
  });
}

export function usePublicAnnouncements(params: {
  includeDemo: boolean;
  panchayat?: string;
  block?: string;
  announcementType?: string;
  search?: string;
  page?: number;
}) {
  const query = buildQueryString({
    include_demo: params.includeDemo,
    panchayat: params.panchayat,
    block: params.block,
    announcement_type: params.announcementType,
    search: params.search?.trim(),
    page: params.page,
  });
  return useQuery({
    queryKey: ["public", "announcements", query],
    queryFn: () =>
      apiFetch<PaginatedResponse<PublicAnnouncementItem>>(
        `/public/announcements/${query}`,
      ),
  });
}

export function usePublicSchemes(params: {
  includeDemo: boolean;
  search?: string;
  page?: number;
}) {
  const query = buildQueryString({
    include_demo: params.includeDemo,
    search: params.search?.trim(),
    page: params.page,
  });
  return useQuery({
    queryKey: ["public", "schemes", query],
    queryFn: () =>
      apiFetch<PaginatedResponse<PublicSchemeItem>>(`/public/schemes/${query}`),
  });
}
