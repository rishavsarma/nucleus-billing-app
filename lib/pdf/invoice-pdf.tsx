"use client"

import type {
  Customer,
  Invoice,
  InvoiceItem,
  Item,
  Organization,
  OrganizationBankAccount,
} from "@/lib/database/types"
import { invoicePdfLabels } from "./labels"
import { downloadPdf } from "./render"

/** Dynamically imports InvoicePdfDocument (and, with it, @formepdf/react and
 * the font registrations) so none of it downloads on a page that merely has a
 * Preview/Download button — only when a PDF is actually requested. The heavy
 * part, the WASM renderer, is deferred separately in lib/pdf/render.ts.
 *
 * Labels are fixed English (lib/pdf/labels.ts) whatever the UI language —
 * PDFs are English-only. */
export async function buildInvoicePdfElement(params: {
  invoice: Invoice
  customer: Customer | undefined
  organization: Organization | undefined
  lineItems: InvoiceItem[]
  items: Item[] | undefined
  /** The invoice's linked bank account (resolved by the caller via
   * useOrganizationBankAccounts(), since this function has no hook access),
   * printed on the invoice when set. */
  bankAccount?: OrganizationBankAccount | null
  /** Today's active date-range preset text (resolved by the caller via
   * useActivePdfWatermarkText(), since this function has no hook access),
   * falling back to organization.pdf_watermark_text when no preset is
   * currently active. */
  watermarkText?: string | null
}): Promise<React.ReactElement> {
  const { InvoicePdfDocument } =
    await import("@/components/invoice-pdf-document")
  return (
    <InvoicePdfDocument
      invoice={params.invoice}
      customer={params.customer}
      organization={params.organization}
      lineItems={params.lineItems}
      items={params.items}
      bankAccount={params.bankAccount}
      labels={invoicePdfLabels(params.lineItems)}
      watermarkText={
        params.watermarkText ?? params.organization?.pdf_watermark_text
      }
    />
  )
}

/** Renders the invoice to an actual PDF file client-side (not a browser
 * print-to-PDF) and downloads it. Used by the POS's download-after-sale; the
 * detail page goes through hooks/use-pdf-preview.ts instead. */
export async function downloadInvoicePdf(
  element: React.ReactElement,
  filename: string
) {
  await downloadPdf(element, filename)
}
