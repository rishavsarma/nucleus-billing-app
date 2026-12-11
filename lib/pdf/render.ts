"use client"

/**
 * Shared client-side PDF render + delivery helpers, used by both the invoice
 * and purchase-bill PDFs so the two can never drift apart.
 *
 * `@formepdf/core` is imported by its explicit `/browser` subpath (rather than
 * relying on the bundler picking the "browser" export condition) so this always
 * resolves to the WASM build that runs client-side, and is dynamically imported
 * so the ~2.6 MB (brotli) WASM binary only downloads the first time a PDF is
 * actually produced — not on every visit to a page that merely has a
 * Preview/Download button.
 */
export async function renderPdfBlob(
  element: React.ReactElement
): Promise<Blob> {
  const { renderDocument } = await import("@formepdf/core/browser")
  const bytes = await renderDocument(element)
  return new Blob([bytes as unknown as BlobPart], { type: "application/pdf" })
}

/** Triggers a browser download of an already-rendered PDF. */
export function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

/** Renders and triggers a browser download in one step. */
export async function downloadPdf(
  element: React.ReactElement,
  filename: string
) {
  saveBlob(await renderPdfBlob(element), filename)
}
