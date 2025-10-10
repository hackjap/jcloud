// Lightweight markdown sanitizer for client-side use before context save
// Mirrors server behavior: remove NaN/null/none/infinity tokens, collapse
// excessive blank lines, trim trailing spaces, remove zero-width chars.

const TOKEN_PATTERNS: RegExp[] = [
  /\bNaN\b/gi,
  /\bnull\b/gi,
  /\bnone\b/gi,
  /\binfinity\b/gi,
];

function stripZeroWidth(text: string): string {
  return text.replace(/[\u200B-\u200D\uFEFF]/g, '');
}

export function sanitizeMarkdownClient(markdown: string): string {
  if (!markdown) return markdown;
  let text = stripZeroWidth(markdown);

  TOKEN_PATTERNS.forEach(pat => {
    text = text.replace(pat, '');
  });

  // Clean simple table empty cells like `|    |` -> `| |`
  text = text.replace(/\|\s+\|/g, '| |');

  // Collapse 3+ newlines into 2
  text = text.replace(/\n{3,}/g, '\n\n');

  // Trim trailing spaces per line
  text = text
    .split('\n')
    .map(line => line.replace(/\s+$/g, ''))
    .join('\n');

  return text.trim();
}

