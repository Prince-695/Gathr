import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, UserPlus } from "lucide-react";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { registerSchema, type RegisterInput } from "@nocturne/shared";
import { NocturneLogo } from "@/components/domain";
import { Button, Input, Label } from "@/components/ui";
import { useRegisterMutation } from "@/hooks/useAuth";
import { getErrorMessage } from "@/services/apiClient";

export function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const registerMutation = useRegisterMutation();

  const fromPath =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? "/dashboard";

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
  });

  const onSubmit = (values: RegisterInput) => {
    registerMutation.mutate(values, {
      onSuccess: () => {
        navigate(fromPath, { replace: true });
      },
    });
  };

  return (
    <div className="flex min-h-[calc(100vh-144px)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-white/[0.1] bg-[#121722] p-8 shadow-[0_24px_64px_-16px_rgba(0,0,0,0.85)]">
        <div className="mb-6">
          <NocturneLogo />
          <h1 className="mt-6 font-display text-2xl font-bold text-[#F5F3EE]">
            Create your account
          </h1>
          <p className="mt-1 text-sm text-[#A1A7B4]">
            Join NOCTURNE to reserve tickets and manage upcoming bookings.
          </p>
        </div>

        {registerMutation.isError && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-[#F16D76]/35 bg-[#F16D76]/10 px-4 py-3 text-xs text-[#F16D76]"
          >
            {getErrorMessage(registerMutation.error)}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div>
            <Label htmlFor="register-name" className="mb-1.5 block">
              Full Name
            </Label>
            <Input
              id="register-name"
              autoComplete="name"
              placeholder="Elena Vance"
              error={errors.name?.message}
              {...register("name")}
            />
            {errors.name && <p className="mt-1 text-xs text-[#F16D76]">{errors.name.message}</p>}
          </div>

          <div>
            <Label htmlFor="register-email" className="mb-1.5 block">
              Email Address
            </Label>
            <Input
              id="register-email"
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
            <Label htmlFor="register-password" className="mb-1.5 block">
              Password
            </Label>
            <div className="relative">
              <Input
                id="register-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Min 8 chars, upper, lower, number"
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

          <Button
            type="submit"
            size="lg"
            className="mt-2 w-full"
            isLoading={registerMutation.isPending}
          >
            <UserPlus className="h-4 w-4" />
            Create Account
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-[#A1A7B4]">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-[#C6F36A] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
