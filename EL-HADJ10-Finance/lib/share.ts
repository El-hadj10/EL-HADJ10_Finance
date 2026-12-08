import { Capacitor, registerPlugin } from "@capacitor/core";
import { buildPdf, type PdfBrand, type PdfDocument } from "./pdf";

type PdfSharePlugin = {
  share(options: { fileName: string; base64: string; subject?: string; text?: string }): Promise<void>;
};

const PdfShare = registerPlugin<PdfSharePlugin>("PdfShare");

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunk));
  }
  return btoa(binary);
}

/** Construit le PDF et ouvre le partage natif, ou télécharge le fichier sur le web. */
export async function sharePdfDocument(doc: PdfDocument, brand: PdfBrand, fileName: string): Promise<void> {
  const bytes = buildPdf(doc, brand);
  if (Capacitor.isNativePlatform()) {
    await PdfShare.share({
      fileName,
      base64: toBase64(bytes),
      subject: `${doc.title} — ${brand.appName}`,
      text: `${doc.title} généré par ${brand.appName}.`,
    });
    return;
  }

  const file = new File([bytes as BlobPart], fileName, { type: "application/pdf" });
  const shareData: ShareData = { files: [file], title: doc.title, text: `${doc.title} — ${brand.appName}` };
  if (typeof navigator.share === "function" && (!navigator.canShare || navigator.canShare(shareData))) {
    try {
      await navigator.share(shareData);
      return;
    } catch (error) {
      if ((error as DOMException)?.name === "AbortError") return;
    }
  }

  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
