import { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { CitizenLayout } from "@/components/layout/CitizenLayout";
import { LoadingState } from "@/components/common/StateView";
import { HomePage } from "@/features/citizen/HomePage";

const BlocksPage = lazy(() =>
  import("@/features/citizen/BlocksPage").then((m) => ({ default: m.BlocksPage })),
);
const PanchayatsPage = lazy(() =>
  import("@/features/citizen/PanchayatsPage").then((m) => ({
    default: m.PanchayatsPage,
  })),
);
const PanchayatProfilePage = lazy(() =>
  import("@/features/citizen/PanchayatProfilePage").then((m) => ({
    default: m.PanchayatProfilePage,
  })),
);
const FacilitiesPage = lazy(() =>
  import("@/features/citizen/FacilitiesPage").then((m) => ({
    default: m.FacilitiesPage,
  })),
);
const WorksPage = lazy(() =>
  import("@/features/citizen/WorksPage").then((m) => ({ default: m.WorksPage })),
);
const AnnouncementsPage = lazy(() =>
  import("@/features/citizen/AnnouncementsPage").then((m) => ({
    default: m.AnnouncementsPage,
  })),
);
const SchemesPage = lazy(() =>
  import("@/features/citizen/SchemesPage").then((m) => ({
    default: m.SchemesPage,
  })),
);
const AboutPolicyPage = lazy(() =>
  import("@/features/citizen/AboutPolicyPage").then((m) => ({
    default: m.AboutPolicyPage,
  })),
);

const LoginPage = lazy(() =>
  import("@/features/auth/LoginPage").then((m) => ({ default: m.LoginPage })),
);
const RequireAuth = lazy(() =>
  import("@/features/auth/RequireAuth").then((m) => ({ default: m.RequireAuth })),
);
const AdminLayout = lazy(() =>
  import("@/components/layout/AdminLayout").then((m) => ({
    default: m.AdminLayout,
  })),
);
const AdminWorkspacePage = lazy(() =>
  import("@/features/admin/AdminWorkspacePage").then((m) => ({
    default: m.AdminWorkspacePage,
  })),
);
const PanchayatAdminPage = lazy(() =>
  import("@/features/panchayat_admin/PanchayatAdminPage").then((m) => ({
    default: m.PanchayatAdminPage,
  })),
);
const BlockAdminPage = lazy(() =>
  import("@/features/block_admin/BlockAdminPage").then((m) => ({
    default: m.BlockAdminPage,
  })),
);
const DistrictDashboardPage = lazy(() =>
  import("@/features/district_admin/DistrictDashboardPage").then((m) => ({
    default: m.DistrictDashboardPage,
  })),
);
const SuperAdminPage = lazy(() =>
  import("@/features/super_admin/SuperAdminPage").then((m) => ({
    default: m.SuperAdminPage,
  })),
);

export function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense
        fallback={
          <div className="max-w-7xl mx-auto p-6">
            <LoadingState />
          </div>
        }
      >
        <Routes>
          <Route element={<CitizenLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/blocks" element={<BlocksPage />} />
            <Route path="/panchayats" element={<PanchayatsPage />} />
            <Route path="/panchayats/:id" element={<PanchayatProfilePage />} />
            <Route path="/facilities" element={<FacilitiesPage />} />
            <Route path="/works" element={<WorksPage />} />
            <Route path="/announcements" element={<AnnouncementsPage />} />
            <Route path="/schemes" element={<SchemesPage />} />
            <Route path="/about" element={<AboutPolicyPage />} />
          </Route>

          <Route path="/admin/login" element={<LoginPage />} />

          <Route element={<RequireAuth />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminWorkspacePage />} />
              <Route path="panchayat" element={<PanchayatAdminPage />} />
              <Route path="block" element={<BlockAdminPage />} />
              <Route path="district" element={<DistrictDashboardPage />} />
              <Route path="super" element={<SuperAdminPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
