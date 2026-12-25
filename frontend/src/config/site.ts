export const siteConfig = {
  name: "BizMind AI",
  shortName: "BizMind",
  tagline: "Intelligent Business Decision Assistant for Small Businesses",
  description:
    "One calm workspace for sales, expenses, inventory, analytics and AI-assisted guidance — built for small product businesses.",
  supportEmail: "support@bizmind.ai",
  location: "Dhaka, Bangladesh",
  year: 2026,
} as const;

export interface PublicNavItem {
  label: string;
  href: string;
}

export const PUBLIC_NAV: PublicNavItem[] = [
  { label: "Features", href: "/features" },
  { label: "Pricing", href: "/pricing" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export const FOOTER_LINKS: { title: string; links: PublicNavItem[] }[] = [
  {
    title: "Product",
    links: [
      { label: "Features", href: "/features" },
      { label: "Pricing", href: "/pricing" },
      { label: "Live dashboard demo", href: "/dashboard" },
      { label: "AI Business Assistant", href: "/dashboard/assistant" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", href: "/about" },
      { label: "Contact", href: "/contact" },
      { label: "Terms of Service", href: "/terms" },
      { label: "Privacy Policy", href: "/privacy" },
    ],
  },
  {
    title: "Account",
    links: [
      { label: "Sign in", href: "/login" },
      { label: "Create account", href: "/register" },
      { label: "Forgot password", href: "/forgot-password" },
    ],
  },
];

export const BUSINESS_TYPE_LABELS: Record<string, string> = {
  clothing: "Clothing & fashion",
  grocery: "Grocery & daily needs",
  electronics: "Electronics",
  general_retail: "General retail",
  other: "Other",
};
