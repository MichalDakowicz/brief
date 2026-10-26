export function docReference(input: string): string {
  let value = input.trim();
  if (!value || /[\r\n\u0000]/.test(value)) throw new Error('paste a link or repository path');
  // Local source filenames also contain dots. Require a host-shaped suffix and
  // exclude common source extensions before treating a bare value as a website.
  if (
    /^[\w.-]+\.[a-z]{2,}(?:\/|$)/i.test(value) &&
    !/\.(?:ts|tsx|js|jsx|md|json|css|html|py|rs|go|java|kt|sql|yaml|yml)$/i.test(value)
  )
    value = 'https://' + value;
  if (/^https?:\/\//i.test(value)) {
    let url: URL;
    try {
      url = new URL(value);
    } catch {
      throw new Error('link is not valid');
    }
    if (!url.hostname) throw new Error('link is not valid');
    return url.href;
  }
  if (/^[a-z][\w+.-]*:/i.test(value) && !/^[a-z]:[\\/]/i.test(value))
    throw new Error('use an http link or repository path');
  return value;
}
