import type { Metadata } from "next";

import { LegalDocument, type LegalSection } from "@/features/marketing/components/legal-document";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How BizMind AI intends to handle your account and business data. Preview document — to be finalised before launch.",
};

const SECTIONS: LegalSection[] = [
  {
    heading: "This preview build",
    paragraphs: [
      "This preview runs entirely in your browser. Demo business records, a demo login session and your selected business preference are kept in memory or browser local storage on your device. Nothing is sent to a BizMind AI server.",
      "The contact, registration and password-reset forms validate what you type but do not send or store it. This build does not use advertising trackers or third-party analytics.",
    ],
  },
  {
    heading: "Information we will collect",
    paragraphs: [
      "Once the backend is connected, we will collect only what is needed to run BizMind AI:",
    ],
    bullets: [
      "Account details such as your name, email address and a securely hashed password.",
      "Business records you enter, upload or import: products, sales, expenses, stock movements and team memberships.",
      "Operational logs needed to keep the service secure and reliable, such as sign-in events and error reports.",
    ],
  },
  {
    heading: "How information is used",
    paragraphs: [
      "Your data is used to provide the features you use: showing reports to you and your authorised team, generating notifications, and answering assistant questions using your business's records.",
      "We do not sell your personal information or business records.",
    ],
  },
  {
    heading: "Keeping businesses separate",
    paragraphs: [
      "BizMind AI is multi-tenant. Every business record is stored with its business identifier, and the server verifies that the signed-in user has an active membership and the required role before returning or changing anything. A business identifier chosen in the browser is never treated as permission.",
    ],
  },
  {
    heading: "Service providers",
    paragraphs: [
      "In production we expect to use vetted providers for hosting, the database, transactional email and the AI model that powers assistant replies. Each provider would receive only the data needed for its task and be bound by a data-processing agreement.",
    ],
  },
  {
    heading: "Retention and your choices",
    paragraphs: [
      "You will be able to export your business records and ask for your account to be closed. Closing an account removes or anonymises personal details, while records a business must keep for tax or accounting can be retained by the business owner as required by law.",
    ],
  },
  {
    heading: "Contact",
    paragraphs: [
      "Privacy questions can be sent to support@bizmind.ai. A complete privacy policy, including retention periods and the rights available in your jurisdiction, will be published before the service collects real customer data.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <LegalDocument
      eyebrow="Legal"
      title="Privacy Policy"
      intro="What BizMind AI does with your information — and what this preview does not collect."
      lastUpdated="Preview draft"
      sections={SECTIONS}
    />
  );
}
