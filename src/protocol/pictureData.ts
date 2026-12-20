/**
 * Browsers put extras into the pictures they write, a colour profile above all:
 * about 500 bytes, more than a tiny picture itself. Only the picture is kept
 */
export function bare(url: string): string {
  const data = atob(url.slice(url.indexOf(",") + 1));
  const type = url.slice(0, url.indexOf(",") + 1);

  if (data.startsWith("RIFF") && data.slice(8, 12) === "WEBP") {
    for (let at = 12; at + 8 <= data.length;) {
      const size = [3, 2, 1, 0].reduce(
        (sum, i) => sum * 256 + data.charCodeAt(at + 4 + i),
        0,
      );
      // chunks are padded to an even length
      const end = at + 8 + size + (size % 2);
      const name = data.slice(at, at + 4);
      if (name === "VP8 " || name === "VP8L") {
        const body = "WEBP" + data.slice(at, end);
        const length = String.fromCharCode(
          ...[0, 8, 16, 24].map((shift) => (body.length >> shift) & 255),
        );
        return type + btoa("RIFF" + length + body);
      }
      at = end;
    }
    return url;
  }

  if (data.startsWith("\xff\xd8")) {
    let out = data.slice(0, 2);
    let at = 2;
    // segments up to the picture itself; APP1..APP15 and comments are extras
    while (at + 4 <= data.length && data.charCodeAt(at + 1) !== 0xda) {
      const marker = data.charCodeAt(at + 1);
      const end =
        at + 2 + data.charCodeAt(at + 2) * 256 + data.charCodeAt(at + 3);
      if (!(marker >= 0xe1 && marker <= 0xef) && marker !== 0xfe)
        out += data.slice(at, end);
      at = end;
    }
    return type + btoa(out + data.slice(at));
  }

  return url;
}
