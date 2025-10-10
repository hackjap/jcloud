/**
 * Utilities to extract meaningful information from a markdown document
 * and build a condensed markdown suitable for AI context.
 */

type Heading = { level: number; text: string; anchor: string; index: number };

function slugifyAnchor(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s-가-힣]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

function extractHeadings(markdown: string): Heading[] {
  const lines = markdown.split('\n');
  const headings: Heading[] = [];
  lines.forEach((line, idx) => {
    const match = /^(#{1,3})\s+(.*)$/.exec(line);
    if (match) {
      const level = match[1].length;
      const text = match[2].trim();
      headings.push({ level, text, anchor: slugifyAnchor(text), index: idx });
    }
  });
  return headings;
}

function normalizeWhitespace(text: string): string {
  return text
    .replace(/\s+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function cleanMarkdown(markdown: string): string {
  // Basic token cleanup
  const text = markdown
    .replace(/\bNaN\b/gi, '')
    .replace(/\bnull\b/gi, '')
    .replace(/\bundefined\b/gi, '')
    .replace(/\bUnnamed:\s*\d+\b/gi, '')
    .replace(/\u00a0/g, ' ');

  const lines = text.split('\n');
  const cleaned: string[] = [];

  for (const raw of lines) {
    let line = raw;
    const trimmed = line.trim();

    // Drop obviously meaningless lines
    if (!trimmed) {
      cleaned.push('');
      continue;
    }
    if (/^(?:[-–—]+|[|\-\s]+)$/.test(trimmed)) {
      // keep table header separators, drop lone noise lines without header context
      cleaned.push(trimmed.includes('|') ? trimmed : '');
      continue;
    }
    if (/^(?:n\/a|na|none)$/i.test(trimmed)) continue;

    if (trimmed.includes('|')) {
      // Table row: remove rows where all cells are empty after cleanup
      const cells = trimmed
        .split('|')
        .map(c => c.replace(/\b(?:NaN|null|undefined)\b/gi, '').trim())
        .filter((_c, i, arr) => !(i === 0 || i === arr.length - 1));
      const allEmpty =
        cells.length > 0 && cells.every(c => !c || /^-+$/.test(c));
      if (allEmpty) continue;
      line = '|' + cells.join(' | ') + '|';
    }

    // Collapse multiple spaces
    line = line.replace(/\s{2,}/g, ' ');
    cleaned.push(line);
  }

  return normalizeWhitespace(cleaned.join('\n'));
}

function extractBullets(markdown: string, limit = 10): string[] {
  const lines = markdown.split('\n');
  const bullets: string[] = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (/^([-*+]\s+|\d+\.\s+)/.test(trimmed)) {
      const point = trimmed.replace(/^([-*+]|\d+\.)\s+/, '').trim();
      if (point.length >= 5) bullets.push(point);
      if (bullets.length >= limit) break;
    }
  }
  return bullets;
}

function extractKeyValues(
  markdown: string,
  limit = 12
): Array<{ key: string; value: string }> {
  const lines = markdown.split('\n');
  const pairs: Array<{ key: string; value: string }> = [];
  const kvRegex = /^([A-Za-z가-힣0-9 _\-/]{2,40})\s*[:：]\s+(.{1,200})$/;
  for (const raw of lines) {
    const line = raw.trim();
    const m = kvRegex.exec(line);
    if (m) {
      const key = m[1].trim();
      const value = m[2].trim();
      if (key && value) pairs.push({ key, value });
      if (pairs.length >= limit) break;
    }
  }
  return pairs;
}

function countOccurrences(markdown: string) {
  const codeBlocks = (markdown.match(/```[\s\S]*?```/g) || []).length;
  const images = (markdown.match(/!\[[^\]]*\]\([^\)]+\)/g) || []).length;
  const links = (markdown.match(/\[[^\]]+\]\([^\)]+\)/g) || []).length;
  const tables = (markdown.match(/\n\|[^\n]*\|\n\|\s*-[-|\s]*\|/g) || [])
    .length;
  return { codeBlocks, images, links, tables };
}

function pickRelevantSections(
  markdown: string,
  headings: Heading[],
  maxSections = 5,
  maxCharsPer = 2000
): Array<{ heading: Heading; content: string }> {
  if (headings.length === 0) return [];

  const prioritizedKeywords =
    /\b(개요|overview|introduction|요약|summary|목표|objective|requirements|요구사항|architecture|아키텍처|design|api|security|보안|performance|성능|testing|테스트|constraints|제약)\b/i;
  const lines = markdown.split('\n');

  const sections: Array<{ heading: Heading; content: string; score: number }> =
    headings.map((h, idx) => {
      const start = h.index + 1;
      const end =
        idx + 1 < headings.length ? headings[idx + 1].index : lines.length;
      const raw = lines.slice(start, end).join('\n').trim();
      const score = prioritizedKeywords.test(h.text) ? 2 : 1;
      return { heading: h, content: raw.slice(0, maxCharsPer).trim(), score };
    });

  sections.sort((a, b) => b.score - a.score);
  return sections
    .slice(0, Math.min(maxSections, sections.length))
    .map(s => ({ heading: s.heading, content: s.content }));
}

function extractSummary(
  markdown: string,
  maxLines = 5,
  maxChars = 500
): string {
  const lines = markdown
    .split('\n')
    .map(l => l.trim())
    .filter(l => l.length > 0 && !l.startsWith('#'));
  const summary = lines.slice(0, maxLines).join(' ');
  return summary.slice(0, maxChars);
}

export function extractMeaningfulMarkdown(
  markdown: string,
  title?: string
): { condensedMarkdown: string; details: Record<string, any> } {
  const cleaned = cleanMarkdown(markdown);
  const headings = extractHeadings(cleaned);
  const bullets = extractBullets(cleaned);
  const keyValues = extractKeyValues(cleaned);
  const stats = countOccurrences(cleaned);
  const summary = extractSummary(cleaned);
  const sections = pickRelevantSections(cleaned, headings);

  const toc = headings
    .slice(0, 20)
    .map(h => `- ${'#'.repeat(h.level)} [${h.text}](#${h.anchor})`)
    .join('\n');

  const sectionsMd = sections
    .map(s => `### ${s.heading.text}\n\n${s.content}`)
    .join('\n\n');

  const kvMd = keyValues.length
    ? keyValues.map(kv => `- **${kv.key}**: ${kv.value}`).join('\n')
    : '';

  const bulletsMd = bullets.length ? bullets.map(b => `- ${b}`).join('\n') : '';

  const docTitle = title
    ? `# ${title}`
    : headings.find(h => h.level === 1)?.text
      ? `# ${headings.find(h => h.level === 1)!.text}`
      : '# Extracted Summary';

  const condensed = [
    `${docTitle}`,
    '',
    summary ? `> ${summary}` : '',
    '',
    toc ? '## Table of Contents\n' + toc : '',
    '',
    kvMd ? '## Key Information\n' + kvMd : '',
    '',
    bulletsMd ? '## Key Points\n' + bulletsMd : '',
    '',
    sectionsMd ? '## Relevant Sections\n' + sectionsMd : '',
  ]
    .filter(Boolean)
    .join('\n');

  const details = {
    headings,
    bulletsCount: bullets.length,
    keyValuesCount: keyValues.length,
    stats,
    summaryLength: summary.length,
    selectedSectionCount: sections.length,
    cleaned: true,
  };

  return { condensedMarkdown: condensed, details };
}

export { extractHeadings, cleanMarkdown };
