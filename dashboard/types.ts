import type { PipelineResult } from '../src-pipeline/index.js';

export interface RunRequest {
  claim: string;
  apiKey: string;
  requester?: string;
}

export type ServerEvent = { type: 'progress'; step: string } | { type: 'result'; result: PipelineResult; saved?: SavedNote };

/** Whether a completed run was written into data/ for a pull request. */
export type SavedNote = { files: string[] } | { error: string };
