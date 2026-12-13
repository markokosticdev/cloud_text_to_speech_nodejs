export function measuredLength(value: string, countUtf8Bytes: boolean): number {
  return countUtf8Bytes ? Buffer.byteLength(value) : value.length;
}

/**
 * End index for a window of `maxUnits` characters, or UTF-8 bytes when
 * `countUtf8Bytes` is set. The index is always on a code-point boundary.
 */
export function windowEnd(
  text: string,
  start: number,
  maxUnits: number,
  countUtf8Bytes: boolean,
): number {
  if (maxUnits <= 0) {
    return start;
  }
  if (!countUtf8Bytes) {
    return Math.min(start + maxUnits, text.length);
  }

  let end = start;
  let bytes = 0;
  while (end < text.length) {
    const code = text.codePointAt(end);
    if (code === undefined) {
      break;
    }
    const char = String.fromCodePoint(code);
    const size = Buffer.byteLength(char);
    if (bytes + size > maxUnits) {
      break;
    }
    bytes += size;
    end += char.length;
  }
  return end;
}
