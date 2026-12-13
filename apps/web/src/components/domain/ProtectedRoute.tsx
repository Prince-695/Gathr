import { Navigate, Outlet, useLocation } from "react-router-dom";
import type { UserRole } from "@nocturne/shared";
import { Skeleton } from "@/components/ui";
import { useAuthStore } from "@/stores/authStore";

export function ProtectedRoute({ allowedRoles }: { allowedRoles?: UserRole[] }) {
  const user = useAuthStore((s) => s.user);
  const isHydrating = useAuthStore((s) => s.isHydrating);
  const location = useLocation();

  if (isHydrating) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="mt-6 h-56 w-full" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
