import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { listCustomers } from "@/lib/tickets";
import { Card, PageHeader, btnGhost } from "@/components/ui";
import { IconArrowLeft } from "@/components/icons";
import { NewTicketForm } from "./new-ticket-form";

export default async function NewTicketPage() {
  const user = await requireUser();
  const isAgent = user.role === "AGENT";
  const customers = isAgent ? listCustomers() : undefined;

  return (
    <div className="mx-auto max-w-[620px]">
      <Link href={isAgent ? "/inbox" : "/tickets"} className={`${btnGhost} -ml-2 mb-3`}>
        <IconArrowLeft size={14} />
        {isAgent ? "Consultations" : "My consultations"}
      </Link>

      <PageHeader
        title="New consultation"
        subtitle={
          isAgent
            ? "Log a consultation case on behalf of a patient. It routes automatically."
            : "Share your condition and symptoms. A doctor will review and schedule a Meet if needed."
        }
      />

      <Card className="p-5 md:p-6">
        <NewTicketForm customers={customers} />
      </Card>
    </div>
  );
}
