"use client";

import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, CheckCircle2, Loader2, MailCheck, TriangleAlert } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { getErrorMessage } from "@/lib/api-error";
import { forgotPasswordSchema, type ForgotPasswordFormValues } from "@/schemas/auth";
import { authService } from "@/services";

export function ForgotPasswordForm() {
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  async function onSubmit(values: ForgotPasswordFormValues) {
    setSubmitting(true);
    setFormError(null);
    try {
      await authService.forgotPassword({ email: values.email });
      setSentTo(values.email.trim().toLowerCase());
      toast.success("Check your inbox", {
        description: "If an account exists for that email, a reset link is on its way. (Preview only — no email is sent.)",
      });
    } catch (error) {
      const message = getErrorMessage(error, "We could not start the reset. Please try again.");
      setFormError(message);
      toast.error("Request failed", { description: message });
    } finally {
      setSubmitting(false);
    }
  }

  if (sentTo) {
    return (
      <div>
        <div className="flex flex-col items-center text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
            <MailCheck className="size-7" aria-hidden="true" />
          </span>
          <h1 className="mt-5 font-heading text-2xl font-bold tracking-[-0.03em] text-slate-900 sm:text-3xl">
            Check your inbox
          </h1>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-slate-600">
            If an account exists for{" "}
            <span className="font-semibold break-all text-slate-900">{sentTo}</span>, we have
            started a password reset. The link will expire after 30 minutes.
          </p>
        </div>

        <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs leading-relaxed text-amber-900">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-amber-700" aria-hidden="true" />
          <p>
            <span className="font-semibold">Preview note:</span> no email was actually sent. The
            real reset email is delivered once the Django authentication service is connected.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="lg"
          className="mt-6 h-11 w-full"
          onClick={() => {
            setSentTo(null);
            reset({ email: "" });
          }}
        >
          Use a different email
        </Button>

        <p className="mt-6 text-center text-sm text-slate-600">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to sign in
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-7">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <MailCheck className="size-6" aria-hidden="true" />
        </span>
        <h1 className="mt-5 font-heading text-3xl font-bold tracking-[-0.03em] text-slate-900">
          Forgot your password?
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Enter the email address linked to your BizMind AI account and we will send you a secure
          link to choose a new password.
        </p>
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
        <FieldGroup>
          <Field data-invalid={!!errors.email}>
            <FieldLabel htmlFor="forgot-email">Email address</FieldLabel>
            <Input
              id="forgot-email"
              type="email"
              autoComplete="email"
              placeholder="you@yourbusiness.com"
              className="h-11 px-3.5 text-base md:text-sm"
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? "forgot-email-error" : "forgot-email-hint"}
              {...register("email")}
            />
            {!errors.email && (
              <FieldDescription id="forgot-email-hint">
                Use the email you signed up with.
              </FieldDescription>
            )}
            <FieldError id="forgot-email-error" errors={[errors.email]} />
          </Field>
        </FieldGroup>

        <Button type="submit" size="lg" className="mt-6 h-11 w-full" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Sending reset link…
            </>
          ) : (
            "Send reset link"
          )}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 rounded-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to sign in
        </Link>
      </p>

      <p className="mt-4 text-center text-xs leading-relaxed text-slate-500">
        Preview only: no email is sent. Remember the demo account uses the credentials shown on the
        sign-in page.
      </p>
    </div>
  );
}
