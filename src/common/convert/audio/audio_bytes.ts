/**
 * Normalizes an HTTP audio body to bytes.
 * Axios returns a Node Buffer for `arraybuffer`, which is a Uint8Array.
 * Some adapters return a raw ArrayBuffer instead.
 */
export function toAudioBytes(data: unknown): Uint8Array {
  if (data instanceof Uint8Array) {
    return data;
  }
  if (data instanceof ArrayBuffer) {
    return new Uint8Array(data);
  }
  throw new Error('TTS audio response was not binary data');
}
