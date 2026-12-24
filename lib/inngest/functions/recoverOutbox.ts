import { inngestClient } from "@/lib/inngest/client";
import { supabaseAdmin } from "@/lib/supabase/admin";

const MINUTE_MS = 60 * 1000;

// Hourly, so a long outage does not pile up runs on top of Inngest's own retries.
export const recoverOutbox = inngestClient.createFunction(
  {
    id: "recover-email-outbox",
    name: "Recover Email Outbox",
    triggers: { cron: "0 * * * *" },
  },
  async () => {
    // shortcut: gives up after 24 hours (Resend also forgets idempotency keys
    // then); older enquiries stay in the admin panel. Add an alert if that bites.
    const { data: enquiries, error } = await supabaseAdmin
      .from("enquiries")
      .select("id")
      .in("email_status", ["pending", "failed"])
      .gt("created_at", new Date(Date.now() - 24 * 60 * MINUTE_MS).toISOString())
      .lt("created_at", new Date(Date.now() - 10 * MINUTE_MS).toISOString());

    if (error) {
      throw new Error(`Failed to fetch unsent enquiries: ${error.message}`);
    }

    if (enquiries.length > 0) {
      await inngestClient.send(
        enquiries.map(({ id }) => ({
          name: "contact/email.send",
          data: { enquiryId: id },
        }))
      );
    }

    return { processed: enquiries.length };
  }
);
