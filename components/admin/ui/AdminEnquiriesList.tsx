"use client";

import { useState } from "react";
import { useEnquiries } from "@/hooks/useEnquiries";
import { Mail, CheckCircle2 } from "lucide-react";
import DataTable from "@/components/admin/ui/DataTable";
import EnquiryDialog from "@/components/admin/ui/EnquiryDialog";

interface Enquiry {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
  read: boolean;
}

const EnquiryMessage = ({ enquiry }: { enquiry: Enquiry }) => (
  <p className={`text-sm ${!enquiry.read ? "text-stone-900 font-medium" : "text-stone-500"}`}>
    {enquiry.message.length > 60
      ? `${enquiry.message.slice(0, 60)}...`
      : enquiry.message}
  </p>
);

const EnquiryDate = ({ createdAt }: { createdAt: string }) => (
  <p className="text-sm text-stone-500">
    {new Date(createdAt).toLocaleDateString(
      undefined,
      {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }
    )}
  </p>
);

export default function AdminEnquiriesList() {
  const { data: enquiries = [], loading, error, markRead } = useEnquiries();
  const [openEnquiry, setOpenEnquiry] = useState<Enquiry | null>(null);

  const dialog = openEnquiry && (
    <EnquiryDialog enquiry={openEnquiry} onClose={() => setOpenEnquiry(null)} />
  );

  const unreadCount = enquiries.filter((e) => !e.read).length;

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mb-4">
          <Mail size={32} strokeWidth={2} className="text-red-500" />
        </div>
        <h3 className="text-lg font-medium text-stone-900">Failed to load</h3>
        <p className="text-stone-500 text-sm">{error}</p>
        {dialog}
      </div>
    );
  }

  return (
    <>
      <DataTable<Enquiry>
        columns={[
          {
            key: "from",
            header: "From",
            cell: (row) => (
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 shrink-0 rounded-full bg-stone-200 flex items-center justify-center">
                  <Mail size={16} strokeWidth={2} className="text-stone-500" />
                </div>
                <div className="min-w-0 break-words">
                  {/* The click reaches the row, which opens the message */}
                  <button
                    aria-label={`Open message from ${row.name}`}
                    className="text-left text-sm font-medium text-stone-900 group-hover:text-red-600 transition-colors"
                    type="button"
                  >
                    {row.name}
                  </button>
                  <p className="text-xs text-stone-400">{row.email}</p>
                  {/* Phones have no room for these two columns */}
                  <div className="mt-2 flex flex-col gap-1 md:hidden">
                    <EnquiryMessage enquiry={row} />
                    <EnquiryDate createdAt={row.createdAt} />
                  </div>
                </div>
              </div>
            ),
            align: "left",
          },
          {
            key: "message",
            header: "Message",
            hideBelow: "md",
            cell: (row) => (
              <EnquiryMessage enquiry={row} />
            ),
          },
          {
            key: "date",
            header: "Date",
            hideBelow: "md",
            cell: (row) => (
              <EnquiryDate createdAt={row.createdAt} />
            ),
            align: "right",
          },
          {
            key: "status",
            header: "Status",
            cell: (row) => (
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                  !row.read
                    ? "bg-red-100 text-red-700 border border-red-200"
                    : "bg-stone-100 text-stone-600 border border-stone-200"
                }`}
                onClick={(e) => {
                  e.stopPropagation();
                  markRead(row.id);
                }}
              >
                {!row.read ? (
                  <>
                    <span className="w-1.5 h-1.5 bg-red-600 rounded-full" />
                    New
                </>
              ) : (
                <>
                  <CheckCircle2 size={12} strokeWidth={2} className="text-emerald-500" />
                  Read
                </>
              )}
            </span>
          ),
          align: "right",
        },
      ]}
      data={enquiries}
      rowKey={(row) => row.id}
      title={`Enquiries (${unreadCount} new)`}
      subtitle="All contact form submissions"
      loading={loading}
      loadingMessage="Loading enquiries..."
      emptyIcon={Mail}
      emptyTitle="No enquiries yet"
      emptyDescription="Contact form submissions will appear here."
      onRowClick={(row) => {
        setOpenEnquiry(row);
        if (!row.read) markRead(row.id);
      }}
      headerAction={
        enquiries.length === 0 && (
          <div className="flex items-center gap-2 px-3 py-1.5 bg-stone-100 rounded-full text-xs font-medium text-stone-600">
            <Mail size={14} strokeWidth={2} />
            No enquiries yet
          </div>
        )
      }
    />
    {dialog}
    </>
  );
}
