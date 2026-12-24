import { DatePicker, Input, Picker, Selector } from "antd-mobile";
import { useEffect, useState } from "react";
import type {
  CastDraft,
  CastTimeInput,
  CastTimeMode,
  GanZhiTimeInput,
  LunarTimeInput,
} from "../types/cast";
import { CAST_TIME_MODES } from "../types/cast";
import type { BranchName, GanZhiName, StemName } from "../types/basicTerms";
import { BRANCH_NAMES, STEM_NAMES } from "../types/basicTerms";
import { MAX_QUESTION_LENGTH } from "../models/Gua";
import {
  getGanZhiVoidBranches,
  getDayBranchesForStem,
} from "../models/Calendar";
import {
  getDefaultGanZhiInput,
  getDefaultLunarInput,
  normalizeGanZhiInput,
} from "../models/CastTime";
import {
  LUNAR_DAY_NAMES,
  LUNAR_YEAR_MAX,
  LUNAR_YEAR_MIN,
  clampLunarDate,
  getLunarDayOptions,
  getLunarMonthOptions,
} from "../models/Lunar";
import { TagSelect } from "./TagSelect";
import { TapButton } from "./TapButton";
import { useAppTour } from "../tour/tourProvider";
import styles from "./CastPopup.module.css";

interface CastBasicInfoProps {
  draft: CastDraft;
  onDraftChange: (draft: CastDraft) => void;
}

const TIME_MODE_LABELS: Record<CastTimeMode, string> = {
  current: "当前时间",
  solar: "公历",
  lunar: "农历",
  ganzhi: "古书干支",
};

const TIME_MODE_OPTIONS = CAST_TIME_MODES.map((mode) => ({
  label: TIME_MODE_LABELS[mode],
  value: mode,
}));

const LUNAR_YEAR_OPTIONS = Array.from(
  { length: LUNAR_YEAR_MAX - LUNAR_YEAR_MIN + 1 },
  (_, index) => {
    const year = LUNAR_YEAR_MIN + index;
    return { label: `${year}年`, value: String(year) };
  },
);

const HOUR_BRANCH_OPTIONS = BRANCH_NAMES.map((branch) => ({
  label: `${branch}时`,
  value: branch,
}));

const MONTH_BRANCH_OPTIONS = BRANCH_NAMES.map((branch) => ({
  label: `${branch}月`,
  value: branch,
}));

const DAY_STEM_OPTIONS = STEM_NAMES.map((stem) => ({
  label: stem,
  value: stem,
}));

function encodeLunarMonth(month: number, isLeapMonth: boolean) {
  return `${month}:${isLeapMonth ? "leap" : "normal"}`;
}

function decodeLunarMonth(value: string) {
  const [monthText, kind] = value.split(":");
  return {
    month: Number(monthText),
    isLeapMonth: kind === "leap",
  };
}

export function CastBasicInfo({
  draft,
  onDraftChange,
}: CastBasicInfoProps) {
  const { registerTarget } = useAppTour();
  const [now, setNow] = useState(() => new Date());
  const { timeInput } = draft;

  useEffect(() => {
    if (timeInput.mode !== "current") return;

    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, [timeInput.mode]);

  function updateDraft(patch: Partial<CastDraft>) {
    onDraftChange({ ...draft, ...patch });
  }

  function updateTimeInput(next: CastTimeInput) {
    updateDraft({ timeInput: next });
  }

  function updateQuestion(question: string) {
    updateDraft({ question: question.slice(0, MAX_QUESTION_LENGTH) });
  }

  function changeTimeMode(mode: CastTimeMode) {
    if (mode === timeInput.mode) return;

    if (mode === "current") {
      updateTimeInput({ mode: "current" });
    } else if (mode === "solar") {
      updateTimeInput({ mode: "solar", date: new Date() });
    } else if (mode === "lunar") {
      updateTimeInput(getDefaultLunarInput());
    } else {
      updateTimeInput(getDefaultGanZhiInput());
    }
  }

  function renderCurrentTime() {
    return (
      <div className={styles.timeButton}>
        <span>当前时间</span>
        <strong>{formatCastTime(now)}</strong>
      </div>
    );
  }

  function renderSolarTime(time: Extract<CastTimeInput, { mode: "solar" }>) {
    return (
      <>
        <DatePicker
          precision="minute"
          value={time.date}
          onConfirm={(date) => updateTimeInput({ mode: "solar", date })}
        >
          {(_, actions) => (
            <button
              type="button"
              className={styles.timeButton}
              onClick={actions.open}
            >
              <span>公历时间</span>
              <strong>{formatCastTime(time.date)}</strong>
            </button>
          )}
        </DatePicker>
        <TapButton
          fill="outline"
          onTap={() => updateTimeInput({ mode: "solar", date: new Date() })}
        >
          填入当前时间
        </TapButton>
      </>
    );
  }

  function updateLunar(patch: Partial<LunarTimeInput>) {
    const next = { ...timeInput, ...patch } as LunarTimeInput;
    const clamped = clampLunarDate(
      next.year,
      next.month,
      next.day,
      next.isLeapMonth,
    );
    updateTimeInput({ ...next, ...clamped });
  }

  function renderLunarTime(time: LunarTimeInput) {
    const monthOptions = getLunarMonthOptions(time.year);
    const dayOptions = getLunarDayOptions(
      time.year,
      time.month,
      time.isLeapMonth,
    );
    const selectedMonth =
      monthOptions.find(
        (option) =>
          option.month === time.month && option.isLeapMonth === time.isLeapMonth,
      ) ?? monthOptions[0];

    return (
      <>
        <div className={styles.timeGrid}>
          <Picker
            columns={[LUNAR_YEAR_OPTIONS]}
            value={[String(time.year)]}
            onConfirm={(selected) => {
              const year = Number(selected[0]);
              if (Number.isFinite(year)) {
                updateLunar({ year });
              }
            }}
          >
            {(_, actions) => (
              <button
                type="button"
                className={styles.timeButton}
                onClick={actions.open}
              >
                <span>农历年</span>
                <strong>{time.year}年</strong>
              </button>
            )}
          </Picker>

          <Picker
            columns={[
              monthOptions.map((option) => ({
                label: option.label,
                value: encodeLunarMonth(option.month, option.isLeapMonth),
              })),
            ]}
            value={[encodeLunarMonth(time.month, time.isLeapMonth)]}
            onConfirm={(selected) => {
              const picked = selected[0];
              if (picked === null || picked === undefined) return;
              const decoded = decodeLunarMonth(String(picked));
              updateLunar(decoded);
            }}
          >
            {(_, actions) => (
              <button
                type="button"
                className={styles.timeButton}
                onClick={actions.open}
              >
                <span>农历月</span>
                <strong>{selectedMonth?.label ?? `${time.month}月`}</strong>
              </button>
            )}
          </Picker>

          <Picker
            columns={[
              dayOptions.map((option) => ({
                label: option.label,
                value: String(option.day),
              })),
            ]}
            value={[String(time.day)]}
            onConfirm={(selected) => {
              const day = Number(selected[0]);
              if (Number.isFinite(day)) {
                updateLunar({ day });
              }
            }}
          >
            {(_, actions) => (
              <button
                type="button"
                className={styles.timeButton}
                onClick={actions.open}
              >
                <span>农历日</span>
                <strong>{LUNAR_DAY_NAMES[time.day - 1]}</strong>
              </button>
            )}
          </Picker>

          <Picker
            columns={[HOUR_BRANCH_OPTIONS]}
            value={[time.hourBranch]}
            onConfirm={(selected) => {
              const branch = selected[0];
              if (branch) {
                updateLunar({ hourBranch: branch as BranchName });
              }
            }}
          >
            {(_, actions) => (
              <button
                type="button"
                className={styles.timeButton}
                onClick={actions.open}
              >
                <span>时辰</span>
                <strong>{time.hourBranch}时</strong>
              </button>
            )}
          </Picker>
        </div>
        <p className={styles.timeHint}>
          农历月名注于竖线右侧，日期使用传统中文写法；换算为公历后按现有万年历规则排盘。
        </p>
      </>
    );
  }

  function updateGanZhi(patch: Partial<GanZhiTimeInput>) {
    const next = normalizeGanZhiInput({
      ...timeInput,
      ...patch,
    } as GanZhiTimeInput);
    updateTimeInput(next);
  }

  function renderGanZhiTime(time: GanZhiTimeInput) {
    const dayGanZhi = `${time.dayStem}${time.dayBranch}` as GanZhiName;
    const voidBranches = getGanZhiVoidBranches(dayGanZhi);

    return (
      <>
        <div className={styles.timeGrid}>
          <Picker
            columns={[MONTH_BRANCH_OPTIONS]}
            value={[time.monthBranch]}
            onConfirm={(selected) => {
              const branch = selected[0];
              if (branch) {
                updateGanZhi({ monthBranch: branch as BranchName });
              }
            }}
          >
            {(_, actions) => (
              <button
                type="button"
                className={styles.timeButton}
                onClick={actions.open}
              >
                <span>月建</span>
                <strong>{time.monthBranch}月</strong>
              </button>
            )}
          </Picker>

          <Picker
            columns={[DAY_STEM_OPTIONS]}
            value={[time.dayStem]}
            onConfirm={(selected) => {
              const stem = selected[0];
              if (stem) {
                updateGanZhi({ dayStem: stem as StemName });
              }
            }}
          >
            {(_, actions) => (
              <button
                type="button"
                className={styles.timeButton}
                onClick={actions.open}
              >
                <span>日干</span>
                <strong>{time.dayStem}</strong>
              </button>
            )}
          </Picker>

          <Picker
            columns={[
              getDayBranchesForStem(time.dayStem).map((branch) => ({
                label: branch,
                value: branch,
              })),
            ]}
            value={[time.dayBranch]}
            onConfirm={(selected) => {
              const branch = selected[0];
              if (branch) {
                updateGanZhi({ dayBranch: branch as BranchName });
              }
            }}
          >
            {(_, actions) => (
              <button
                type="button"
                className={styles.timeButton}
                onClick={actions.open}
              >
                <span>日支</span>
                <strong>{time.dayBranch}</strong>
              </button>
            )}
          </Picker>
        </div>
        <div className={styles.timePreview}>
          {time.monthBranch}月 · {dayGanZhi}日 · 旬空{voidBranches.join("")}
        </div>
        <p className={styles.timeHint}>
          古书只记月建与日辰：年柱、月干与时辰无记录，排盘以月建、日辰、旬空为准。
        </p>
      </>
    );
  }

  function renderTimeInput() {
    if (timeInput.mode === "current") return renderCurrentTime();
    if (timeInput.mode === "solar") return renderSolarTime(timeInput);
    if (timeInput.mode === "lunar") return renderLunarTime(timeInput);
    return renderGanZhiTime(timeInput);
  }

  return (
    <section className={styles.section}>
      <div className={styles.sectionTitle}>基本信息</div>
      <div className={styles.fieldList}>
        <label className={styles.fieldRow} ref={registerTarget("theme")}>
          <span>占事主题(限15字)</span>
          <Input
            value={draft.question}
            placeholder="请输入本次占事主题"
            clearable
            maxLength={MAX_QUESTION_LENGTH}
            onChange={updateQuestion}
          />
        </label>

        <div className={styles.timeGroup} ref={registerTarget("time")}>
          <span className={styles.timeLabel}>起卦时间方式</span>
          <Selector
            options={TIME_MODE_OPTIONS}
            value={[timeInput.mode]}
            onChange={(values) => {
              const mode = values[0] as CastTimeMode | undefined;
              if (mode) changeTimeMode(mode);
            }}
          />
          {renderTimeInput()}
        </div>

        <div className={styles.fieldRow}>
          <span>标签</span>
          <TagSelect
            value={draft.tags}
            onChange={(tags) => updateDraft({ tags })}
          />
        </div>
      </div>
    </section>
  );
}

function formatCastTime(date: Date) {
  return date.toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}