// Finds links in free text so the UI can warn people. Links in messages and listings are never clickable.
const URL_RE = /(?:https?:\/\/|www\.)\S+/gi;
const SHORT_RE = /\b(?:bit\.ly|tinyurl\.com|t\.co|goo\.gl|cutt\.ly|is\.gd|shorturl\.at|rb\.gy|ow\.ly)\//i;
const OFFPLATFORM_RE = /\b(?:wa\.me|t\.me|telegram\.me|chat\.whatsapp\.com)\//i;

export function findLinks(text: string) {
  const urls = text.match(URL_RE) ?? [];
  return {
    hasLinks: urls.length > 0 || SHORT_RE.test(text) || OFFPLATFORM_RE.test(text),
    shortened: SHORT_RE.test(text),
    offPlatform: OFFPLATFORM_RE.test(text),
  };
}
