"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, KeyRound, Loader2, TriangleAlert } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { DEMO_CREDENTIALS } from "@/config/demo";
import { getErrorMessage } from "@/lib/api-error";
import { loginSchema, type LoginFormValues } from "@/schemas/auth";
import { authService } from "@/services";

import { PasswordInput } from "./password-input";

export function LoginForm() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "", remember: true },
  });

  function fillDemoCredentials() {
    setValue("email", DEMO_CREDENTIALS.email, { shouldValidate: true, shouldDirty: true });
    setValue("password", DEMO_CREDENTIALS.password, { shouldValidate: true, shouldDirty: true });
    setFormError(null);
    toast.info("Demo credentials filled in", {
      description: "Press Sign in to open the preview workspace.",
    });
  }

  async function onSubmit(values: LoginFormValues) {
    setSubmitting(true);
    setFormError(null);
    try {
      const session = await authService.login({ email: values.email, password: values.password });
      toast.success(`Welcome back, ${session.user.full_name.split(" ")[0]}`, {
        description: "Opening your Business Overview.",
      });
      router.push("/dashboard");
    } catch (error) {
      const message = getErrorMessage(
        error,
        "We could not sign you in. Check your details and try again.",
      );
      setFormError(message);
      toast.error("Sign in failed", { description: message });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <div className="mb-7">
        <p className="text-xs font-semibold tracking-[0.16em] text-blue-700 uppercase">Welcome back</p>
        <h1 className="mt-2 font-heading text-3xl font-bold tracking-[-0.03em] text-slate-900">
          Sign in to your workspace
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Pick up where you left off with your sales, stock and insights.
        </p>
      </div>

      {/* Demo credentials */}
      <div className="mb-6 rounded-xl border border-blue-100 bg-blue-50/70 p-4">
        <div className="flex items-start gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-blue-600 shadow-card">
            <KeyRound className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-blue-950">Demo credentials</p>
            <dl className="mt-2 space-y-1 text-xs text-blue-900/80">
              <div className="flex flex-wrap gap-x-2">
                <dt className="font-medium">Email</dt>
                <dd className="font-mono break-all">{DEMO_CREDENTIALS.email}</dd>
              </div>
              <div className="flex flex-wrap gap-x-2">
                <dt className="font-medium">Password</dt>
                <dd className="font-mono">{DEMO_CREDENTIALS.password}</dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={fillDemoCredentials}
              className="mt-2.5 inline-flex items-center gap-1 rounded-md text-xs font-semibold text-blue-700 underline-offset-4 transition-colors hover:text-blue-900 hover:underline focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
            >
              Fill demo details
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {formError && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{formError}</p>
        </div>
      )}

      <form noValidate onSubmit={handleSubmit(onSubmit)}>
        <FieldGroup className="gap-5">
          <Field data-invalid={!!errors.email}>
            <FieldLabel htmlFor="login-email">Email address</FieldLabel>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="you@yourbusiness.com"
              className="h-11 px-3.5 text-base md:text-sm"
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? "login-email-error" : undefined}
              {...register("email")}
            />
            <FieldError id="login-email-error" errors={[errors.email]} />
          </Field>

          <Field data-invalid={!!errors.password}>
            <div className="flex items-center justify-between gap-3">
              <FieldLabel htmlFor="login-password">Password</FieldLabel>
              <Link
                href="/forgot-password"
                className="rounded-sm text-xs font-semibold text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
              >
                Forgot password?
              </Link>
            </div>
            <PasswordInput
              id="login-password"
              autoComplete="current-password"
              placeholder="Enter your password"
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? "login-password-error" : undefined}
              {...register("password")}
            />
            <FieldError id="login-password-error" errors={[errors.password]} />
          </Field>

          <Controller
            control={control}
            name="remember"
            render={({ field }) => (
              <div className="flex items-center gap-2.5">
                <Checkbox
                  id="login-remember"
                  checked={!!field.value}
                  onCheckedChange={(checked) => field.onChange(checked === true)}
                />
                <label
                  htmlFor="login-remember"
                  className="text-sm leading-none font-medium text-slate-700 select-none"
                >
                  Keep me signed in on this device
                </label>
              </div>
            )}
          />
        </FieldGroup>

        <Button type="submit" size="lg" className="mt-6 h-11 w-full" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Signing in…
            </>
          ) : (
            <>
              Sign in
              <ArrowRight className="size-4" aria-hidden="true" />
            </>
          )}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        New to BizMind AI?{" "}
        <Link
          href="/register"
          className="rounded-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
        >
          Create an account
        </Link>
      </p>

      <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-center text-xs leading-relaxed text-slate-500">
        Just browsing?{" "}
        <Link
          href="/dashboard"
          className="font-semibold text-slate-700 underline-offset-4 hover:text-primary hover:underline"
        >
          Open the demo dashboard
        </Link>{" "}
        without signing in.
      </div>
    </div>
  );
}
