import type { UserRole } from "@nocturne/shared";

declare global {
  namespace Express {
    interface UserContext {
      id: string;
      email: string;
      name: string;
      role: UserRole;
    }

    interface Request {
      user?: UserContext;
    }
  }
}

export {};
