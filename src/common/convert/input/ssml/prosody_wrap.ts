const NATIVE_PROSODY = 'default';

/**
 * Wraps inner SSML in prosody only for values the providers accept.
 * The library uses "default" to mean the voice's native rate and pitch.
 * Google and Azure reject that token on rate, and Polly rejects it on rate.
 * Polly does accept pitch="default", which is the same as omitting pitch.
 */
export function prosodyWrap(rate: string, pitch: string, inner: string): string {
  const attributes: string[] = [];
  if (rate && rate !== NATIVE_PROSODY) {
    attributes.push(`rate="${rate}"`);
  }
  if (pitch && pitch !== NATIVE_PROSODY) {
    attributes.push(`pitch="${pitch}"`);
  }
  if (attributes.length === 0) {
    return inner;
  }
  return `<prosody ${attributes.join(' ')}>${inner}</prosody>`;
}
