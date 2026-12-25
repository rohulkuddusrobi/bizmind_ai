import { apiRequest } from "./http-client";
import type {
  AuthService,
  AuthSession,
  AuthTokens,
  ChangePasswordPayload,
  ForgotPasswordPayload,
  LoginPayload,
  MessageResponse,
  ProfileUpdatePayload,
  RefreshPayload,
  RegisterPayload,
  User,
} from "@/types";

const BASE = "/auth";

export const authApiService: AuthService = {
  login(payload: LoginPayload) {
    return apiRequest<AuthSession>(`${BASE}/login`, { method: "POST", body: payload });
  },
  register(payload: RegisterPayload) {
    return apiRequest<AuthSession>(`${BASE}/register`, { method: "POST", body: payload });
  },
  forgotPassword(payload: ForgotPasswordPayload) {
    return apiRequest<MessageResponse>(`${BASE}/forgot-password`, {
      method: "POST",
      body: payload,
    });
  },
  refresh(payload: RefreshPayload) {
    return apiRequest<AuthTokens>(`${BASE}/refresh`, { method: "POST", body: payload });
  },
  logout() {
    return apiRequest<MessageResponse>(`${BASE}/logout`, { method: "POST" });
  },
  getProfile() {
    return apiRequest<User>(`${BASE}/me`);
  },
  updateProfile(payload: ProfileUpdatePayload) {
    return apiRequest<User>(`${BASE}/me`, { method: "PATCH", body: payload });
  },
  changePassword(payload: ChangePasswordPayload) {
    return apiRequest<MessageResponse>(`${BASE}/change-password`, {
      method: "POST",
      body: payload,
    });
  },
};
