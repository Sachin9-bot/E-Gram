import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useCurrentUser } from "@/api/auth";
import { LoadingState } from "@/components/common/StateView";

export function RequireAuth() {
  const { data: user, isLoading } = useCurrentUser();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <LoadingState />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}
