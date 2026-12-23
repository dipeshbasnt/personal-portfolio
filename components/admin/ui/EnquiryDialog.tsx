"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import type { Enquiry } from "@/types/enquiry";

type EnquiryDialogProps = { enquiry: Enquiry; onClose: () => void };

const EnquiryDialog = ({ enquiry, onClose }: EnquiryDialogProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    dialogRef.current?.showModal();
    return () => previouslyFocused?.focus?.();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="enquiry-title"
      className="fixed inset-0 z-50 flex h-full max-h-none w-full max-w-none items-center justify-center bg-stone-900/25 p-4"
      onClick={onClose}
      onClose={onClose}
    >
      <div
        className="flex max-h-full w-full max-w-lg flex-col rounded-2xl border border-stone-200 bg-white shadow-sm"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-stone-100 px-6 py-5">
          <div className="min-w-0 break-words">
            <h2 className="text-xl font-bold text-stone-900" id="enquiry-title">
              {enquiry.name}
            </h2>
            <p className="mt-1 text-sm text-stone-500">{enquiry.email}</p>
            <p className="mt-1 text-sm text-stone-500">
              {new Date(enquiry.createdAt).toLocaleString(undefined, {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </p>
          </div>
          <button
            aria-label="Close message"
            className="flex size-11 shrink-0 items-center justify-center rounded-full text-stone-600 transition-colors hover:bg-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-400"
            onClick={onClose}
            type="button"
          >
            <X aria-hidden="true" size={20} />
          </button>
        </div>

        <p
          className="overflow-y-auto whitespace-pre-wrap break-words px-6 py-5 text-base leading-relaxed text-stone-900"
          tabIndex={0}
        >
          {enquiry.message}
        </p>

        <div className="border-t border-stone-100 px-6 py-4">
          <a
            className="inline-flex min-h-11 items-center rounded-xl bg-red-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-red-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2"
            href={`mailto:${enquiry.email}`}
          >
            Reply by email
          </a>
        </div>
      </div>
    </dialog>
  );
};

export default EnquiryDialog;
