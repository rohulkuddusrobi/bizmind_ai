"use client";

import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { contactSchema, type ContactFormValues } from "@/schemas/contact";

const BUSINESS_TYPE_OPTIONS: { value: ContactFormValues["business_type"]; label: string }[] = [
  { value: "clothing", label: "Clothing & fashion" },
  { value: "grocery", label: "Grocery & daily needs" },
  { value: "electronics", label: "Electronics" },
  { value: "general_retail", label: "General retail" },
  { value: "other", label: "Something else" },
];

export function ContactForm() {
  const [submitting, setSubmitting] = useState(false);
  const [submittedName, setSubmittedName] = useState<string | null>(null);

  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      name: "",
      email: "",
      business_type: "clothing",
      message: "",
    },
    mode: "onTouched",
  });

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = form;

  async function onSubmit(values: ContactFormValues) {
    setSubmitting(true);
    try {
      // Preview only: no API request is made yet. The future implementation will
      // call the public contact endpoint defined in API_CONTRACT.md.
      await new Promise((resolve) => setTimeout(resolve, 700));
      toast.success("Message ready to send — preview only", {
        description: `Thanks ${values.name.split(" ")[0]}. This demo form validates your message but does not deliver it yet.`,
      });
      setSubmittedName(values.name.split(" ")[0]);
    } catch {
      toast.error("We could not send your message", {
        description: "Please try again in a moment.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedName) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-emerald-200 bg-emerald-50/50 px-6 py-12 text-center">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="size-7" aria-hidden="true" />
        </span>
        <h2 className="mt-5 font-heading text-xl font-bold tracking-[-0.02em] text-slate-900">
          Thanks, {submittedName}. Your message passed validation.
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600">
          This is a preview form, so nothing was sent or stored. Once the backend is connected, your
          message will reach the BizMind team and you will receive a confirmation by email.
        </p>
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="mt-6 h-11"
          onClick={() => {
            setSubmittedName(null);
            reset();
          }}
        >
          Send another message
        </Button>
      </div>
    );
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card sm:p-8"
    >
      <div className="mb-6">
        <h2 className="font-heading text-xl font-bold tracking-[-0.02em] text-slate-900">
          Send us a message
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          Tell us about your shop and what you are trying to solve. We usually reply within one
          business day once the contact service is live.
        </p>
      </div>

      <FieldGroup className="gap-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field data-invalid={!!errors.name}>
            <FieldLabel htmlFor="contact-name">Full name</FieldLabel>
            <Input
              id="contact-name"
              autoComplete="name"
              placeholder="e.g. Nusrat Jahan"
              className="h-11 px-3.5 text-base md:text-sm"
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? "contact-name-error" : undefined}
              {...register("name")}
            />
            <FieldError id="contact-name-error" errors={[errors.name]} />
          </Field>

          <Field data-invalid={!!errors.email}>
            <FieldLabel htmlFor="contact-email">Email address</FieldLabel>
            <Input
              id="contact-email"
              type="email"
              autoComplete="email"
              placeholder="you@yourbusiness.com"
              className="h-11 px-3.5 text-base md:text-sm"
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? "contact-email-error" : undefined}
              {...register("email")}
            />
            <FieldError id="contact-email-error" errors={[errors.email]} />
          </Field>
        </div>

        <Field data-invalid={!!errors.business_type}>
          <FieldLabel htmlFor="contact-business-type">Business type</FieldLabel>
          <Controller
            control={control}
            name="business_type"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger
                  id="contact-business-type"
                  className="h-11! w-full px-3.5 text-base md:text-sm"
                  aria-invalid={!!errors.business_type}
                  aria-describedby={errors.business_type ? "contact-business-type-error" : undefined}
                >
                  <SelectValue placeholder="Choose a business type" />
                </SelectTrigger>
                <SelectContent>
                  {BUSINESS_TYPE_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value} className="py-2">
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          <FieldError id="contact-business-type-error" errors={[errors.business_type]} />
        </Field>

        <Field data-invalid={!!errors.message}>
          <FieldLabel htmlFor="contact-message">How can we help?</FieldLabel>
          <Textarea
            id="contact-message"
            rows={5}
            placeholder="Tell us a little about your business, how you track sales today, and what you would like to improve."
            className="min-h-32 px-3.5 py-3 text-base md:text-sm"
            aria-invalid={!!errors.message}
            aria-describedby={errors.message ? "contact-message-error" : "contact-message-hint"}
            {...register("message")}
          />
          {!errors.message && (
            <FieldDescription id="contact-message-hint">
              Please do not include passwords or sensitive financial details.
            </FieldDescription>
          )}
          <FieldError id="contact-message-error" errors={[errors.message]} />
        </Field>
      </FieldGroup>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-slate-500">
          Preview form — validates locally, does not send email yet.
        </p>
        <Button type="submit" size="lg" className="h-11 shrink-0 px-6" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Sending…
            </>
          ) : (
            <>
              <Send className="size-4" aria-hidden="true" />
              Send message
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
