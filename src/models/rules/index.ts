import { foundationRuleSet } from "./foundationRules";
import {
  contextRules,
  interactionRuleSet,
  selfMovingRuleSet,
} from "./movingRules";
import { referenceRules } from "./referenceRules";
import { sanHeRuleSet } from "./sanHeRule";
import type { Rule, RuleEntry, RuleLayer } from "./types";

export { contextRules } from "./movingRules";
export { referenceRules } from "./referenceRules";
export type {
  ContextRule,
  LayeredRuleEvaluation,
  LayeredTrace,
  Rule,
  RuleActor,
  RuleActorKind,
  RuleContext,
  RuleEffect,
  RuleEntry,
  RuleEvaluation,
  RuleLayer,
  RuleResult,
  RuleTrace,
  RuleYaoContext,
} from "./types";

export const basicRuleSet: RuleEntry<Rule>[] = [
  ...foundationRuleSet,
  ...selfMovingRuleSet,
];

export const actionRuleSet: RuleEntry<Rule>[] = [
  ...interactionRuleSet,
  ...sanHeRuleSet,
];

export interface RuleLayerGroup {
  layer: RuleLayer;
  rules: RuleEntry<Rule>[];
}

/** 基础旺衰先定本爻力量；旺衰作用再依此作用于他爻；取象参考不参与旺衰判定。 */
export const ruleLayerGroups: RuleLayerGroup[] = [
  { layer: "基础旺衰", rules: basicRuleSet },
  { layer: "旺衰作用", rules: actionRuleSet },
  { layer: "取象参考", rules: referenceRules },
];

export const ruleSet: RuleEntry<Rule>[] = [...basicRuleSet, ...actionRuleSet];

export const enabledRuleExplanations = [
  ...foundationRuleSet.map(([, explanation]) => explanation),
  ...contextRules.map(([, explanation]) => explanation),
  ...selfMovingRuleSet.map(([, explanation]) => explanation),
  ...interactionRuleSet.map(([, explanation]) => explanation),
  ...sanHeRuleSet.map(([, explanation]) => explanation),
  ...referenceRules.map(([, explanation]) => explanation),
];