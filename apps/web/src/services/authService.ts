import type {
  ApiSuccessResponse,
  AuthTokenPayloadDto,
  AuthUserDto,
  LoginInput,
  RegisterInput,
} from "@nocturne/shared";
import { apiClient } from "./apiClient";

export const authService = {
  async register(input: RegisterInput): Promise<AuthTokenPayloadDto> {
    const res = await apiClient.post<ApiSuccessResponse<AuthTokenPayloadDto>>(
      "/auth/register",
      input,
    );
    return res.data.data;
  },

  async login(input: LoginInput): Promise<AuthTokenPayloadDto> {
    const res = await apiClient.post<ApiSuccessResponse<AuthTokenPayloadDto>>(
      "/auth/login",
      input,
    );
    return res.data.data;
  },

  async refresh(): Promise<AuthTokenPayloadDto> {
    const res = await apiClient.post<ApiSuccessResponse<AuthTokenPayloadDto>>("/auth/refresh");
    return res.data.data;
  },

  async logout(): Promise<void> {
    await apiClient.post("/auth/logout");
  },

  async me(): Promise<AuthUserDto> {
    const res = await apiClient.get<ApiSuccessResponse<{ user: AuthUserDto }>>("/auth/me");
    return res.data.data.user;
  },
};
