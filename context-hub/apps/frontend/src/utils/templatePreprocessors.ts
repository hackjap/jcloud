// Shared preprocessors for template application preview
// Goal: clean noisy tokens and normalize common patterns before parsing

const ZERO_WIDTH = /[\u200B-\u200D\uFEFF]/g;
const NOISE_TOKENS = /\b(?:NaN|null|none|undefined|infinity)\b/gi;

export const basicSanitize = (raw: string): string => {
  if (!raw) return '';
  let text = raw.replace(ZERO_WIDTH, '');
  text = text.replace(NOISE_TOKENS, '');
  // Normalize colon variants and dashes
  text = text.replace(/[：]/g, ':');
  // Collapse 3+ newlines to 2
  text = text.replace(/\n{3,}/g, '\n\n');
  // Trim trailing spaces per line
  text = text
    .split('\n')
    .map(line => line.replace(/\s+$/g, ''))
    .join('\n');
  return text.trim();
};

// Korean transaction spec-oriented preprocessing
export const transactionSpecPreprocess = (raw: string): string => {
  let t = basicSanitize(raw);
  // Replace various separators with ':'
  t = t.replace(/\s*[:：]\s*/g, ': ');
  // Ensure table pipes are aligned by trimming cells
  t = t
    .split('\n')
    .map(line => {
      if (!line.trim().startsWith('|')) return line;
      return (
        '|' +
        line
          .split('|')
          .slice(1, -1)
          .map(c => c.trim())
          .join(' | ') +
        '|'
      );
    })
    .join('\n');
  return t;
};

export const buildApiReadyForTemplate = (raw: string, templateId: string) => {
  const sanitized = basicSanitize(raw);
  const templateSanitized =
    templateId === 'transaction-spec'
      ? transactionSpecPreprocess(raw)
      : sanitized;
  return {
    original: raw,
    sanitized,
    templateSanitized,
  };
};
