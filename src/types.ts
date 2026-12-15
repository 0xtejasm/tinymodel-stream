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

/** One measured stage of a generation. Only stages that actually ran appear. */
export interface RunStage {
  id: 'parse' | 'chunk' | 'generate' | 'merge';
  label: string;
  ms: number;
}

/** The run behind one finished answer. Held in memory for this tab. */
export interface RunSummary {
  model: string;
  device: Device;
  tokens: number;
  ms: number;
  tokPerSec: number;
  firstTokenMs: number | null;
  stopped: boolean;
  artifact: string;
  stages: RunStage[];
}
