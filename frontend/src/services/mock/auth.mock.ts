import { DEMO_CREDENTIALS } from "@/config/demo";
import { ApiError } from "@/lib/api-error";
import type {
  AuthService,
  AuthSession,
  AuthTokens,
  ForgotPasswordPayload,
  LoginPayload,
  MessageResponse,
  ProfileUpdatePayload,
  RefreshPayload,
  RegisterPayload,
  User,
} from "@/types";

import { DEMO_USER } from "./data/businesses";
import { mockDelay } from "./mock-utils";

/**
 * Demo-only auth mock. Tokens are opaque placeholders and are never sent to a
 * real server. Replace with the Django JWT implementation before production.
 */
function createSession(user: User): AuthSession {
  const now = Date.now();
  const tokens: AuthTokens = {
    access_token: `demo-access.${now}`,
    refresh_token: `demo-refresh.${now}`,
    token_type: "Bearer",
    expires_in: 3600,
  };
  return { user, tokens };
}

let demoProfile: User = { ...DEMO_USER };

export const authMockService: AuthService = {
  async login(payload: LoginPayload): Promise<AuthSession> {
    await mockDelay();
    const emailMatches =
      payload.email.trim().toLowerCase() === DEMO_CREDENTIALS.email.toLowerCase();
    if (!emailMatches || payload.password !== DEMO_CREDENTIALS.password) {
      throw new ApiError({
        code: "INVALID_CREDENTIALS",
        status: 401,
        message: "Email or password is incorrect. Use the demo credentials shown below.",
      });
    }
    if (demoProfile.email.toLowerCase() !== DEMO_CREDENTIALS.email.toLowerCase()) {
      demoProfile = { ...DEMO_USER };
    }
    return createSession(demoProfile);
  },

  async register(payload: RegisterPayload): Promise<AuthSession> {
    await mockDelay();
    if (payload.email.trim().toLowerCase() === DEMO_CREDENTIALS.email.toLowerCase()) {
      throw new ApiError({
        code: "EMAIL_ALREADY_EXISTS",
        status: 409,
        message: "An account with this email already exists.",
        details: [{ field: "email", code: "unique", message: "This email is already registered." }],
      });
    }
    const user: User = {
      ...DEMO_USER,
      id: `demo-${Date.now()}`,
      full_name: payload.full_name.trim(),
      email: payload.email.trim().toLowerCase(),
      phone: null,
      created_at: new Date().toISOString(),
    };
    demoProfile = user;
    return createSession(user);
  },

  async forgotPassword(payload: ForgotPasswordPayload): Promise<MessageResponse> {
    await mockDelay();
    return {
      message: `If an account exists for ${payload.email.trim().toLowerCase()}, a password reset link is on its way. This is a demo preview — no email was sent.`,
    };
  },

  async refresh(_payload: RefreshPayload): Promise<AuthTokens> {
    void _payload;
    await mockDelay(200);
    const now = Date.now();
    return {
      access_token: `demo-access.${now}`,
      refresh_token: `demo-refresh.${now}`,
      token_type: "Bearer",
      expires_in: 3600,
    };
  },

  async logout(): Promise<MessageResponse> {
    await mockDelay(200);
    return { message: "Signed out of the demo workspace." };
  },

  async getProfile(): Promise<User> {
    await mockDelay(250);
    return demoProfile;
  },

  async updateProfile(payload: ProfileUpdatePayload): Promise<User> {
    await mockDelay();
    demoProfile = {
      ...demoProfile,
      full_name: payload.full_name?.trim() || demoProfile.full_name,
      phone: payload.phone === undefined ? demoProfile.phone : payload.phone,
      avatar_url: payload.avatar_url === undefined ? demoProfile.avatar_url : payload.avatar_url,
    };
    return demoProfile;
  },

  async changePassword(): Promise<MessageResponse> {
    await mockDelay();
    throw new ApiError({
      code: "DEMO_NOT_AVAILABLE",
      status: 501,
      message: "Password changes require the Django authentication API.",
    });
  },
};
