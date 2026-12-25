/**
 * Shared primitive types. These mirror the serialization rules documented in
 * DATA_MODELS.md and API_CONTRACT.md:
 *  - ids are UUID strings
 *  - dates are ISO calendar dates (YYYY-MM-DD)
 *  - timestamps are ISO-8601 UTC strings
 *  - money is sent as a fixed-precision decimal string, e.g. "1250.50"
 */
export type UUID = string;

/** Calendar date without timezone, e.g. "2026-12-26". */
export type ISODate = string;

/** ISO-8601 timestamp in UTC, e.g. "2026-12-26T09:15:00Z". */
export type ISODateTime = string;

/** Exact monetary/decimal value serialized as a string, e.g. "1250.50". */
export type DecimalString = string;

export type CurrencyCode = "BDT" | "USD" | "EUR" | "INR" | "PKR" | "LKR" | "NPR";

export type BusinessType =
  | "clothing"
  | "grocery"
  | "electronics"
  | "general_retail"
  | "other";

export type PaymentMethod =
  | "cash"
  | "card"
  | "mobile_banking"
  | "bank_transfer"
  | "other";

export type BusinessRole = "owner" | "manager" | "staff" | "viewer";

export type TrendDirection = "up" | "down" | "flat";
