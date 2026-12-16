export interface Scrap {
  html: string;
  image?: { src: string; alt: string; caption?: string };
}

const DIVIDER_PATTERN = /^[ \t]{0,3}[-*_](?:[ \t]*[-*_]){2,}[ \t]*$/m;
const IMAGE_ONLY_PATTERN = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$/;

function stripLeadingHeadings(text: string): string {
  const lines = text.split("\n");
  let i = 0;
  while (i < lines.length && (/^#{1,6}\s/.test(lines[i]) || !lines[i].trim())) {
    i++;
  }
  return lines.slice(i).join("\n").trim();
}

const HTML_DIVIDER = /<hr\s*\/?>/;
const HTML_HEADINGS = /^(\s*<h[1-6][^>]*>[\s\S]*?<\/h[1-6]>)+/;

export function parseScraps(body: string, html: string): Scrap[] {
  const rendered = html
    .split(HTML_DIVIDER)
    .map((part) => part.replace(HTML_HEADINGS, "").trim())
    .filter(Boolean);
  const sources = body
    .split(DIVIDER_PATTERN)
    .map((part) => stripLeadingHeadings(part.trim()))
    .filter(Boolean);
  if (rendered.length !== sources.length) {
    throw new Error("Scraps markdown and rendered HTML are out of step");
  }

  return sources.map((content, i) => {
    const image = content.match(IMAGE_ONLY_PATTERN);
    return {
      html: rendered[i],
      ...(image && {
        image: {
          alt: image[1],
          src: image[2],
          ...(image[3] && { caption: image[3] }),
        },
      }),
    };
  });
}
