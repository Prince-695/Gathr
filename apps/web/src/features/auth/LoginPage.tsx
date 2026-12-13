import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Lock } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { loginSchema, type LoginInput } from "@nocturne/shared";
import { NocturneLogo } from "@/components/domain";
import { Button, Input, Label } from "@/components/ui";
import { useLoginMutation } from "@/hooks/useAuth";
import { getErrorMessage } from "@/services/apiClient";

export function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const loginMutation = useLoginMutation();

  const fromPath =
    (location.state as { from?: { pathname?: string; search?: string } } | null)?.from?.pathname ??
    "/dashboard";

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = (values: LoginInput) => {
    loginMutation.mutate(values, {
      onSuccess: (payload) => {
        if (payload.user.role === "ADMIN" && fromPath === "/dashboard") {
          navigate("/admin", { replace: true });
          return;
        }
        navigate(fromPath, { replace: true });
      },
    });
  };

  return (
    <div className="flex min-h-[calc(100vh-144px)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-white/[0.1] bg-[#121722] p-8 shadow-[0_24px_64px_-16px_rgba(0,0,0,0.85)]">
        <div className="mb-6">
          <NocturneLogo />
          <h1 className="mt-6 font-display text-2xl font-bold text-[#F5F3EE]">Welcome back</h1>
          <p className="mt-1 text-sm text-[#A1A7B4]">
            Sign in to reserve seats and manage your bookings.
          </p>
        </div>

        {loginMutation.isError && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-[#F16D76]/35 bg-[#F16D76]/10 px-4 py-3 text-xs text-[#F16D76]"
          >
            {getErrorMessage(loginMutation.error)}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div>
            <Label htmlFor="login-email" className="mb-1.5 block">
              Email Address
            </Label>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="elena@nocturne.events"
              error={errors.email?.message}
              {...register("email")}
            />
            {errors.email && (
              <p className="mt-1 text-xs text-[#F16D76]">{errors.email.message}</p>
            )}
          </div>

          <div>
            <Label htmlFor="login-password" className="mb-1.5 block">
              Password
            </Label>
            <div className="relative">
              <Input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="••••••••"
                className="pr-10"
                error={errors.password?.message}
                {...register("password")}
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#A1A7B4] hover:text-[#F5F3EE]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1 text-xs text-[#F16D76]">{errors.password.message}</p>
            )}
          </div>

          <Button type="submit" size="lg" className="mt-2 w-full" isLoading={loginMutation.isPending}>
            <Lock className="h-4 w-4" />
            Sign In
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-[#A1A7B4]">
          New to NOCTURNE?{" "}
          <Link to="/register" className="font-semibold text-[#C6F36A] hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
