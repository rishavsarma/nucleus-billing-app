"use client"

import type {
  Item,
  Organization,
  OrganizationBankAccount,
  PurchaseBill,
  PurchaseBillItem,
  Vendor,
} from "@/lib/database/types"
import { purchaseBillPdfLabels } from "./labels"

/** Dynamically imports PurchaseBillPdfDocument (and, with it, @formepdf/react
 * and the font registrations) so none of it downloads on a page that merely
 * has a Preview/Download button. The WASM renderer is deferred separately in
 * lib/pdf/render.ts. Labels are fixed English — PDFs are English-only. */
export async function buildPurchaseBillPdfElement(params: {
  bill: PurchaseBill
  vendor: Vendor | undefined
  organization: Organization | undefined
  lineItems: PurchaseBillItem[]
  items: Item[] | undefined
  bankAccount?: OrganizationBankAccount | null
  watermarkText?: string | null
}): Promise<React.ReactElement> {
  const { PurchaseBillPdfDocument } =
    await import("@/components/purchase-bill-pdf-document")
  return (
    <PurchaseBillPdfDocument
      bill={params.bill}
      vendor={params.vendor}
      organization={params.organization}
      lineItems={params.lineItems}
      items={params.items}
      bankAccount={params.bankAccount}
      labels={purchaseBillPdfLabels(params.lineItems)}
      watermarkText={
        params.watermarkText ?? params.organization?.pdf_watermark_text
      }
    />
  )
}
