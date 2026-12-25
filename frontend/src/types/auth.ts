import type { PaginationParams } from "./api";
import type { UUID } from "./common";

/* ------------------------------- Auth ---------------------------------- */

export interface User {
  id: UUID;
  full_name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface UserSummary {
  id: UUID;
  full_name: string;
  email: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  full_name: string;
  email: string;
  password: string;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  token_type: "Bearer";
  /** Access-token lifetime in seconds. */
  expires_in: number;
}

export interface AuthSession {
  user: User;
  tokens: AuthTokens;
}

export interface MessageResponse {
  message: string;
}

export interface RefreshPayload {
  refresh_token: string;
}

export interface ProfileUpdatePayload {
  full_name?: string;
  phone?: string | null;
  avatar_url?: string | null;
}

export interface ChangePasswordPayload {
  current_password: string;
  new_password: string;
}

/* ----------------------------- Permissions ----------------------------- */

/**
 * UI permission identifiers. These only shape what the interface offers to a
 * member — the backend independently authorizes every request.
 */
export type Permission =
  | "dashboard:view"
  | "products:view"
  | "products:manage"
  | "categories:manage"
  | "sales:view"
  | "sales:manage"
  | "expenses:view"
  | "expenses:manage"
  | "inventory:view"
  | "inventory:manage"
  | "imports:manage"
  | "analytics:view"
  | "assistant:use"
  | "notifications:view"
  | "settings:view"
  | "settings:manage"
  | "members:manage";

/* ------------------------------ Services ------------------------------- */

export interface AuthService {
  login(payload: LoginPayload): Promise<AuthSession>;
  register(payload: RegisterPayload): Promise<AuthSession>;
  forgotPassword(payload: ForgotPasswordPayload): Promise<MessageResponse>;
  refresh(payload: RefreshPayload): Promise<AuthTokens>;
  logout(): Promise<MessageResponse>;
  getProfile(): Promise<User>;
  updateProfile(payload: ProfileUpdatePayload): Promise<User>;
  changePassword(payload: ChangePasswordPayload): Promise<MessageResponse>;
}

export interface UserListParams extends PaginationParams {
  search?: string;
}
