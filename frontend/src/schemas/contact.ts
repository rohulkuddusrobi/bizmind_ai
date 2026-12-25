import { z } from "zod";

export const contactBusinessTypes = [
  "clothing",
  "grocery",
  "electronics",
  "general_retail",
  "other",
] as const;

export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your name.")
    .max(80, "Name must be 80 characters or fewer."),
  email: z.email("Enter a valid email address.").max(160, "Email is too long."),
  business_type: z.enum(contactBusinessTypes, {
    message: "Choose the option that fits your business best.",
  }),
  message: z
    .string()
    .trim()
    .min(10, "Tell us a little more — at least 10 characters.")
    .max(1000, "Message must be 1,000 characters or fewer."),
});

export type ContactFormValues = z.infer<typeof contactSchema>;
