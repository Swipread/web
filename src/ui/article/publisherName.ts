/**
 * The publisher alone, without the section a source name often carries (« Le Figaro – Actualités », « AlloCiné · Actualités »): the meta line
 * above already names the full source, and the button then holds on one line.
 */
export function publisherName(sourceName: string) {
  return sourceName.split(/\s[-–—·]\s/)[0].trim() || sourceName
}
