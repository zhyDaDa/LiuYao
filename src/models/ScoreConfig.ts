import { LIFE_STAGE_NAMES, type LifeStageName } from "../types/basicTerms";

export interface ScoreConfig {
  /** 月建/日辰：生、值、克、冲的基础分。 */
  foundationScore: number;
  /** 同支比扶、月建/日辰作合的分值。 */
  supportScore: number;
  /** 动爻作用其他爻的基础分。 */
  movingScore: number;
  /** 三合局基础分。 */
  sanHeScore: number;
  /** 日辰、月建每参与一支三合的额外加成。 */
  sanHeExternalBonus: number;
  /** 日辰长生、帝旺、墓、绝。 */
  lifeStageScores: Record<LifeStageName, number>;
  /** 旬空分值（默认负分）。 */
  voidScore: number;
  /** 冲空则实分值。 */
  voidFilledScore: number;
  /** 合处逢冲分值。 */
  harmonyClashScore: number;
  /** 旺/衰判定阈值。 */
  strengthThreshold: number;
  /** 动爻、回头作合时按作用分乘以的比例。 */
  harmonyRatio: number;
  /** 日冲旺相时按基础分乘以的比例。 */
  strongDayClashRatio: number;
  /** 动爻作用分中，基础分的折算除数。 */
  activeFoundationDivisor: number;
  /** 动爻作用分下限。 */
  activeScoreFloor: number;
  /** 日冲旺相的最低分。 */
  dayClashScoreFloor: number;
  /** 合分最低分。 */
  harmonyScoreFloor: number;
}

export const DEFAULT_SCORE_CONFIG: ScoreConfig = {
  foundationScore: 8,
  supportScore: 6,
  movingScore: 4,
  sanHeScore: 5,
  sanHeExternalBonus: 1,
  lifeStageScores: {
    长生: 3,
    帝旺: 4,
    墓: -3,
    绝: -4,
  },
  voidScore: -8,
  voidFilledScore: 8,
  harmonyClashScore: 2,
  strengthThreshold: 2,
  harmonyRatio: 0.75,
  strongDayClashRatio: 0.75,
  activeFoundationDivisor: 4,
  activeScoreFloor: 1,
  dayClashScoreFloor: 2,
  harmonyScoreFloor: 1,
};

type NumericScoreKey = Exclude<keyof ScoreConfig, "lifeStageScores">;

const NUMERIC_SCORE_KEYS = [
  "foundationScore",
  "supportScore",
  "movingScore",
  "sanHeScore",
  "sanHeExternalBonus",
  "voidScore",
  "voidFilledScore",
  "harmonyClashScore",
  "strengthThreshold",
  "harmonyRatio",
  "strongDayClashRatio",
  "activeFoundationDivisor",
  "activeScoreFloor",
  "dayClashScoreFloor",
  "harmonyScoreFloor",
] as const satisfies readonly NumericScoreKey[];

const LIFE_STAGE_KEYS = LIFE_STAGE_NAMES;

const SCORE_CONFIG_KEY = "liuyao.score-config.v1";

export function readScoreConfig(): ScoreConfig {
  try {
    const raw = localStorage.getItem(SCORE_CONFIG_KEY);
    if (!raw) return normalizeScoreConfig({});
    return normalizeScoreConfig(JSON.parse(raw));
  } catch {
    return normalizeScoreConfig({});
  }
}

export function writeScoreConfig(config: ScoreConfig): void {
  localStorage.setItem(SCORE_CONFIG_KEY, JSON.stringify(config));
}

function normalizeScoreConfig(raw: unknown): ScoreConfig {
  const value =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>)
      : {};
  const config: ScoreConfig = {
    ...DEFAULT_SCORE_CONFIG,
    lifeStageScores: { ...DEFAULT_SCORE_CONFIG.lifeStageScores },
  };

  for (const key of NUMERIC_SCORE_KEYS) {
    config[key] = readNumber(value[key], DEFAULT_SCORE_CONFIG[key]);
  }

  const rawLifeStage =
    typeof value.lifeStageScores === "object" && value.lifeStageScores !== null
      ? (value.lifeStageScores as Record<string, unknown>)
      : {};
  for (const stage of LIFE_STAGE_KEYS) {
    config.lifeStageScores[stage] = readNumber(
      rawLifeStage[stage],
      DEFAULT_SCORE_CONFIG.lifeStageScores[stage],
    );
  }

  return config;
}

function readNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}