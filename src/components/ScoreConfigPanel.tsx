import { Stepper, Toast } from "antd-mobile";
import { useEffect, useState } from "react";
import {
  DEFAULT_SCORE_CONFIG,
  type ScoreConfig,
} from "../models/ScoreConfig";
import { LIFE_STAGE_NAMES, type LifeStageName } from "../types/basicTerms";
import { TapButton } from "./TapButton";
import styles from "./ScoreConfigPanel.module.css";

type NumericScoreKey = Exclude<keyof ScoreConfig, "lifeStageScores">;

interface ScoreField {
  key: NumericScoreKey;
  label: string;
  hint: string;
  min?: number;
  max?: number;
  step?: number;
  digits?: number;
}

const SCORE_GROUPS: { title: string; fields: ScoreField[] }[] = [
  {
    title: "基础关系（月建 / 日辰）",
    fields: [
      {
        key: "foundationScore",
        label: "月建 / 日辰基础分",
        hint: "生、值、克、冲都以此为基准；克冲取其相反数。",
        min: 0,
      },
      {
        key: "supportScore",
        label: "比扶 / 月日合分",
        hint: "与月建或日辰同支、同类比扶，或作合时的分值。",
        min: 0,
      },
      {
        key: "voidScore",
        label: "旬空分",
        hint: "爻落入当前旬空时的分值，通常设为负分。",
        max: 0,
      },
      {
        key: "voidFilledScore",
        label: "冲空则实分",
        hint: "旬空之爻又被日辰冲起时的分值。",
        min: 0,
      },
      {
        key: "harmonyClashScore",
        label: "合处逢冲分",
        hint: "先被月建合住、又被日辰冲开时的分值。",
      },
    ],
  },
  {
    title: "动变",
    fields: [
      {
        key: "movingScore",
        label: "动爻作用基础分",
        hint: "明动、暗动作为作用方时的基础分，会随自身日月旺衰浮动。",
        min: 0,
      },
    ],
  },
  {
    title: "三合局",
    fields: [
      {
        key: "sanHeScore",
        label: "三合局基础分",
        hint: "成局时的基础分值。",
        min: 0,
      },
      {
        key: "sanHeExternalBonus",
        label: "日月参与加成",
        hint: "日辰或月建每有一支入局，额外增加的分值。",
        min: 0,
      },
    ],
  },
  {
    title: "判定与公式",
    fields: [
      {
        key: "strengthThreshold",
        label: "旺衰判定阈值",
        hint: "综合分达到正阈值判旺，达到负阈值判衰。",
        min: 0,
      },
      {
        key: "harmonyRatio",
        label: "动爻合分比例",
        hint: "动爻、回头作合时，作用分乘以该比例。",
        min: 0,
        max: 2,
        step: 0.05,
        digits: 2,
      },
      {
        key: "strongDayClashRatio",
        label: "日冲旺相比例",
        hint: "日辰冲旺相之爻时，基础分乘以该比例。",
        min: 0,
        max: 2,
        step: 0.05,
        digits: 2,
      },
      {
        key: "activeFoundationDivisor",
        label: "动爻基础折算除数",
        hint: "动爻作用分 = 动爻基础分 + 本爻基础分 / 该除数。",
        min: 1,
        max: 100,
      },
      {
        key: "activeScoreFloor",
        label: "动爻作用最低分",
        hint: "动爻作用分的下限。",
        min: 0,
      },
      {
        key: "dayClashScoreFloor",
        label: "日冲旺相最低分",
        hint: "日辰冲旺相之爻时的最低分。",
        min: 0,
      },
      {
        key: "harmonyScoreFloor",
        label: "合分最低分",
        hint: "动爻、回头作合时的最低分。",
        min: 0,
      },
    ],
  },
];

const LIFE_STAGE_HINTS: Record<LifeStageName, string> = {
  长生: "日辰长生或动爻化长生。",
  帝旺: "日辰帝旺或动爻化帝旺。",
  墓: "日辰入墓或动爻化墓。",
  绝: "日辰逢绝或动爻化绝。",
};

export function ScoreConfigPanel({
  config,
  onSave,
}: {
  config: ScoreConfig;
  onSave: (config: ScoreConfig) => void;
}) {
  const [draft, setDraft] = useState<ScoreConfig>(config);

  useEffect(() => {
    setDraft(config);
  }, [config]);

  function updateScore(key: NumericScoreKey, value: number) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function updateLifeStage(stage: LifeStageName, value: number) {
    setDraft((current) => ({
      ...current,
      lifeStageScores: { ...current.lifeStageScores, [stage]: value },
    }));
  }

  function restoreDefaults() {
    setDraft({
      ...DEFAULT_SCORE_CONFIG,
      lifeStageScores: { ...DEFAULT_SCORE_CONFIG.lifeStageScores },
    });
  }

  function save() {
    onSave(draft);
    Toast.show({ content: "评分设定已保存" });
  }

  return (
    <div className={`panel ${styles.form}`}>
      <h2>评分设定</h2>
      <p>默认值为当前排盘口径，修改后保存即可生效。</p>

      {SCORE_GROUPS.map((group) => (
        <div className={styles.group} key={group.title}>
          <h3 className={styles.groupTitle}>{group.title}</h3>
          {group.fields.map((field) => (
            <ScoreFieldRow
              key={field.key}
              label={field.label}
              hint={field.hint}
              value={draft[field.key]}
              min={field.min}
              max={field.max}
              step={field.step}
              digits={field.digits}
              onChange={(value) => updateScore(field.key, value)}
            />
          ))}
          {group.title === "动变" &&
            LIFE_STAGE_NAMES.map((stage) => (
              <ScoreFieldRow
                key={stage}
                label={stage}
                hint={LIFE_STAGE_HINTS[stage]}
                value={draft.lifeStageScores[stage]}
                onChange={(value) => updateLifeStage(stage, value)}
              />
            ))}
        </div>
      ))}

      <div className={styles.actions}>
        <TapButton fill="outline" onTap={restoreDefaults}>
          恢复默认
        </TapButton>
        <TapButton color="primary" onTap={save}>
          保存设定
        </TapButton>
      </div>
    </div>
  );
}

function ScoreFieldRow({
  label,
  hint,
  value,
  min = -100,
  max = 100,
  step = 1,
  digits = 0,
  onChange,
}: {
  label: string;
  hint: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  digits?: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className={styles.field}>
      <div className={styles.fieldHead}>
        <span className={styles.label}>{label}</span>
        <Stepper
          value={value}
          min={min}
          max={max}
          step={step}
          digits={digits}
          onChange={onChange}
        />
      </div>
      <span className={styles.hint}>{hint}</span>
    </div>
  );
}