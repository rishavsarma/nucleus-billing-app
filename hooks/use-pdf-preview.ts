"use client"

import { useRef, useState } from "react"
import { renderPdfBlob, saveBlob } from "@/lib/pdf/render"

type Preview = { blob: Blob; url: string }

/**
 * Preview + Download state for a client-rendered PDF, shared by the invoice
 * and purchase-bill detail pages. Pair with <PdfPreviewDialog>.
 *
 * - The object URL is created only after the render finishes AND is still
 *   wanted. Closing the dialog (or re-opening it) bumps a request counter, so
 *   a render that completes late is simply discarded instead of leaving an
 *   unrevoked multi-MB blob URL behind. PdfPreviewDialog revokes the URL it
 *   shows when it changes or unmounts.
 * - Download reuses the blob already on screen when there is one, instead of
 *   running the WASM renderer a second time.
 */
export function usePdfPreview({
  build,
  filename,
  onError,
}: {
  build: () => Promise<React.ReactElement>
  filename: () => string
  onError: () => void
}) {
  const [open, setOpen] = useState(false)
  const [preview, setPreview] = useState<Preview | null>(null)
  const [isPreparing, setIsPreparing] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)
  const requestRef = useRef(0)

  async function openPreview() {
    const request = ++requestRef.current
    setPreview(null)
    setOpen(true)
    setIsPreparing(true)
    try {
      const blob = await renderPdfBlob(await build())
      if (request !== requestRef.current) return
      setPreview({ blob, url: URL.createObjectURL(blob) })
    } catch {
      if (request !== requestRef.current) return
      onError()
      setOpen(false)
    } finally {
      if (request === requestRef.current) setIsPreparing(false)
    }
  }

  function onOpenChange(next: boolean) {
    setOpen(next)
    if (!next) {
      requestRef.current += 1 // discard any render still in flight
      setPreview(null)
      setIsPreparing(false)
    }
  }

  async function download() {
    setIsDownloading(true)
    try {
      const blob = preview?.blob ?? (await renderPdfBlob(await build()))
      saveBlob(blob, filename())
    } catch {
      onError()
    } finally {
      setIsDownloading(false)
    }
  }

  return {
    open,
    onOpenChange,
    url: preview?.url ?? null,
    isPreparing,
    isDownloading,
    openPreview,
    download,
  }
}
