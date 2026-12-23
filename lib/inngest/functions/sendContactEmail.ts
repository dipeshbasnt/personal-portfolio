import { Resend } from "resend";

import { inngestClient } from "@/lib/inngest/client";
import { supabaseAdmin } from "@/lib/supabase/admin";

const EMAIL_TO = process.env.EMAIL_TO ?? "hello@rabbitthedesigner.com";
const EMAIL_FROM = process.env.CONTACT_FROM_EMAIL ?? "onboarding@resend.dev";

const setEmailStatus = async (enquiryId: string, status: "sent" | "failed") => {
  const { error } = await supabaseAdmin
    .from("enquiries")
    .update({ email_status: status })
    .eq("id", enquiryId);

  if (error) throw new Error(`Could not mark enquiry ${enquiryId} as ${status}: ${error.message}`);
};

export const sendContactEmail = inngestClient.createFunction(
  {
    id: "send-contact-email",
    name: "Send Contact Email",
    triggers: { event: "contact/email.send" },
  },
  async ({ event }: { event: { data: { enquiryId: string } } }) => {
    const { enquiryId } = event.data;

    const { data: enquiry, error: fetchError } = await supabaseAdmin
      .from("enquiries")
      .select("name, email, message, email_status")
      .eq("id", enquiryId)
      .single();

    if (fetchError || !enquiry) {
      throw new Error(`Enquiry ${enquiryId} not found`);
    }

    if (enquiry.email_status === "sent") {
      // Already delivered — skip to ensure idempotency.
      return { status: "skipped", reason: "already_sent", enquiryId };
    }

    const { name, email, message } = enquiry;
    const resend = new Resend(process.env.RESEND_API_KEY);

    // Resend returns most failures as `error` instead of throwing them.
    // The idempotency key stops a retry from emailing the same enquiry twice.
    const { error: emailError } = await resend.emails.send(
      {
        from: EMAIL_FROM,
        to: EMAIL_TO,
        subject: `Portfolio contact from ${name}`,
        text: `Name: ${name}\nEmail: ${email}\nMessage: ${message}`,
        html: `<p>New contact form submission</p>
<p><strong>Name:</strong> ${name}</p>
<p><strong>Email:</strong> ${email}</p>
<p>${message}</p>`,
      },
      { idempotencyKey: `enquiry/${enquiryId}` }
    );

    if (emailError) {
      await setEmailStatus(enquiryId, "failed");
      // Throwing makes Inngest retry; recoverOutbox tries again after that.
      throw new Error(`Resend rejected enquiry ${enquiryId}: ${emailError.message}`);
    }

    await setEmailStatus(enquiryId, "sent");

    return { status: "sent", enquiryId };
  }
);
