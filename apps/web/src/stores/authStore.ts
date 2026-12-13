import { create } from "zustand";
import type { AuthUserDto } from "@nocturne/shared";

interface AuthState {
  user: AuthUserDto | null;
  accessToken: string | null;
  isHydrating: boolean;
  setSession: (user: AuthUserDto, accessToken: string) => void;
  clearSession: () => void;
  setHydrating: (hydrating: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  accessToken: null,
  isHydrating: true,
  setSession: (user, accessToken) => set({ user, accessToken, isHydrating: false }),
  clearSession: () => set({ user: null, accessToken: null, isHydrating: false }),
  setHydrating: (isHydrating) => set({ isHydrating }),
}));
