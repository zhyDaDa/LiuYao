import { BRANCH_NAMES } from "../types/basicTerms";
import type { BranchName, StemName } from "../types/basicTerms";
import type {
  CastTimeInput,
  GanZhiTimeInput,
  LunarTimeInput,
} from "../types/cast";
import type { TimeSource } from "./Calendar";
import {
  createDateTimeSource,
  getCalendarInfo,
  getDayBranchesForStem,
  getHourBranch,
} from "./Calendar";
import { lunarToSolar, solarToLunar } from "./Lunar";

export function resolveCastTimeInput(input: CastTimeInput): TimeSource {
  switch (input.mode) {
    case "current":
      return createDateTimeSource(new Date());
    case "solar":
      return createDateTimeSource(input.date);
    case "lunar": {
      const hourIndex = BRANCH_NAMES.indexOf(input.hourBranch);
      if (hourIndex < 0) {
        throw new Error(`未知时辰地支：${input.hourBranch}`);
      }
      const date = lunarToSolar({
        year: input.year,
        month: input.month,
        day: input.day,
        isLeapMonth: input.isLeapMonth,
      });
      date.setHours(hourIndex * 2, 0, 0, 0);
      return createDateTimeSource(date);
    }
    case "ganzhi":
      return {
        mode: "ganzhi",
        monthBranch: input.monthBranch,
        dayStem: input.dayStem,
        dayBranch: input.dayBranch,
      };
  }
}

export function getDefaultLunarInput(date = new Date()): LunarTimeInput {
  return {
    mode: "lunar",
    ...solarToLunar(date),
    hourBranch: getHourBranch(date),
  };
}

export function getDefaultGanZhiInput(date = new Date()): GanZhiTimeInput {
  const calendar = getCalendarInfo(createDateTimeSource(date));
  return {
    mode: "ganzhi",
    monthBranch: calendar.monthBranch,
    dayStem: calendar.day[0] as StemName,
    dayBranch: calendar.dayBranch,
  };
}

export function normalizeGanZhiInput(
  input: GanZhiTimeInput,
): GanZhiTimeInput {
  const validBranches = getDayBranchesForStem(input.dayStem);
  if (validBranches.includes(input.dayBranch)) {
    return input;
  }
  return {
    ...input,
    dayBranch: validBranches[0] as BranchName,
  };
}