// Validation for the shareable /enquiry lead form. Pure function so it can be
// tested with `node --test` (see enquiry.test.mjs).
import { parsePhoneNumberFromString } from "libphonenumber-js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export const ENQUIRY_OPTIONS = {
  current_residence: ["australia", "nepal", "other"],
  visa_held: ["working_holiday", "student", "temporary_work", "other", "not_sure"],
  worked_in_australia: ["yes", "no"],
  employer_super: ["yes", "no", "not_sure"],
  left_australia: ["yes", "no"],
  visa_status: ["expired", "cancelled", "still_valid", "not_sure"],
  knows_fund: ["yes", "no", "not_sure"],
  previously_claimed: ["yes", "no", "not_sure"],
};

// Maps the form's visa answer onto the estimator's tax category (65% vs 35%).
const VISA_TYPE_MAP = { working_holiday: "working_holiday", student: "other_temp", temporary_work: "other_temp", other: "other_temp" };

const str = (v) => (typeof v === "string" ? v.trim() : "");
const isPastDate = (v, today) => DATE_RE.test(v) && !Number.isNaN(Date.parse(v)) && v <= today;

/** Returns `{ error }` or `{ fields }` (columns to merge into the leads row). */
export function validateEnquiry(body, today = new Date().toISOString().slice(0, 10)) {
  const b = body || {};
  const full_name = str(b.full_name);
  const email = str(b.email);
  const nationality = str(b.nationality);
  const date_of_birth = str(b.date_of_birth);
  const departure_date = str(b.departure_date);
  const super_fund_name = str(b.super_fund_name);
  const notes = str(b.notes);

  if (full_name.length < 2 || full_name.length > 120) return { error: "Full name must be 2-120 characters" };
  if (!EMAIL_RE.test(email) || email.length > 200) return { error: "Please enter a valid email address" };
  const phone = parsePhoneNumberFromString(str(b.contact_number));
  if (!phone || !phone.isValid()) return { error: "Contact number must include your country code (e.g. +977 98XXXXXXXX)" };
  if (!nationality || nationality.length > 80) return { error: "Nationality is required" };
  if (!isPastDate(date_of_birth, today)) return { error: "Date of birth must be a valid past date" };
  for (const [key, allowed] of Object.entries(ENQUIRY_OPTIONS)) {
    if (!allowed.includes(b[key])) return { error: `Please answer: ${key.replace(/_/g, " ")}` };
  }
  if (b.left_australia === "yes" && !isPastDate(departure_date, today)) {
    return { error: "Departure date must be a valid date that is not in the future" };
  }
  if (b.knows_fund === "yes" && (!super_fund_name || super_fund_name.length > 120)) {
    return { error: "Please enter the name of your super fund" };
  }
  if (notes.length > 2000) return { error: "Additional information must be at most 2000 characters" };
  if (b.consent !== true) return { error: "Please agree to be contacted" };

  const answers = Object.fromEntries(Object.keys(ENQUIRY_OPTIONS).map((k) => [k, b[k]]));
  return {
    fields: {
      first_name: full_name,
      email,
      whatsapp_number: phone.format("E.164"),
      visa_type: VISA_TYPE_MAP[b.visa_held] || null,
      super_fund_name: b.knows_fund === "yes" ? super_fund_name : null,
      date_left_australia: b.left_australia === "yes" ? departure_date : null,
      enquiry: { nationality, date_of_birth, ...answers, notes: notes || null, consent_at: new Date().toISOString() },
    },
  };
}
