import type { BranchName, StemName } from "./basicTerms";
import type { TimeSource } from "../models/Calendar";

export const CAST_TIME_MODES = ["current", "solar", "lunar", "ganzhi"] as const;
export type CastTimeMode = (typeof CAST_TIME_MODES)[number];

export interface CurrentTimeInput {
  mode: "current";
}

export interface SolarTimeInput {
  mode: "solar";
  date: Date;
}

export interface LunarTimeInput {
  mode: "lunar";
  year: number;
  month: number;
  day: number;
  isLeapMonth: boolean;
  hourBranch: BranchName;
}

export interface GanZhiTimeInput {
  mode: "ganzhi";
  monthBranch: BranchName;
  dayStem: StemName;
  dayBranch: BranchName;
}

export type CastTimeInput =
  | CurrentTimeInput
  | SolarTimeInput
  | LunarTimeInput
  | GanZhiTimeInput;

export interface CastDraft {
  question: string;
  tags: string[];
  timeInput: CastTimeInput;
}

export interface CastInfo {
  question: string;
  tags: string[];
  timeSource: TimeSource;
}

export interface CastSubmitPayload extends CastInfo {
  coinTotals: number[];
}