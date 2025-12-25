// src/types.ts
export interface VeoSegment {
  id: number;
  time_start: string;
  time_end: string;
  transcript: string;
  transcript_vi: string;
  visual_description_vi: string;
  veo_prompt: string;
}

export interface AnalysisResult {
  segments: VeoSegment[];
}

export enum AppStatus {
  IDLE = 'IDLE',
  UPLOADING = 'UPLOADING',
  ANALYZING = 'ANALYZING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR',
  LOCKED = 'LOCKED' // <--- Đã thêm dòng quan trọng này
}