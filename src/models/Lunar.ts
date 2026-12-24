export const LUNAR_YEAR_MIN = 1900;
export const LUNAR_YEAR_MAX = 2100;

export const LUNAR_MONTH_NAMES = [
  "正月",
  "二月",
  "三月",
  "四月",
  "五月",
  "六月",
  "七月",
  "八月",
  "九月",
  "十月",
  "冬月",
  "腊月",
] as const;

export const LUNAR_DAY_NAMES = [
  "初一",
  "初二",
  "初三",
  "初四",
  "初五",
  "初六",
  "初七",
  "初八",
  "初九",
  "初十",
  "十一",
  "十二",
  "十三",
  "十四",
  "十五",
  "十六",
  "十七",
  "十八",
  "十九",
  "二十",
  "廿一",
  "廿二",
  "廿三",
  "廿四",
  "廿五",
  "廿六",
  "廿七",
  "廿八",
  "廿九",
  "三十",
] as const;

export interface LunarDate {
  year: number;
  month: number;
  day: number;
  isLeapMonth: boolean;
}

export interface LunarMonthOption {
  month: number;
  isLeapMonth: boolean;
  label: string;
}

export interface LunarDayOption {
  day: number;
  label: string;
}

// 1900-2100 年农历编码：低 4 位为闰月月份（0 表示无闰月），
// 0x10000 位为闰月大小（1 为 30 天），0x8000~0x10 位为各月大小。
const LUNAR_INFO = [
  0x04bd8, 0x04ae0, 0x0a570, 0x054d5, 0x0d260, 0x0d950, 0x16554, 0x056a0,
  0x09ad0, 0x055d2, 0x04ae0, 0x0a5b6, 0x0a4d0, 0x0d250, 0x1d255, 0x0b540,
  0x0d6a0, 0x0ada2, 0x095b0, 0x14977, 0x04970, 0x0a4b0, 0x0b4b5, 0x06a50,
  0x06d40, 0x1ab54, 0x02b60, 0x09570, 0x052f2, 0x04970, 0x06566, 0x0d4a0,
  0x0ea50, 0x06e95, 0x05ad0, 0x02b60, 0x186e3, 0x092e0, 0x1c8d7, 0x0c950,
  0x0d4a0, 0x1d8a6, 0x0b550, 0x056a0, 0x1a5b4, 0x025d0, 0x092d0, 0x0d2b2,
  0x0a950, 0x0b557, 0x06ca0, 0x0b550, 0x15355, 0x04da0, 0x0a5b0, 0x14573,
  0x052b0, 0x0a9a8, 0x0e950, 0x06aa0, 0x0aea6, 0x0ab50, 0x04b60, 0x0aae4,
  0x0a570, 0x05260, 0x0f263, 0x0d950, 0x05b57, 0x056a0, 0x096d0, 0x04dd5,
  0x04ad0, 0x0a4d0, 0x0d4d4, 0x0d250, 0x0d558, 0x0b540, 0x0b6a0, 0x195a6,
  0x095b0, 0x049b0, 0x0a974, 0x0a4b0, 0x0b27a, 0x06a50, 0x06d40, 0x0af46,
  0x0ab60, 0x09570, 0x04af5, 0x04970, 0x064b0, 0x074a3, 0x0ea50, 0x06b58,
  0x055c0, 0x0ab60, 0x096d5, 0x092e0, 0x0c960, 0x0d954, 0x0d4a0, 0x0da50,
  0x07552, 0x056a0, 0x0abb7, 0x025d0, 0x092d0, 0x0cab5, 0x0a950, 0x0b4a0,
  0x0baa4, 0x0ad50, 0x055d9, 0x04ba0, 0x0a5b0, 0x15176, 0x052b0, 0x0a930,
  0x07954, 0x06aa0, 0x0ad50, 0x05b52, 0x04b60, 0x0a6e6, 0x0a4e0, 0x0d260,
  0x0ea65, 0x0d530, 0x05aa0, 0x076a3, 0x096d0, 0x04afb, 0x04ad0, 0x0a4d0,
  0x1d0b6, 0x0d250, 0x0d520, 0x0dd45, 0x0b5a0, 0x056d0, 0x055b2, 0x049b0,
  0x0a577, 0x0a4b0, 0x0aa50, 0x1b255, 0x06d20, 0x0ada0, 0x14b63, 0x09370,
  0x049f8, 0x04970, 0x064b0, 0x168a6, 0x0ea50, 0x06b20, 0x1a6c4, 0x0aae0,
  0x0a2e0, 0x0d2e3, 0x0c960, 0x0d557, 0x0d4a0, 0x0da50, 0x05d55, 0x056a0,
  0x0a6d0, 0x055d4, 0x052d0, 0x0a9b8, 0x0a950, 0x0b4a0, 0x0b6a6, 0x0ad50,
  0x055a0, 0x0aba4, 0x0a5b0, 0x052b0, 0x0b273, 0x06930, 0x07337, 0x06aa0,
  0x0ad50, 0x14b55, 0x04b60, 0x0a570, 0x054e4, 0x0d160, 0x0e968, 0x0d520,
  0x0daa0, 0x16aa6, 0x056d0, 0x04ae0, 0x0a9d4, 0x0a2d0, 0x0d150, 0x0f252,
  0x0d520,
] as const;

// 1900 年正月初一对应公历 1900-01-31。
const LUNAR_BASE_UTC = Date.UTC(1900, 0, 31);

function assertSupportedYear(year: number) {
  if (
    !Number.isInteger(year) ||
    year < LUNAR_YEAR_MIN ||
    year > LUNAR_YEAR_MAX
  ) {
    throw new Error(`农历年份超出支持范围：${year}`);
  }
}

function getLunarYearInfo(year: number) {
  assertSupportedYear(year);
  return LUNAR_INFO[year - LUNAR_YEAR_MIN];
}

export function getLunarLeapMonth(year: number): number {
  return getLunarYearInfo(year) & 0xf;
}

export function getLunarLeapDays(year: number): number {
  const info = getLunarYearInfo(year);
  if ((info & 0xf) === 0) return 0;
  return info & 0x10000 ? 30 : 29;
}

export function getLunarMonthDays(
  year: number,
  month: number,
  isLeapMonth = false,
): number {
  if (month < 1 || month > 12) {
    throw new Error(`农历月份不合法：${month}`);
  }
  const info = getLunarYearInfo(year);
  if (isLeapMonth) {
    if ((info & 0xf) !== month) {
      throw new Error(`${year}年没有闰${LUNAR_MONTH_NAMES[month - 1]}`);
    }
    return info & 0x10000 ? 30 : 29;
  }
  return info & (0x10000 >> month) ? 30 : 29;
}

function getLunarYearDays(year: number): number {
  const info = getLunarYearInfo(year);
  let days = 348;
  for (let mask = 0x8000; mask > 0x8; mask >>= 1) {
    if (info & mask) days += 1;
  }
  return days + getLunarLeapDays(year);
}

export function getLunarMonthOptions(year: number): LunarMonthOption[] {
  const leapMonth = getLunarLeapMonth(year);
  const options: LunarMonthOption[] = [];
  for (let month = 1; month <= 12; month++) {
    options.push({
      month,
      isLeapMonth: false,
      label: `${month}月｜${LUNAR_MONTH_NAMES[month - 1]}`,
    });
    if (leapMonth === month) {
      options.push({
        month,
        isLeapMonth: true,
        label: `闰${month}月｜闰${LUNAR_MONTH_NAMES[month - 1]}`,
      });
    }
  }
  return options;
}

export function getLunarDayOptions(
  year: number,
  month: number,
  isLeapMonth: boolean,
): LunarDayOption[] {
  const days = getLunarMonthDays(year, month, isLeapMonth);
  return Array.from({ length: days }, (_, index) => ({
    day: index + 1,
    label: LUNAR_DAY_NAMES[index],
  }));
}

export function clampLunarDate(
  year: number,
  month: number,
  day: number,
  isLeapMonth: boolean,
): LunarDate {
  assertSupportedYear(year);
  const normalizedMonth = Math.min(Math.max(month, 1), 12);
  const validLeap =
    isLeapMonth && getLunarLeapMonth(year) === normalizedMonth;
  const maxDay = getLunarMonthDays(year, normalizedMonth, validLeap);
  return {
    year,
    month: normalizedMonth,
    day: Math.min(Math.max(day, 1), maxDay),
    isLeapMonth: validLeap,
  };
}

export function lunarToSolar(lunar: LunarDate): Date {
  const { year, month, day, isLeapMonth } = lunar;
  const monthDays = getLunarMonthDays(year, month, isLeapMonth);
  if (day < 1 || day > monthDays) {
    throw new Error(
      `${year}年${isLeapMonth ? "闰" : ""}${LUNAR_MONTH_NAMES[month - 1]}只有${monthDays}天`,
    );
  }

  let offset = 0;
  for (let cursorYear = LUNAR_YEAR_MIN; cursorYear < year; cursorYear++) {
    offset += getLunarYearDays(cursorYear);
  }
  for (let cursorMonth = 1; cursorMonth < month; cursorMonth++) {
    offset += getLunarMonthDays(year, cursorMonth, false);
    if (getLunarLeapMonth(year) === cursorMonth) {
      offset += getLunarLeapDays(year);
    }
  }
  if (isLeapMonth) {
    offset += getLunarMonthDays(year, month, false);
  }
  offset += day - 1;

  return new Date(1900, 0, 31 + offset);
}

export function solarToLunar(date: Date): LunarDate {
  const offset = Math.round(
    (Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) -
      LUNAR_BASE_UTC) /
      86_400_000,
  );
  if (offset < 0) {
    throw new Error("日期早于农历支持范围");
  }

  let year = LUNAR_YEAR_MIN;
  let remaining = offset;
  while (year <= LUNAR_YEAR_MAX && remaining >= getLunarYearDays(year)) {
    remaining -= getLunarYearDays(year);
    year++;
  }
  if (year > LUNAR_YEAR_MAX) {
    throw new Error("日期晚于农历支持范围");
  }

  for (let month = 1; month <= 12; month++) {
    const monthDays = getLunarMonthDays(year, month, false);
    if (remaining < monthDays) {
      return { year, month, day: remaining + 1, isLeapMonth: false };
    }
    remaining -= monthDays;

    if (getLunarLeapMonth(year) === month) {
      const leapDays = getLunarLeapDays(year);
      if (remaining < leapDays) {
        return { year, month, day: remaining + 1, isLeapMonth: true };
      }
      remaining -= leapDays;
    }
  }

  throw new Error("农历日期换算失败");
}