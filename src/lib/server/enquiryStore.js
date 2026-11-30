// shortcut: the production DB can't be migrated yet (no owner access), so enquiry-form answers live in the
// existing `settings` key/value table as `enquiry:<lead id>` instead of leads.source/leads.enquiry columns.
// Once 0002_enquiry_form.sql can be applied, move these rows into those columns and delete this module.
const PREFIX = "enquiry:";

export async function saveEnquiry(supabase, leadId, enquiry) {
  return supabase.from("settings").insert({ key: PREFIX + leadId, value: enquiry });
}

/** Adds `source` and `enquiry` to each lead, so callers see the same shape the 0002 columns would give. */
export async function attachEnquiries(supabase, leads) {
  if (!leads?.length) return leads || [];
  // Fetch all enquiry rows by prefix rather than by id list: an id list for a 5000-row export
  // would overflow the request URL, and enquiry volume is small.
  const { data, error } = await supabase.from("settings").select("key, value").like("key", `${PREFIX}%`);
  if (error) console.error("attachEnquiries failed:", error);
  const byId = Object.fromEntries((data || []).map((r) => [r.key.slice(PREFIX.length), r.value]));
  return leads.map((l) =>
    byId[l.id] ? { ...l, source: "enquiry_form", enquiry: byId[l.id] } : { ...l, source: l.source || "estimator" }
  );
}
