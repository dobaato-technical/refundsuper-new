import Header from "@/components/Header";
import Footer from "@/components/Footer";
import WhatsAppChatButton from "@/components/WhatsAppChatButton";
import EnquiryForm from "@/components/EnquiryForm";

export const metadata = {
  title: "Super Refund Enquiry Form",
  description:
    "Left Australia? Tell us about your circumstances and our team will contact you about a possible Australian superannuation (DASP) refund.",
  alternates: { canonical: "/enquiry" },
};

export default function EnquiryPage() {
  return (
    <>
      <Header />
      <main className="bg-[#F8FAFC] px-4 py-12 md:py-16">
        <div className="mx-auto max-w-2xl">
          <p className="text-xs uppercase tracking-[0.18em] text-[#475569] mb-2">
            Departing Australia Superannuation Payment (DASP) enquiry
          </p>
          <h1 className="font-display text-3xl md:text-4xl font-medium text-[#014E87] mb-3">
            Check if you can claim your Australian super
          </h1>
          <p className="text-[#475569] mb-8">
            Please complete the short form below so our team can understand your circumstances and contact you about a
            possible Australian superannuation refund. Submitting this enquiry does not guarantee eligibility or approval.
          </p>
          <EnquiryForm />
          <p className="mt-6 text-xs text-center text-[#475569]">
            Initial enquiry only • Please don&apos;t include passport, tax file or bank details in this form.
          </p>
        </div>
      </main>
      <Footer />
      <WhatsAppChatButton watchInactivity />
    </>
  );
}
