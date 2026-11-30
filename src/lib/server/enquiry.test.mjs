// Run: node --test src/lib/server/enquiry.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { validateEnquiry } from "./enquiry.js";

const TODAY = "2026-11-27";
const valid = {
  full_name: "Sita Sharma",
  email: "sita@example.com",
  contact_number: "+61 412 345 678",
  nationality: "Nepal",
  date_of_birth: "1998-04-12",
  current_residence: "nepal",
  visa_held: "student",
  worked_in_australia: "yes",
  employer_super: "yes",
  left_australia: "yes",
  departure_date: "2025-06-01",
  visa_status: "expired",
  knows_fund: "yes",
  super_fund_name: "AustralianSuper",
  previously_claimed: "no",
  notes: "",
  consent: true,
};

test("valid enquiry maps onto leads columns", () => {
  const { fields, error } = validateEnquiry(valid, TODAY);
  assert.equal(error, undefined);
  assert.equal(fields.first_name, "Sita Sharma");
  assert.equal(fields.whatsapp_number, "+61412345678");
  assert.equal(fields.visa_type, "other_temp");
  assert.equal(fields.super_fund_name, "AustralianSuper");
  assert.equal(fields.date_left_australia, "2025-06-01");
  assert.equal(fields.enquiry.nationality, "Nepal");
});

test("conditional fields are dropped when not applicable", () => {
  const { fields } = validateEnquiry(
    { ...valid, left_australia: "no", departure_date: "", knows_fund: "no", visa_held: "not_sure" },
    TODAY
  );
  assert.equal(fields.date_left_australia, null);
  assert.equal(fields.super_fund_name, null);
  assert.equal(fields.visa_type, null);
});

test("rejects bad input", () => {
  for (const bad of [
    { consent: false },
    { email: "nope" },
    { contact_number: "12345" },
    { visa_held: "tourist" },
    { date_of_birth: "2030-01-01" },
    { departure_date: "" },
    { knows_fund: "yes", super_fund_name: "" },
  ]) {
    assert.ok(validateEnquiry({ ...valid, ...bad }, TODAY).error, JSON.stringify(bad));
  }
});
