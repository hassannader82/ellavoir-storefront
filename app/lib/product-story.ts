/** Plain text from a fragment of supplier HTML. */
function textOf(html: string) {
  return html
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#39;|&rsquo;|&#8217;/g, "’")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Splits the supplier's description into what a jeweller would show: the story,
 * the measurements, and the materials with a line about each.
 */
export function parseDescription(html: string) {
  const story: string[] = [];
  const details: [string, string][] = [];
  const materials: { name: string; text: string }[] = [];
  const parts = html.split(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/i);
  // parts: [before, heading1, body1, heading2, body2, …]
  const sections: { heading: string; paragraphs: string[] }[] = [];
  const paragraphsOf = (body: string) =>
    Array.from(body.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi), (match) => textOf(match[1] ?? "")).filter(
      Boolean,
    );
  if (parts[0] && textOf(parts[0])) sections.push({ heading: "description", paragraphs: paragraphsOf(parts[0]) });
  for (let index = 1; index < parts.length; index += 2) {
    sections.push({
      heading: textOf(parts[index] ?? "").toLowerCase(),
      paragraphs: paragraphsOf(parts[index + 1] ?? ""),
    });
  }
  for (const section of sections) {
    if (section.heading.startsWith("detail") || section.heading.startsWith("size")) {
      for (const line of section.paragraphs) {
        const [label, ...rest] = line.split(":");
        if (rest.length) details.push([label.trim(), rest.join(":").trim()]);
        else story.push(line);
      }
    } else if (section.heading.startsWith("material")) {
      for (let index = 0; index < section.paragraphs.length; index += 1) {
        const name = section.paragraphs[index] ?? "";
        const next = section.paragraphs[index + 1];
        if (name.length < 70 && !/[.!?]$/.test(name) && next) {
          materials.push({ name, text: next });
          index += 1;
        } else {
          materials.push({ name: "", text: name });
        }
      }
    } else {
      story.push(...section.paragraphs.map((line) => line.replace(/\.(?=[A-Z])/g, ". ")));
    }
  }
  return { story, details, materials };
}

