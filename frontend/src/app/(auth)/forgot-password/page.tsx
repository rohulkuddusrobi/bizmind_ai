import type { Metadata } from "next";

import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form";

export const metadata: Metadata = {
  title: "Forgot password",
  description: "Request a secure password reset link for your BizMind AI account.",
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordForm />;
}
