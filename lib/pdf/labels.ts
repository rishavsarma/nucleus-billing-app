import type { InvoicePdfLabels } from "@/components/invoice-pdf-document"
import type { PurchaseBillPdfLabels } from "@/components/purchase-bill-pdf-document"

/**
 * Fixed English text for the invoice and purchase-bill PDFs.
 *
 * PDFs are English-only by product decision, regardless of the language the
 * app UI is shown in. This text deliberately does NOT go through next-intl:
 * it used to come from the InvoicePrint message namespace, which followed the
 * user's UI locale — so a Hindi user got a Hindi invoice and an Assamese user
 * got every label printed as "??", because the embedded Noto Sans has no
 * Bengali-script glyphs. Keeping it here makes the English-only rule
 * structural rather than a convention. The UI strings around the PDF
 * (Preview / Download buttons, the preview dialog) are still translated.
 */

/** "9" for whole rates, "2.5" for GST halves like 5% -> 2.5% + 2.5%. */
function formatRate(rate: number): string {
  return Number.isInteger(rate) ? String(rate) : rate.toFixed(1)
}

/**
 * The single tax rate shared by every line, or null when lines differ.
 *
 * The summary rows used to print the FIRST line's rate, so an invoice with 5%
 * and 18% items showed e.g. "CGST @2.5%" next to the combined CGST of both —
 * wrong on a tax invoice. With mixed rates the row now says just "CGST"; the
 * per-rate split is in the HSN/SAC table right below it.
 */
function uniformRate(lines: { tax_rate: number }[]): number | null {
  if (lines.length === 0) return null
  const first = lines[0].tax_rate
  return lines.every((line) => line.tax_rate === first) ? first : null
}

function taxRowLabels(lines: { tax_rate: number }[]) {
  const rate = uniformRate(lines)
  return {
    cgstLabel: rate === null ? "CGST" : `CGST @${formatRate(rate / 2)}%`,
    sgstLabel: rate === null ? "SGST" : `SGST @${formatRate(rate / 2)}%`,
    igstLabel: rate === null ? "IGST" : `IGST @${formatRate(rate)}%`,
  }
}

/** Text shared verbatim by both documents. */
const COMMON = {
  gstinLabel: "GSTIN",
  panLabel: "PAN Number",
  mobileLabel: "Mobile",
  addressLabel: "Address",
  placeOfSupplyLabel: "Place of Supply",
  snoLabel: "S.NO.",
  itemsLabel: "ITEMS",
  qtyLabel: "QTY.",
  rateLabel: "RATE",
  amountLabel: "AMOUNT",
  unitAbbrev: "PCS",
  totalLabel: "TOTAL",
  hsnSacLabel: "HSN/SAC",
  taxableValueLabel: "Taxable Value",
  cgstColumnLabel: "CGST",
  sgstColumnLabel: "SGST",
  igstColumnLabel: "IGST",
  rateColumnLabel: "Rate",
  amountColumnLabel: "Amount",
  totalTaxAmountLabel: "Total Tax Amount",
  amountInWordsLabel: "Total Amount (in words)",
  authorisedSignatoryLabel: "Authorised Signatory For",
  roundOffLabel: "Round Off",
  bankDetailsLabel: "Bank Details",
  accountHolderLabel: "Account Holder",
  accountNumberLabel: "Account No.",
  ifscLabel: "IFSC",
  bankNameLabel: "Bank",
} as const

export function invoicePdfLabels(
  lines: { tax_rate: number }[]
): InvoicePdfLabels {
  return {
    ...COMMON,
    ...taxRowLabels(lines),
    taxInvoice: "TAX INVOICE",
    originalForRecipient: "ORIGINAL FOR RECIPIENT",
    invoiceNoLabel: "Invoice No.",
    invoiceDateLabel: "Invoice Date",
    billToLabel: "Bill To",
    shipToLabel: "Ship To",
  }
}

export function purchaseBillPdfLabels(
  lines: { tax_rate: number }[]
): PurchaseBillPdfLabels {
  return {
    ...COMMON,
    ...taxRowLabels(lines),
    purchaseBill: "PURCHASE BILL",
    billNoLabel: "Bill No.",
    billDateLabel: "Bill Date",
    vendorInvoiceNoLabel: "Vendor Invoice No.",
    vendorLabel: "VENDOR",
  }
}
