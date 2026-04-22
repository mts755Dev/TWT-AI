// Generate a minimal single-page PDF sample lesson for testing the uploader.
// No third-party deps — we hand-roll a PDF 1.4 object tree with correct
// byte offsets in the xref table so pdfjs-dist can extract the text.
//
// Run: `node scripts/make-sample-pdf.mjs` (outputs ./sample-lesson.pdf)

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(__dirname, "..", "sample-lesson.pdf");

const title = "Photosynthesis: How Plants Make Their Own Food";

const body = [
  "Almost every living thing on Earth depends on plants. Plants are producers,",
  "which means they make their own food. They do this through a process called",
  "photosynthesis. The word comes from two Greek roots: photo (light) and",
  "synthesis (putting together). During photosynthesis, a plant puts energy",
  "from the Sun together with water and carbon dioxide to build sugar.",
  "",
  "Photosynthesis happens mostly in the leaves. Inside plant cells are tiny",
  "structures called chloroplasts. Chloroplasts contain a green pigment named",
  "chlorophyll. Chlorophyll is what gives leaves their color, but more",
  "importantly, it captures energy from sunlight. That captured energy powers",
  "the chemical reactions of photosynthesis.",
  "",
  "A plant needs three raw ingredients to carry out photosynthesis. First, it",
  "pulls water up from the soil through its roots. Next, it takes in carbon",
  "dioxide from the air through tiny openings on its leaves called stomata.",
  "Finally, it absorbs sunlight through chlorophyll. When these three",
  "ingredients come together in the chloroplasts, the plant rearranges their",
  "atoms to form glucose, a simple sugar, and oxygen.",
  "",
  "The plant uses glucose as fuel for growth. Extra glucose can be linked",
  "together into longer chains called starch and stored for later. The oxygen",
  "produced during photosynthesis is released into the air through the same",
  "stomata that let carbon dioxide in. That released oxygen is the oxygen we",
  "breathe. In other words, every breath you take is possible because plants",
  "are busy doing photosynthesis somewhere on the planet.",
  "",
  "Photosynthesis is often summarized by a single equation:",
  "",
  "   6 CO2  +  6 H2O  +  light energy    ->    C6H12O6  +  6 O2",
  "",
  "In plain language: six molecules of carbon dioxide plus six molecules of",
  "water, powered by light, produce one molecule of glucose and six molecules",
  "of oxygen. This reaction is the starting point of nearly every food chain.",
  "When a rabbit eats grass, it is really eating stored sunlight. When a hawk",
  "eats the rabbit, the hawk is getting that same energy, two steps removed.",
  "",
  "Several factors change how fast a plant can photosynthesize. More light",
  "usually means a faster rate, up to a point. Warmer temperatures speed up",
  "the reactions, but very high heat damages the plant's enzymes and slows",
  "things back down. A higher amount of carbon dioxide in the air can also",
  "boost the rate. This is one reason scientists study photosynthesis closely",
  "as the Earth's climate changes.",
  "",
  "Understanding photosynthesis helps us understand life itself. It is the",
  "process that moves energy from the Sun into our food, our bodies, and even",
  "the fuels we burn. Without it, the air would have no oxygen and the land",
  "would have no plants to feed the animals that depend on them.",
];

const lines = [title, "", ...body];

// Escape PDF string literal characters.
function esc(s) {
  return s.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

// Build the text content stream. We use "TJ/Tj" operators inside a BT/ET
// block and `T*` for new line using a preset leading (TL).
const FONT_SIZE = 11;
const LINE_HEIGHT = 15;
const LEFT_MARGIN = 64;
const TOP_Y = 748;

let stream = "BT\n";
stream += `/F1 ${FONT_SIZE} Tf\n`;
stream += `${LINE_HEIGHT} TL\n`;
stream += `${LEFT_MARGIN} ${TOP_Y} Td\n`;
for (const line of lines) {
  stream += `(${esc(line)}) Tj T*\n`;
}
stream += "ET\n";

// Assemble the object tree.
const objects = [
  // 1: Catalog
  "<< /Type /Catalog /Pages 2 0 R >>",
  // 2: Pages
  "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
  // 3: Page (Letter size: 612 x 792 points)
  "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] " +
    "/Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
  // 4: Content stream
  `<< /Length ${Buffer.byteLength(stream, "binary")} >>\nstream\n${stream}endstream`,
  // 5: Font
  "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
];

// Header — include a binary comment so PDF readers treat the file as binary.
let buf = Buffer.from("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n", "binary");

const offsets = [];
for (let i = 0; i < objects.length; i++) {
  offsets.push(buf.length);
  const chunk = `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  buf = Buffer.concat([buf, Buffer.from(chunk, "binary")]);
}

// xref
const xrefStart = buf.length;
let xref = `xref\n0 ${objects.length + 1}\n`;
xref += "0000000000 65535 f \n";
for (const off of offsets) {
  xref += `${String(off).padStart(10, "0")} 00000 n \n`;
}
xref += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\n`;
xref += `startxref\n${xrefStart}\n%%EOF\n`;

buf = Buffer.concat([buf, Buffer.from(xref, "binary")]);

fs.writeFileSync(OUT, buf);
console.log(
  `Wrote ${OUT} (${buf.length.toLocaleString()} bytes, ${lines.length} lines).`,
);
