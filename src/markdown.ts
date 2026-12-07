export interface Section {
  heading: string;
  body: string;
}

/**
 * Splits markdown into one section per line matching `pattern` (level-2 headings by default).
 * Text before the first heading becomes a section named `preamble`. Sections with no body are dropped.
 */
export function splitSections(markdown: string, pattern = "^## ", preamble = "Introduction"): Section[] {
  const heading = new RegExp(pattern);
  const sections: Section[] = [];
  let current: Section = { heading: preamble, body: "" };
  for (const line of markdown.split(/\r?\n/)) {
    if (heading.test(line)) {
      sections.push(current);
      current = { heading: line.replace(/^#+\s*/, "").trim(), body: "" };
    } else {
      current.body += `${line}\n`;
    }
  }
  sections.push(current);
  return sections.map((s) => ({ ...s, body: s.body.trim() })).filter((s) => s.body);
}
