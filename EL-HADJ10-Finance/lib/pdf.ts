/**
 * Générateur PDF minimaliste, sans dépendance.
 *
 * Une page A4, en-tête émeraude et or, champs, paragraphe et tableau paginé.
 * Les textes sont encodés en WinAnsi (Latin-1 + symboles courants) pour rester
 * lisibles avec les polices Helvetica embarquées dans tous les lecteurs PDF.
 */

export type PdfRow = { label: string; value: string };

export type PdfDocument = {
  title: string;
  subtitle?: string;
  amount?: { label: string; value: string };
  rows?: PdfRow[];
  section?: { title: string; body: string };
  table?: { title: string; columns: string[]; rows: string[][] };
  footnote?: string;
};

export type PdfBrand = {
  appName: string;
  tagline: string;
  userName: string;
};

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN = 44;
const BOTTOM = 66;

const SPECIAL: Record<string, string> = {
  "€": "\x80",
  "‚": "\x82",
  "ƒ": "\x83",
  "„": "\x84",
  "…": "\x85",
  "†": "\x86",
  "‡": "\x87",
  "ˆ": "\x88",
  "‰": "\x89",
  "Š": "\x8a",
  "‹": "\x8b",
  "Œ": "\x8c",
  "Ž": "\x8e",
  "‘": "\x91",
  "’": "\x92",
  "“": "\x93",
  "”": "\x94",
  "•": "\x95",
  "–": "\x96",
  "—": "\x97",
  "˜": "\x98",
  "™": "\x99",
  "š": "\x9a",
  "›": "\x9b",
  "œ": "\x9c",
  "ž": "\x9e",
  "Ÿ": "\x9f",
};

/** Convertit un texte en octets WinAnsi (les caractères non couverts deviennent « ? »). */
function winAnsi(input: string): string {
  return [...input.normalize("NFC")]
    .map((char) => {
      const code = char.codePointAt(0) ?? 63;
      if (code === 10 || code === 13 || code === 9) return " ";
      if (code >= 32 && code <= 126) return char;
      if (SPECIAL[char]) return SPECIAL[char];
      if (code >= 160 && code <= 255) return char;
      return "?";
    })
    .join("");
}

function escapePdf(text: string): string {
  return winAnsi(text).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

/** Largeur approximative du texte (Helvetica). */
function textWidth(text: string, size: number): number {
  return winAnsi(text).length * size * 0.52;
}

function wrap(text: string, size: number, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (textWidth(candidate, size) <= maxWidth) {
      line = candidate;
    } else {
      if (line) lines.push(line);
      line = word;
      while (textWidth(line, size) > maxWidth && line.length > 1) {
        let cut = line.length - 1;
        while (cut > 1 && textWidth(line.slice(0, cut), size) > maxWidth) cut -= 1;
        lines.push(line.slice(0, cut));
        line = line.slice(cut);
      }
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [""];
}

class PdfWriter {
  private pages: string[] = [];
  private content: string[] = [];
  private y = 0;

  constructor(private readonly brand: PdfBrand, private readonly doc: PdfDocument) {
    this.newPage();
  }

  private op(value: string) {
    this.content.push(value);
  }

  private fill(color: string) {
    this.op(`${color} rg`);
  }

  private stroke(color: string) {
    this.op(`${color} RG`);
  }

  private rect(x: number, y: number, w: number, h: number, color: string) {
    this.fill(color);
    this.op(`${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
  }

  private line(x1: number, y1: number, x2: number, y2: number, color: string, width = 0.7) {
    this.stroke(color);
    this.op(`${width} w ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`);
  }

  private text(x: number, y: number, size: number, font: "F1" | "F2", color: string, value: string) {
    this.fill(color);
    this.op(`BT /${font} ${size} Tf ${x.toFixed(2)} ${y.toFixed(2)} Td (${escapePdf(value)}) Tj ET`);
  }

  private header() {
    this.rect(0, PAGE_H - 92, PAGE_W, 92, "0.078 0.153 0.114");
    this.rect(0, PAGE_H - 96, PAGE_W, 4, "0.780 0.643 0.353");
    this.text(MARGIN, PAGE_H - 46, 19, "F2", "1 0.96 0.85", this.brand.appName.toUpperCase());
    this.text(MARGIN, PAGE_H - 62, 8, "F1", "0.72 0.79 0.73", "FINANCE · DOCUMENT PERSONNEL");
    const date = new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short", year: "numeric" }).format(new Date());
    this.text(PAGE_W - MARGIN - 80, PAGE_H - 48, 9, "F1", "0.78 0.70 0.53", date);
    this.y = PAGE_H - 126;
  }

  newPage() {
    if (this.content.length) this.pages.push(this.content.join("\n"));
    this.content = [];
    this.header();
  }

  private ensure(space: number) {
    if (this.y - space < BOTTOM) this.newPage();
  }

  titleBlock() {
    this.text(MARGIN, this.y, 23, "F2", "0.12 0.16 0.13", this.doc.title);
    this.y -= 21;
    if (this.doc.subtitle) {
      this.text(MARGIN, this.y, 10, "F1", "0.42 0.47 0.43", this.doc.subtitle);
      this.y -= 16;
    }
    this.line(MARGIN, this.y, PAGE_W - MARGIN, this.y, "0.85 0.87 0.83", 0.8);
    this.y -= 22;

    if (this.doc.amount) {
      this.rect(MARGIN, this.y - 56, PAGE_W - MARGIN * 2, 64, "0.945 0.955 0.935");
      this.text(MARGIN + 16, this.y - 21, 8, "F1", "0.42 0.47 0.43", this.doc.amount.label.toUpperCase());
      this.text(MARGIN + 16, this.y - 46, 24, "F2", "0.12 0.16 0.13", this.doc.amount.value);
      this.y -= 82;
    }
  }

  rows() {
    for (const row of this.doc.rows ?? []) {
      const valueLines = wrap(row.value, 11, PAGE_W - MARGIN * 2 - 118);
      const height = Math.max(24, valueLines.length * 14 + 10);
      this.ensure(height + 6);
      this.text(MARGIN, this.y, 8, "F1", "0.48 0.53 0.49", row.label.toUpperCase());
      valueLines.forEach((lineText, index) => {
        this.text(MARGIN + 118, this.y - index * 14, 11, index === 0 ? "F2" : "F1", "0.14 0.18 0.15", lineText);
      });
      this.y -= height;
      this.line(MARGIN, this.y + 4, PAGE_W - MARGIN, this.y + 4, "0.91 0.93 0.90", 0.5);
    }
    this.y -= 10;
  }

  section() {
    if (!this.doc.section) return;
    this.ensure(60);
    this.text(MARGIN, this.y, 8, "F2", "0.48 0.53 0.49", this.doc.section.title.toUpperCase());
    this.y -= 18;
    const lines = wrap(this.doc.section.body, 11, PAGE_W - MARGIN * 2);
    for (const lineText of lines) {
      this.ensure(18);
      this.text(MARGIN, this.y, 11, "F1", "0.14 0.18 0.15", lineText);
      this.y -= 15;
    }
    this.y -= 8;
  }

  table() {
    if (!this.doc.table) return;
    const { title, columns, rows } = this.doc.table;
    this.ensure(60);
    this.text(MARGIN, this.y, 8, "F2", "0.48 0.53 0.49", title.toUpperCase());
    this.y -= 18;
    const colX = [MARGIN, MARGIN + 250, PAGE_W - MARGIN - 120];
    this.text(colX[0], this.y, 8, "F2", "0.42 0.47 0.43", columns[0] ?? "");
    this.text(colX[1], this.y, 8, "F2", "0.42 0.47 0.43", columns[1] ?? "");
    this.text(colX[2], this.y, 8, "F2", "0.42 0.47 0.43", columns[2] ?? "");
    this.y -= 12;
    this.line(MARGIN, this.y, PAGE_W - MARGIN, this.y, "0.85 0.87 0.83", 0.6);
    this.y -= 14;
    for (const row of rows) {
      this.ensure(20);
      this.text(colX[0], this.y, 9.5, "F1", "0.18 0.22 0.19", row[0] ?? "");
      this.text(colX[1], this.y, 9.5, "F1", "0.18 0.22 0.19", row[1] ?? "");
      this.text(colX[2], this.y, 9.5, "F1", "0.42 0.47 0.43", row[2] ?? "");
      this.y -= 17;
    }
  }

  footnote() {
    if (!this.doc.footnote) return;
    this.ensure(40);
    this.y -= 8;
    const lines = wrap(this.doc.footnote, 8, PAGE_W - MARGIN * 2);
    for (const lineText of lines) {
      this.ensure(16);
      this.text(MARGIN, this.y, 8, "F1", "0.48 0.53 0.49", lineText);
      this.y -= 11;
    }
  }

  pagesContent(): string[] {
    if (this.content.length) {
      this.pages.push(this.content.join("\n"));
      this.content = [];
    }
    const total = this.pages.length;
    const stamp = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeStyle: "short" }).format(new Date());
    return this.pages.map((page, index) => {
      const saved = this.content;
      this.content = [];
      this.line(MARGIN, 52, PAGE_W - MARGIN, 52, "0.85 0.87 0.83", 0.6);
      this.text(MARGIN, 38, 8, "F1", "0.48 0.53 0.49", `Généré le ${stamp} · ${this.brand.userName || "Utilisateur"}`);
      this.text(PAGE_W - MARGIN - 70, 38, 8, "F1", "0.48 0.53 0.49", `Page ${index + 1} / ${total}`);
      const footer = this.content.join("\n");
      this.content = saved;
      return `q\n${page}\nQ\n${footer}`;
    });
  }
}

function bytesOf(text: string): Uint8Array {
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i += 1) out[i] = text.charCodeAt(i) & 0xff;
  return out;
}

function concat(parts: Uint8Array[]): Uint8Array {
  const length = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(length);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

/** Construit le PDF complet et renvoie ses octets. */
export function buildPdf(doc: PdfDocument, brand: PdfBrand): Uint8Array {
  const writer = new PdfWriter(brand, doc);
  writer.titleBlock();
  writer.rows();
  writer.section();
  writer.table();
  writer.footnote();
  const pages = writer.pagesContent();

  const objects: Uint8Array[] = [];
  const offsets: number[] = [];
  const parts: Uint8Array[] = [];
  let offset = 0;

  const push = (value: Uint8Array | string) => {
    const bytes = typeof value === "string" ? bytesOf(value) : value;
    parts.push(bytes);
    offset += bytes.length;
  };
  const obj = (id: number, body: Uint8Array | string) => {
    offsets[id] = offset;
    push(`${id} 0 obj\n`);
    push(body);
    push("\nendobj\n");
  };

  push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");

  const pageIds: number[] = [];
  const contentIds: number[] = [];
  let nextId = 5;
  for (let index = 0; index < pages.length; index += 1) {
    pageIds.push(nextId);
    contentIds.push(nextId + 1);
    nextId += 2;
  }

  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(2, `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>`);
  obj(3, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  obj(4, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");

  for (let index = 0; index < pages.length; index += 1) {
    obj(
      pageIds[index],
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentIds[index]} 0 R >>`,
    );
    const stream = bytesOf(pages[index]);
    obj(contentIds[index], concat([bytesOf(`<< /Length ${stream.length} >>\nstream\n`), stream, bytesOf("\nendstream")]));
  }

  const maxId = nextId - 1;
  const xrefOffset = offset;
  const xref = [`xref\n0 ${maxId + 1}\n`, "0000000000 65535 f \n"];
  for (let id = 1; id <= maxId; id += 1) {
    xref.push(`${String(offsets[id] ?? 0).padStart(10, "0")} 00000 n \n`);
  }
  push(xref.join(""));
  push(`trailer\n<< /Size ${maxId + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`);

  return concat(parts);
}
