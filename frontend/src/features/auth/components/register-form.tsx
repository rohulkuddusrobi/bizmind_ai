"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Loader2, TriangleAlert } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { getErrorMessage, toFieldErrors } from "@/lib/api-error";
import { registerSchema, type RegisterFormValues } from "@/schemas/auth";
import { authService } from "@/services";

import { PasswordInput } from "./password-input";

export function RegisterForm() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      full_name: "",
      email: "",
      password: "",
      confirm_password: "",
      accept_terms: undefined,
    },
  });

  async function onSubmit(values: RegisterFormValues) {
    setSubmitting(true);
    setFormError(null);
    try {
      const session = await authService.register({
        full_name: values.full_name,
        email: values.email,
        password: values.password,
      });
      toast.success(`Welcome to BizMind AI, ${session.user.full_name.split(" ")[0]}`, {
        description: "Your preview account is ready. Explore the demo workspace.",
      });
      router.push("/dashboard");
    } catch (error) {
      const message = getErrorMessage(error, "We could not create your account. Please try again.");
      const fieldErrors = toFieldErrors(error);
      let matched = false;
      for (const [field, fieldMessage] of Object.entries(fieldErrors)) {
        if (field === "full_name" || field === "email" || field === "password") {
          setError(field, { type: "server", message: fieldMessage });
          matched = true;
        }
      }
      if (!matched) setFormError(message);
      toast.error("Registration failed", { description: message });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <div className="mb-7">
        <p className="text-xs font-semibold tracking-[0.16em] text-blue-700 uppercase">Get started</p>
        <h1 className="mt-2 font-heading text-3xl font-bold tracking-[-0.03em] text-slate-900">
          Create your BizMind AI account
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Start with the preview workspace. No credit card required.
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
        <FieldGroup className="gap-5">
          <Field data-invalid={!!errors.full_name}>
            <FieldLabel htmlFor="register-name">Full name</FieldLabel>
            <Input
              id="register-name"
              autoComplete="name"
              placeholder="e.g. Nusrat Jahan"
              className="h-11 px-3.5 text-base md:text-sm"
              aria-invalid={!!errors.full_name}
              aria-describedby={errors.full_name ? "register-name-error" : undefined}
              {...register("full_name")}
            />
            <FieldError id="register-name-error" errors={[errors.full_name]} />
          </Field>

          <Field data-invalid={!!errors.email}>
            <FieldLabel htmlFor="register-email">Email address</FieldLabel>
            <Input
              id="register-email"
              type="email"
              autoComplete="email"
              placeholder="you@yourbusiness.com"
              className="h-11 px-3.5 text-base md:text-sm"
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? "register-email-error" : undefined}
              {...register("email")}
            />
            <FieldError id="register-email-error" errors={[errors.email]} />
          </Field>

          <Field data-invalid={!!errors.password}>
            <FieldLabel htmlFor="register-password">Password</FieldLabel>
            <PasswordInput
              id="register-password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              aria-invalid={!!errors.password}
              aria-describedby={errors.password ? "register-password-error" : "register-password-hint"}
              {...register("password")}
            />
            {!errors.password && (
              <FieldDescription id="register-password-hint">
                Use at least 8 characters with a letter and a number.
              </FieldDescription>
            )}
            <FieldError id="register-password-error" errors={[errors.password]} />
          </Field>

          <Field data-invalid={!!errors.confirm_password}>
            <FieldLabel htmlFor="register-confirm">Confirm password</FieldLabel>
            <PasswordInput
              id="register-confirm"
              autoComplete="new-password"
              placeholder="Re-enter your password"
              aria-invalid={!!errors.confirm_password}
              aria-describedby={errors.confirm_password ? "register-confirm-error" : undefined}
              {...register("confirm_password")}
            />
            <FieldError id="register-confirm-error" errors={[errors.confirm_password]} />
          </Field>

          <Field data-invalid={!!errors.accept_terms}>
            <div className="flex items-start gap-2.5">
              <Controller
                control={control}
                name="accept_terms"
                render={({ field }) => (
                  <Checkbox
                    id="register-terms"
                    className="mt-0.5"
                    checked={field.value === true}
                    onCheckedChange={(checked) => field.onChange(checked === true)}
                    aria-invalid={!!errors.accept_terms}
                    aria-describedby={errors.accept_terms ? "register-terms-error" : undefined}
                  />
                )}
              />
              <label
                htmlFor="register-terms"
                className="text-sm leading-snug text-slate-600 select-none"
              >
                I agree to the{" "}
                <Link href="/terms" className="font-medium text-primary underline-offset-4 hover:underline">
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link href="/privacy" className="font-medium text-primary underline-offset-4 hover:underline">
                  Privacy Policy
                </Link>
                .
              </label>
            </div>
            <FieldError id="register-terms-error" errors={[errors.accept_terms]} />
          </Field>
        </FieldGroup>

        <Button type="submit" size="lg" className="mt-6 h-11 w-full" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Creating your account…
            </>
          ) : (
            <>
              Create account
              <ArrowRight className="size-4" aria-hidden="true" />
            </>
          )}
        </Button>
      </form>

      <p className="mt-4 text-center text-xs leading-relaxed text-slate-500">
        Preview registration creates a demo session in this browser only. No email is sent and no
        data leaves your device.
      </p>

      <p className="mt-5 text-center text-sm text-slate-600">
        Already have an account?{" "}
        <Link
          href="/login"
          className="rounded-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
