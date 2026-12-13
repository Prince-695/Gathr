import { useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import type { LoginInput, RegisterInput } from "@nocturne/shared";
import { getErrorMessage } from "@/services/apiClient";
import { authService } from "@/services/authService";
import { useAuthStore } from "@/stores/authStore";

export function useSessionHydration() {
  const setSession = useAuthStore((s) => s.setSession);
  const clearSession = useAuthStore((s) => s.clearSession);

  useEffect(() => {
    let active = true;
    authService
      .refresh()
      .then((payload) => {
        if (active) {
          setSession(payload.user, payload.accessToken);
        }
      })
      .catch(() => {
        if (active) {
          clearSession();
        }
      });

    return () => {
      active = false;
    };
  }, [setSession, clearSession]);
}

export function useRegisterMutation() {
  const setSession = useAuthStore((s) => s.setSession);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: RegisterInput) => authService.register(input),
    onSuccess: (data) => {
      setSession(data.user, data.accessToken);
      queryClient.clear();
      toast.success(`Welcome to NOCTURNE, ${data.user.name}`);
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useLoginMutation() {
  const setSession = useAuthStore((s) => s.setSession);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: LoginInput) => authService.login(input),
    onSuccess: (data) => {
      setSession(data.user, data.accessToken);
      queryClient.clear();
      toast.success(`Signed in as ${data.user.name}`);
    },
    onError: (err) => {
      toast.error(getErrorMessage(err));
    },
  });
}

export function useLogoutMutation() {
  const clearSession = useAuthStore((s) => s.clearSession);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => authService.logout(),
    onSettled: () => {
      clearSession();
      queryClient.clear();
      toast.success("Signed out successfully");
    },
  });
}
