import type { Metadata } from "next";

import { LegalDocument, type LegalSection } from "@/features/marketing/components/legal-document";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "The intended terms for using BizMind AI. Preview document — to be finalised before launch.",
};

const SECTIONS: LegalSection[] = [
  {
    heading: "About this preview",
    paragraphs: [
      "BizMind AI is a business management workspace for small product businesses: sales, expenses, inventory, reports and an AI-assisted assistant. This build is a frontend preview.",
      "In the preview, all records are sample data generated in your browser, accounts are demo accounts, and no payment is collected. Indicative prices on the Pricing page are examples only and are not an offer.",
    ],
  },
  {
    heading: "Using BizMind AI",
    paragraphs: [
      "When the service launches, you may use BizMind AI only for lawful business purposes and in line with these terms. You are responsible for the accuracy of the records you enter and for any decisions you take based on reports or assistant output.",
    ],
    bullets: [
      "Keep your login credentials private and tell us promptly about suspected unauthorised access.",
      "Only invite team members who should have access to the business you are adding them to.",
      "Do not attempt to access another business's records or interfere with the service.",
    ],
  },
  {
    heading: "Your business data",
    paragraphs: [
      "You keep ownership of the business records you add. We process them only to provide the service to you and the team members you authorise.",
      "Every business is treated as a separate tenant. Access is checked against your membership and role on the server for every request, not only in the interface.",
    ],
  },
  {
    heading: "AI-assisted guidance",
    paragraphs: [
      "Insights and assistant answers are decision support, not professional advice. They can be incomplete or wrong and should be reviewed before you act on them.",
      "In this preview, insights shown on the dashboard are authored sample content and are labelled as not live AI. No live AI model is connected.",
    ],
  },
  {
    heading: "Availability and changes",
    paragraphs: [
      "Features, plans and limits described on this website may change before launch. We intend to give reasonable notice of material changes that affect paid plans once billing is live.",
    ],
  },
  {
    heading: "Contact",
    paragraphs: [
      "Questions about these terms can be sent to support@bizmind.ai. The final terms, including governing law and dispute resolution, will be published before the service accepts real customer data.",
    ],
  },
];

export default function TermsPage() {
  return (
    <LegalDocument
      eyebrow="Legal"
      title="Terms of Service"
      intro="Plain-language terms for using BizMind AI, written for the preview stage."
      lastUpdated="Preview draft"
      sections={SECTIONS}
    />
  );
}
