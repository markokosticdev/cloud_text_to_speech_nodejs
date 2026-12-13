export enum AudioOutputFormatAmazon {
  pcm = 'pcm',
  mp3 = 'mp3',
  oggVorbis = 'ogg_vorbis',
  oggOpus = 'ogg_opus',
  mulaw = 'mulaw',
  alaw = 'alaw',
}

/** Sample rate Polly requires for formats that accept only one value. */
export function sampleRateForAmazon(outputFormat: string): string | undefined {
  switch (outputFormat) {
    case AudioOutputFormatAmazon.mulaw:
    case AudioOutputFormatAmazon.alaw:
      return '8000';
    case AudioOutputFormatAmazon.oggOpus:
      return '48000';
    default:
      return undefined;
  }
}
