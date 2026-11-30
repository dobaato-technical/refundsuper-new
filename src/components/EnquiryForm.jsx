"use client";
import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { isValidPhoneNumber } from "libphonenumber-js";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { api } from "@/lib/api";
import { useRecaptcha } from "@/lib/recaptcha";
import { captureReferralFromUrl } from "@/lib/referral";
import { captureUtmFromUrl } from "@/lib/utm";

// Option values must match ENQUIRY_OPTIONS in src/lib/server/enquiry.js.
const YES_NO = [["yes", "Yes"], ["no", "No"]];
const YES_NO_UNSURE = [...YES_NO, ["not_sure", "Not sure"]];
const QUESTIONS = [
  ["current_residence", "Current country of residence", [["australia", "Australia"], ["nepal", "Nepal"], ["other", "Other"]]],
  ["visa_held", "What type of Australian visa did you hold?", [
    ["working_holiday", "Working Holiday (417/462)"], ["student", "Student"], ["temporary_work", "Temporary Work"],
    ["other", "Other"], ["not_sure", "Not sure"],
  ]],
  ["worked_in_australia", "Have you worked in Australia?", YES_NO],
  ["employer_super", "Did an Australian employer make superannuation contributions for you?", YES_NO_UNSURE],
  ["left_australia", "Have you left Australia?", YES_NO],
  ["visa_status", "What is the current status of your Australian visa?", [
    ["expired", "Expired"], ["cancelled", "Cancelled"], ["still_valid", "Still valid"], ["not_sure", "Not sure"],
  ]],
  ["knows_fund", "Do you know the name of your Australian superannuation fund?", YES_NO_UNSURE],
  ["previously_claimed", "Have you previously withdrawn or claimed your Australian superannuation?", YES_NO_UNSURE],
];

const EMPTY = {
  full_name: "", email: "", contact_number: "", nationality: "", date_of_birth: "",
  departure_date: "", super_fund_name: "", notes: "", consent: false,
};

function Choice({ name, label, options, value, onChange }) {
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-[#0F172A] mb-2">{label} <span className="text-[#9B3A26]">*</span></legend>
      <RadioGroup value={value || ""} onValueChange={onChange} className="flex flex-wrap gap-2">
        {options.map(([v, text]) => (
          <Label
            key={v}
            htmlFor={`${name}-${v}`}
            className="flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-normal cursor-pointer has-[:checked]:border-[#014E87] has-[:checked]:bg-[#EBF3FA]"
          >
            <RadioGroupItem id={`${name}-${v}`} value={v} />
            {text}
          </Label>
        ))}
      </RadioGroup>
    </fieldset>
  );
}

export default function EnquiryForm() {
  const getRecaptchaToken = useRecaptcha("leads");
  const [form, setForm] = useState(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [attribution, setAttribution] = useState({});
  const today = new Date().toISOString().slice(0, 10);

  // Shared links can carry ?ref= and utm_* params; keep the same attribution as the estimator.
  useEffect(() => {
    setAttribution({ referred_by_code: captureReferralFromUrl() || null, ...(captureUtmFromUrl() || {}) });
  }, []);

  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));
  const field = (key) => ({ id: key, value: form[key], onChange: (e) => set(key)(e.target.value) });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const missing = QUESTIONS.find(([key]) => !form[key]);
    if (missing) return toast.error(`Please answer: ${missing[1]}`);
    if (!isValidPhoneNumber(form.contact_number.trim())) {
      return toast.error("Please enter your contact number with country code (e.g. +977 98XXXXXXXX)");
    }
    if (!form.consent) return toast.error("Please agree to be contacted so we can respond to your enquiry");

    setSubmitting(true);
    try {
      const token = await getRecaptchaToken();
      await api.post(
        "/leads",
        { ...form, ...attribution, source: "enquiry_form" },
        { headers: token ? { "X-Recaptcha-Token": token } : {} }
      );
      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="bg-white border border-[#014E87]/10 rounded-2xl p-8 text-center" role="status" data-testid="enquiry-success">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#D6EFD8] text-[#1E5128]">
          <Check className="h-6 w-6" />
        </div>
        <h2 className="font-display text-2xl text-[#014E87] mb-2">Thank you for your enquiry</h2>
        <p className="text-[#475569]">
          Our team has received your details and will contact you to discuss your circumstances and the next steps.
          Eligibility is subject to assessment and the relevant Australian requirements.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-[#014E87]/10 rounded-2xl shadow-[0_18px_60px_-20px_rgba(11,43,64,0.25)] p-6 md:p-8 space-y-6"
      data-testid="enquiry-form"
    >
      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="full_name">Full name *</Label>
          <Input {...field("full_name")} required maxLength={120} autoComplete="name" placeholder="As shown on your passport" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email address *</Label>
          <Input {...field("email")} type="email" required autoComplete="email" placeholder="An email you check regularly" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="contact_number">Contact number *</Label>
          <Input {...field("contact_number")} type="tel" required autoComplete="tel" placeholder="Include country code, e.g. +977" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="nationality">Nationality / country of citizenship *</Label>
          <Input {...field("nationality")} required maxLength={80} autoComplete="country-name" placeholder="e.g. Nepal" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="date_of_birth">Date of birth *</Label>
          <Input {...field("date_of_birth")} type="date" required max={today} autoComplete="bday" />
        </div>
      </div>

      {QUESTIONS.map(([key, label, options]) => (
        <div key={key} className="space-y-3">
          <Choice name={key} label={label} options={options} value={form[key]} onChange={set(key)} />
          {key === "left_australia" && form.left_australia === "yes" && (
            <div className="space-y-2">
              <Label htmlFor="departure_date">Departure date *</Label>
              <Input {...field("departure_date")} type="date" required max={today} className="max-w-xs" />
            </div>
          )}
          {key === "knows_fund" && form.knows_fund === "yes" && (
            <div className="space-y-2">
              <Label htmlFor="super_fund_name">Super fund name *</Label>
              <Input {...field("super_fund_name")} required maxLength={120} placeholder="e.g. AustralianSuper, Hostplus" />
            </div>
          )}
        </div>
      ))}

      <div className="space-y-2">
        <Label htmlFor="notes">Is there anything else you would like us to know? (optional)</Label>
        <Textarea {...field("notes")} maxLength={2000} rows={4} />
      </div>

      <div className="flex items-start gap-3 rounded-xl bg-[#F8FAFC] p-4">
        <Checkbox id="consent" checked={form.consent} onCheckedChange={(v) => set("consent")(v === true)} className="mt-0.5" />
        <Label htmlFor="consent" className="text-sm font-normal leading-relaxed text-[#475569]">
          I agree that the refundmysuper team may contact me using the details provided to discuss my enquiry and
          explain the next steps. I have read and agree to the Privacy Policy.
        </Label>
      </div>

      <Button type="submit" disabled={submitting} className="w-full h-12 bg-[#014E87] hover:bg-[#013C69] text-white">
        {submitting ? "Submitting..." : "Submit enquiry"}
      </Button>
    </form>
  );
}
