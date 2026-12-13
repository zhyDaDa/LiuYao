import {
  contextRules,
  enabledRuleExplanations,
  referenceRules,
  ruleLayerGroups,
  ruleSet,
} from "./rules/index";
import type {
  LayeredRuleEvaluation,
  LayeredTrace,
  RuleContext,
  RuleEvaluation,
  RuleLayerGroup,
  RuleTrace,
} from "./rules/index";

export { contextRules, enabledRuleExplanations, referenceRules, ruleSet };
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
} from "./rules/index";

export function evaluateRules(context: RuleContext): LayeredTrace[] {
  return evaluateRulePipeline(context).traces;
}

export function evaluateRulePipeline(
  context: RuleContext,
): LayeredRuleEvaluation {
  const staged = contextRules.reduce<RuleEvaluation>(
    (current, [rule]) => {
      const result = rule(current.context);
      return {
        context: result.context,
        traces: [...current.traces, ...result.traces],
      };
    },
    {
      context: {
        ...context,
        yaos: context.yaos.map((yao) => ({ ...yao })),
      },
      traces: [],
    },
  );

  return {
    context: staged.context,
    traces: [
      ...evaluateLayerGroup(getLayerGroup("基础旺衰"), staged.context),
      ...staged.traces.map((trace) => ({
        ...trace,
        layer: "旺衰作用" as const,
      })),
      ...evaluateLayerGroup(getLayerGroup("旺衰作用"), staged.context),
      ...evaluateLayerGroup(getLayerGroup("取象参考"), staged.context),
    ],
  };
}

function getLayerGroup(layer: LayeredTrace["layer"]): RuleLayerGroup {
  const group = ruleLayerGroups.find((item) => item.layer === layer);
  if (!group) {
    throw new Error(`未配置规则层：${layer}`);
  }
  return group;
}

function evaluateLayerGroup(
  group: RuleLayerGroup,
  context: RuleContext,
): LayeredTrace[] {
  return group.rules.flatMap(([rule]) => {
    const result = rule(context);
    if (!result) return [];
    const traces = Array.isArray(result) ? result : [result];
    return traces.map((trace) => ({ ...trace, layer: group.layer }));
  });
}

export function isTraceTargetingYao(
  trace: RuleTrace,
  position: number,
): boolean {
  const targets = Array.isArray(trace.target) ? trace.target : [trace.target];
  return targets.some(
    (actor) =>
      (actor.kind === "yao" || actor.kind === "changedYao") &&
      actor.position === position,
  );
}