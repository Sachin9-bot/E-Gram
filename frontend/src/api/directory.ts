import { useQuery } from "@tanstack/react-query";
import { apiFetch, buildQueryString } from "./client";
import type { VerificationStatus, VisibilityLevel } from "./types";

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export interface PublicMeta {
  district_name_en: string | null;
  district_name_ta: string | null;
  district_lgd_code: string | null;
  counts_verified: boolean;
  verified_public_blocks: number;
  verified_public_panchayats: number;
  demo_blocks: number;
  demo_panchayats: number;
  demo_mode_enabled: boolean;
  stale_record_days: number;
  prototype_disclaimer: string;
}

export interface PublicBlockItem {
  id: string;
  lgd_code: string;
  official_lgd_code?: string;
  internal_code?: string;
  effective_date?: string | null;
  name_en: string;
  name_ta: string;
  headquarters_en: string;
  headquarters_ta: string;
  expected_panchayat_count: number | null;
  counts_verified: boolean;
  panchayat_count: number;
  verification_status: VerificationStatus;
  visibility: VisibilityLevel;
  source_name: string | null;
  source_type: string | null;
  source_url: string | null;
  retrieved_at: string | null;
  last_updated_at: string;
}

export interface PublicPanchayatItem {
  id: string;
  lgd_code: string;
  official_lgd_code?: string;
  internal_code?: string;
  effective_date?: string | null;
  habitations_count?: number | null;
  wards_count?: number | null;
  name_en: string;
  name_ta: string;
  block_id: string;
  block_name_en: string;
  block_name_ta: string;
  block_lgd_code: string;
  verification_status: VerificationStatus;
  visibility: VisibilityLevel;
  is_stale: boolean;
  source_name: string | null;
  source_type: string | null;
  source_url: string | null;
  retrieved_at: string | null;
  last_updated_at: string;
}

export interface PublicPanchayatDetail extends PublicPanchayatItem {
  district_name_en: string;
  district_name_ta: string;
  overview_en: string;
  overview_ta: string;
  office_address: string;
  latitude: string | null;
  longitude: string | null;
  official_portal_url: string;
  source_published_at: string | null;
  verified_at: string | null;
  verified_facilities_count: number;
  verified_works_count: number;
  verified_announcements_count: number;
}

export function usePublicMeta() {
  return useQuery({
    queryKey: ["public", "meta"],
    queryFn: () => apiFetch<PublicMeta>("/public/meta/"),
  });
}

export function usePublicBlocks(params: {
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
    queryKey: ["public", "blocks", query],
    queryFn: () => apiFetch<PaginatedResponse<PublicBlockItem>>(`/public/blocks/${query}`),
  });
}

export function usePublicPanchayats(params: {
  includeDemo: boolean;
  search?: string;
  block?: string;
  page?: number;
}) {
  const query = buildQueryString({
    include_demo: params.includeDemo,
    search: params.search?.trim(),
    block: params.block,
    page: params.page,
  });
  return useQuery({
    queryKey: ["public", "panchayats", query],
    queryFn: () =>
      apiFetch<PaginatedResponse<PublicPanchayatItem>>(`/public/panchayats/${query}`),
  });
}

export function usePublicPanchayatDetail(id: string | undefined, includeDemo: boolean) {
  const query = buildQueryString({ include_demo: includeDemo });
  return useQuery({
    queryKey: ["public", "panchayat", id, includeDemo],
    enabled: Boolean(id),
    queryFn: () =>
      apiFetch<PublicPanchayatDetail>(`/public/panchayats/${id}/${query}`),
  });
}
