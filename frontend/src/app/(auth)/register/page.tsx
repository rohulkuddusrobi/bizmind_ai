import type { Metadata } from "next";

import { RegisterForm } from "@/features/auth/components/register-form";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create your BizMind AI account and bring sales, expenses, inventory and insights together.",
};

export default function RegisterPage() {
  return <RegisterForm />;
}
