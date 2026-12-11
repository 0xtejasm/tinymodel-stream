export type Device = 'wasm' | 'webgpu';

export interface BenchmarkEntry {
  model: string;
  tokPerSec: number;
  tokens: number;
  device: Device;
  kind: 'chat' | 'benchmark';
  at: number;
}

export interface EvalEntry {
  model: string;
  prompt: string;
  reply: string;
  vote: 'up' | 'down';
  at: number;
}
