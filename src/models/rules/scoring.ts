import type {
  BranchName,
  ElementName,
  LifeStageName,
  StemName,
} from "../../types/basicTerms";
import {
  FIVE_ELEMENT_CONTROLS,
  FIVE_ELEMENT_GENERATES,
  LIFE_STAGE_BRANCHES,
} from "../../types/basicTerms";
import type { ScoreConfig } from "../ScoreConfig";
import { compareYaoForSKCH } from "../../utils/SKCH";
import {
  HORSE_BRANCH_GROUPS,
  PROGRESSIVE_BRANCH_PAIRS,
  TIAN_XI_BY_SEASON,
} from "./constants";
import type { RuleContext, RuleYaoContext, SKCHSource } from "./types";

export function getDefaultSourceScore(
  source: SKCHSource,
  config: ScoreConfig,
): number {
  if (source === "月建" || source === "日辰") return config.foundationScore;
  return config.movingScore;
}

export function isYaoStrongForDayClash(
  yao: Pick<RuleYaoContext, "branch" | "element" | "isMoving" | "isDarkMoving">,
  context?: RuleContext,
): boolean {
  if (!context) return false;
  if (context.voidBranches.includes(yao.branch)) return true;
  if (yao.isMoving || yao.isDarkMoving) return true;
  return getYaoFoundationScore(yao, context) > 0;
}

export function getActiveYaoScore(
  yao: Pick<RuleYaoContext, "branch" | "element" | "isMoving" | "isDarkMoving">,
  context: RuleContext,
): number {
  const config = context.scoreConfig;
  const foundation = getYaoFoundationScore(yao, context);
  const adjusted =
    config.movingScore +
    Math.round(foundation / config.activeFoundationDivisor);
  return Math.max(
    config.activeScoreFloor,
    Math.min(config.foundationScore, adjusted),
  );
}

export function getChangedYaoScore(
  yao: RuleYaoContext,
  context: RuleContext,
): number {
  return getActiveYaoScore(
    {
      branch: yao.changedBranch,
      element: yao.changedElement,
      isMoving: true,
      isDarkMoving: false,
    },
    context,
  );
}

export function getYaoFoundationScore(
  yao: Pick<RuleYaoContext, "branch" | "element">,
  context: RuleContext,
): number {
  const config = context.scoreConfig;
  let score = 0;

  score += getBranchFoundationScore(
    context.month.branch,
    context.month.element,
    yao,
    config,
  );
  score += getBranchFoundationScore(
    context.day.branch,
    context.day.element,
    yao,
    config,
  );

  const dayStage = getLifeStage(yao.element, context.day.branch);
  if (dayStage) score += config.lifeStageScores[dayStage];

  if (context.voidBranches.includes(yao.branch)) {
    score += config.voidScore;
  }

  return score;
}

export function getBranchFoundationScore(
  sourceBranch: BranchName,
  sourceElement: ElementName,
  yao: Pick<RuleYaoContext, "branch" | "element">,
  config: ScoreConfig,
): number {
  const skch = compareYaoForSKCH(sourceBranch, yao.branch);

  if (sourceBranch === yao.branch) return config.foundationScore;
  if (sourceElement === yao.element) return config.supportScore;
  if (skch === "生") return config.foundationScore;
  if (skch === "合") return config.supportScore;
  if (skch === "克" || skch === "冲") return -config.foundationScore;

  return 0;
}

export function getLifeStage(
  element: ElementName,
  branch: BranchName,
): LifeStageName | null {
  const stage = (
    Object.keys(LIFE_STAGE_BRANCHES[element]) as LifeStageName[]
  ).find((stageName) => LIFE_STAGE_BRANCHES[element][stageName] === branch);

  return stage ?? null;
}

export function getLifeStageReason(stage: LifeStageName): string {
  if (stage === "长生") return "长生主有根、有来源，能渐起";
  if (stage === "帝旺") return "帝旺主势足、有力，生克作用更明显";
  if (stage === "墓") return "墓主收藏、困滞，旺者为库，衰者为困";
  return "绝主气断、无根，若无日月动爻生扶则力弱";
}

export function getProgressionDirection(
  branch: BranchName,
  changedBranch: BranchName,
): "进神" | "退神" | null {
  if (
    PROGRESSIVE_BRANCH_PAIRS.some(
      ([from, to]) => from === branch && to === changedBranch,
    )
  ) {
    return "进神";
  }

  if (
    PROGRESSIVE_BRANCH_PAIRS.some(
      ([from, to]) => from === changedBranch && to === branch,
    )
  ) {
    return "退神";
  }

  return null;
}

export function getGanZhiStem(ganZhi: string): StemName {
  return ganZhi[0] as StemName;
}

export function getHorseBranch(dayBranch: BranchName): BranchName {
  return (
    HORSE_BRANCH_GROUPS.find((group) => group.branches.includes(dayBranch))
      ?.horse ?? "寅"
  );
}

export function getTianXiBranch(monthBranch: BranchName): BranchName {
  return (
    TIAN_XI_BY_SEASON.find((season) => season.months.includes(monthBranch))
      ?.branch ?? "戌"
  );
}

export function isElementProsperousByMonth(
  element: ElementName,
  monthElement: ElementName,
): boolean {
  return (
    element === monthElement || FIVE_ELEMENT_GENERATES[monthElement] === element
  );
}

export function isElementControlling(
  sourceElement: ElementName,
  targetElement: ElementName,
): boolean {
  return FIVE_ELEMENT_CONTROLS[sourceElement] === targetElement;
}
