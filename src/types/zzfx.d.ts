declare module 'zzfx' {
  export const ZZFX: {
    volume: number;
    sampleRate: number;
    play: (...parameters: Array<number | undefined>) => AudioBufferSourceNode | undefined;
  };
  export function zzfx(...parameters: Array<number | undefined>): AudioBufferSourceNode | undefined;
}
