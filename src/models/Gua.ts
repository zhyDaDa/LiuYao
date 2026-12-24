import type { CalendarInfo, TimeSource } from "./Calendar";
import { createDateTimeSource, getCalendarInfo } from "./Calendar";
import type { RuleActor, LayeredTrace, RuleTrace, RuleYaoContext } from "./Rules";
import { evaluateRulePipeline, isTraceTargetingYao } from "./Rules";
import type { ScoreConfig } from "./ScoreConfig";
import { DEFAULT_SCORE_CONFIG } from "./ScoreConfig";
import type { YaoPositionCategory } from "./YaoPositionImages";
import type {
  BranchName,
  ElementName,
  GuaSpecialType,
  RelativeName,
  SixSpiritName,
  SKCHEffect,
  StrengthLabel,
  TrigramName,
  UseSpiritRole,
  YaoRole,
} from "../types/basicTerms";
import {
  ELEMENT_NAMES,
  FIVE_ELEMENT_CONTROLS,
  FIVE_ELEMENT_GENERATES,
  GUI_HUN_GUA_NAMES,
  LIU_CHONG_GUA_NAMES,
  LIU_HE_GUA_NAMES,
  SIX_SPIRIT_NAMES,
  YAO_NAMES,
  YOU_HUN_GUA_NAMES,
} from "../types/basicTerms";
import { branch2Element } from "../utils/branch2Element";
import { compareYaoForSKCH } from "../utils/SKCH";
import { createId } from "../utils/createId";
import { normalizeTags } from "../utils/tags";

const CODE_KEY = "liuyao@zhyDaDa";

interface LiuYaoChartCode {
  question: string;
  remark: string;
  createdAt: number;
  yaos: Array<{
    isYang: boolean;
    isMoving: boolean;
  }>;
}

function encode(data: LiuYaoChartCode): string {
  if (data.yaos.length !== 6) {
    throw new Error("必须包含六个爻");
  }

  const encoder = new TextEncoder();
  const questionBytes = encoder.encode(data.question);
  const remarkBytes = encoder.encode(data.remark);

  if (questionBytes.length > 0xffff) {
    throw new Error("占事内容过长");
  }

  /*
   * 数据布局：
   *
   * 0~3：时间，精确到分钟
   * 4~5：六爻状态，12 bit
   * 6~7：question 的 UTF-8 字节长度
   * 8~ ：question 和 remark 的 UTF-8 数据
   */
  const bytes = new Uint8Array(8 + questionBytes.length + remarkBytes.length);

  const view = new DataView(bytes.buffer);

  const minutes = Math.floor(data.createdAt / 60_000);

  if (minutes < 0 || minutes > 0xffffffff) {
    throw new Error("排盘时间超出编码范围");
  }

  let yaoBits = 0;

  data.yaos.forEach((yao, position) => {
    if (yao.isYang) {
      yaoBits |= 1 << (position * 2);
    }

    if (yao.isMoving) {
      yaoBits |= 1 << (position * 2 + 1);
    }
  });

  view.setUint32(0, minutes);
  view.setUint16(4, yaoBits);
  view.setUint16(6, questionBytes.length);

  bytes.set(questionBytes, 8);
  bytes.set(remarkBytes, 8 + questionBytes.length);

  /*
   * 简单异或混淆。
   *
   * 除了固定密钥，还混入字节位置，
   * 避免相同字符总是产生完全相同的字节。
   */
  const keyBytes = encoder.encode(CODE_KEY);

  for (let index = 0; index < bytes.length; index++) {
    bytes[index] ^=
      keyBytes[index % keyBytes.length] ^ ((index * 31 + 17) & 0xff);
  }

  if (bytes.length > 0x7fff) {
    throw new Error("存档内容过长");
  }

  /*
   * 每个字符保存 15 bit。
   *
   * 使用 U+3400 ~ U+B3FF，避开 UTF-16 代理区，
   * 每个编码字符的 string.length 都是 1。
   *
   * 第一个字符保存原始字节数量。
   */
  let result = String.fromCharCode(0x3400 + bytes.length);
  let buffer = 0;
  let bitCount = 0;

  for (const byte of bytes) {
    buffer = (buffer << 8) | byte;
    bitCount += 8;

    while (bitCount >= 15) {
      bitCount -= 15;

      result += String.fromCharCode(0x3400 + ((buffer >> bitCount) & 0x7fff));

      buffer &= (1 << bitCount) - 1;
    }
  }

  if (bitCount > 0) {
    result += String.fromCharCode(
      0x3400 + ((buffer << (15 - bitCount)) & 0x7fff),
    );
  }

  return result;
}

function decode(code: string): LiuYaoChartCode {
  const text = code.trim();

  if (!text) {
    throw new Error("存档代码不能为空");
  }

  const byteLength = text.charCodeAt(0) - 0x3400;

  if (byteLength < 0 || byteLength > 0x7fff) {
    throw new Error("存档代码格式错误");
  }

  const bytes = new Uint8Array(byteLength);

  let byteIndex = 0;
  let buffer = 0;
  let bitCount = 0;

  for (let index = 1; index < text.length && byteIndex < byteLength; index++) {
    const value = text.charCodeAt(index) - 0x3400;

    if (value < 0 || value > 0x7fff) {
      throw new Error("存档代码包含非法字符");
    }

    buffer = (buffer << 15) | value;
    bitCount += 15;

    while (bitCount >= 8 && byteIndex < byteLength) {
      bitCount -= 8;

      bytes[byteIndex++] = (buffer >> bitCount) & 0xff;

      buffer &= (1 << bitCount) - 1;
    }
  }

  if (byteIndex !== byteLength) {
    throw new Error("存档代码不完整");
  }

  // 异或操作执行两次即可恢复原始数据。
  const encoder = new TextEncoder();
  const keyBytes = encoder.encode(CODE_KEY);

  for (let index = 0; index < bytes.length; index++) {
    bytes[index] ^=
      keyBytes[index % keyBytes.length] ^ ((index * 31 + 17) & 0xff);
  }

  if (bytes.length < 8) {
    throw new Error("存档数据不完整");
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  const minutes = view.getUint32(0);
  const yaoBits = view.getUint16(4);
  const questionLength = view.getUint16(6);

  if (8 + questionLength > bytes.length) {
    throw new Error("存档内容长度错误");
  }

  const decoder = new TextDecoder("utf-8", {
    fatal: true,
  });

  let question: string;
  let remark: string;

  try {
    question = decoder.decode(bytes.slice(8, 8 + questionLength));

    remark = decoder.decode(bytes.slice(8 + questionLength));
  } catch {
    throw new Error("存档文本解析失败");
  }

  return {
    question,
    remark,
    createdAt: minutes * 60_000,

    yaos: Array.from({ length: 6 }, (_, position) => ({
      isYang: (yaoBits & (1 << (position * 2))) !== 0,

      isMoving: (yaoBits & (1 << (position * 2 + 1))) !== 0,
    })),
  };
}

export interface HiddenSpirit {
  branch: BranchName;
  element: ElementName;
  relative: RelativeName;
}

export interface YaoSnapshot {
  position: number;
  name: string;
  isYang: boolean;
  isMoving: boolean;
  isDarkMoving: boolean;
  branch: BranchName;
  element: ElementName;
  relative: RelativeName;
  spirit: SixSpiritName;
  role: YaoRole;
  changedBranch: BranchName;
  changedElement: ElementName;
  changedRelative: RelativeName;
  changedIsYang: boolean;
  changedRole: YaoRole;
  changedMonthEffect: SKCHEffect;
  changedDayEffect: SKCHEffect;
  changedIsVoid: boolean;
  strength: number;
  strengthLabel: StrengthLabel;
  useSpiritRole: UseSpiritRole;
  traces: LayeredTrace[];
  /**
   * 伏神：本卦与变爻（以本宫论六亲）皆缺失某六亲时，
   * 从本宫首卦（八纯卦）同爻位取出的潜伏六亲。无则为 null。
   */
  hiddenSpirit: HiddenSpirit | null;
  /**
   * 月支对本爻的作用：生、克、冲、合、无。
   */
  monthEffect: SKCHEffect;
  /**
   * 日支对本爻的作用：生、克、冲、合、无。
   */
  dayEffect: SKCHEffect;
  /**
   * 该爻是否落在日旬空内。
   */
  isVoid: boolean;
}

export interface ChartSnapshot {
  id: string;
  title: string;
  question: string;
  remark?: string;
  tags: string[];
  timeSource: TimeSource;
  useYaoPosition?: number | null;
  yaoPositionCategory?: YaoPositionCategory;
  calendar: CalendarInfo;
  originalName: string;
  changedName: string;
  originalType: GuaSpecialType;
  changedType: GuaSpecialType;
  palace: TrigramName;
  changedPalace: TrigramName;
  palaceElement: ElementName;
  changedPalaceElement: ElementName;
  yaos: YaoSnapshot[];
}

interface TrigramInfo {
  readonly name: TrigramName;
  readonly bits: string;
  readonly element: ElementName;
}

interface TrigramPair {
  lower: TrigramInfo;
  upper: TrigramInfo;
}

const TRIGRAMS: readonly TrigramInfo[] = [
  { name: "乾", bits: "111", element: "金" },
  { name: "兑", bits: "110", element: "金" },
  { name: "离", bits: "101", element: "火" },
  { name: "震", bits: "100", element: "木" },
  { name: "巽", bits: "011", element: "木" },
  { name: "坎", bits: "010", element: "水" },
  { name: "艮", bits: "001", element: "土" },
  { name: "坤", bits: "000", element: "土" },
] as const;
const NA_JIA: Record<TrigramName, BranchName[]> = {
  乾: ["子", "寅", "辰", "午", "申", "戌"],
  震: ["子", "寅", "辰", "午", "申", "戌"],
  坎: ["寅", "辰", "午", "申", "戌", "子"],
  艮: ["辰", "午", "申", "戌", "子", "寅"],
  坤: ["未", "巳", "卯", "丑", "亥", "酉"],
  巽: ["丑", "亥", "酉", "未", "巳", "卯"],
  离: ["卯", "丑", "亥", "酉", "未", "巳"],
  兑: ["巳", "卯", "丑", "亥", "酉", "未"],
};
export const GUA_NAMES: Record<string, string> = {
  乾乾: "乾为天",
  坤坤: "坤为地",
  坎震: "水雷屯",
  艮坎: "山水蒙",
  坎乾: "水天需",
  乾坎: "天水讼",
  坤坎: "地水师",
  坎坤: "水地比",
  巽乾: "风天小畜",
  乾兑: "天泽履",
  坤乾: "地天泰",
  乾坤: "天地否",
  乾离: "天火同人",
  离乾: "火天大有",
  坤艮: "地山谦",
  震坤: "雷地豫",
  兑震: "泽雷随",
  艮巽: "山风蛊",
  坤兑: "地泽临",
  巽坤: "风地观",
  离震: "火雷噬嗑",
  艮离: "山火贲",
  艮坤: "山地剥",
  坤震: "地雷复",
  乾震: "天雷无妄",
  艮乾: "山天大畜",
  艮震: "山雷颐",
  兑巽: "泽风大过",
  坎坎: "坎为水",
  离离: "离为火",
  兑艮: "泽山咸",
  震巽: "雷风恒",
  乾艮: "天山遁",
  震乾: "雷天大壮",
  离坤: "火地晋",
  坤离: "地火明夷",
  巽离: "风火家人",
  离兑: "火泽睽",
  坎艮: "水山蹇",
  震坎: "雷水解",
  艮兑: "山泽损",
  巽震: "风雷益",
  兑乾: "泽天夬",
  乾巽: "天风姤",
  兑坤: "泽地萃",
  坤巽: "地风升",
  兑坎: "泽水困",
  坎巽: "水风井",
  兑离: "泽火革",
  离巽: "火风鼎",
  震震: "震为雷",
  艮艮: "艮为山",
  巽艮: "风山渐",
  震兑: "雷泽归妹",
  震离: "雷火丰",
  离艮: "火山旅",
  巽巽: "巽为风",
  兑兑: "兑为泽",
  巽坎: "风水涣",
  坎兑: "水泽节",
  巽兑: "风泽中孚",
  震艮: "雷山小过",
  坎离: "水火既济",
  离坎: "火水未济",
} as const;
export type GuaName = (typeof GUA_NAMES)[keyof typeof GUA_NAMES];

export class Yao {
  public readonly position: number;
  public readonly isYang: boolean;
  public readonly isMoving: boolean;

  constructor(position: number, isYang: boolean, isMoving = false) {
    this.position = position;
    this.isYang = isYang;
    this.isMoving = isMoving;
  }

  changed(): Yao {
    return new Yao(
      this.position,
      this.isMoving ? !this.isYang : this.isYang,
      false,
    );
  }
}

export const MAX_QUESTION_LENGTH = 15;

export function clampQuestionLength(question: string): string {
  return question.slice(0, MAX_QUESTION_LENGTH);
}

export function buildChartTitle(
  question: string,
  timeSource: TimeSource,
): string {
  const timeLabel =
    timeSource.mode === "date"
      ? new Date(timeSource.date).toLocaleDateString("zh-CN")
      : `${timeSource.monthBranch}月${timeSource.dayStem}${timeSource.dayBranch}日`;
  return `${question} · ${timeLabel}`;
}

export class LiuYaoChart {
  public readonly id: string;
  public readonly title: string;
  public readonly question: string;
  public readonly remark: string;
  public readonly tags: string[];
  public readonly createdAt: Date;
  public readonly timeSource: TimeSource;
  public readonly yaos: Yao[];

  constructor(
    yaos: Yao[],
    question = "未命名占事",
    timeSource: TimeSource = createDateTimeSource(),
    id: string = createId("chart"),
    remark = "",
    tags: string[] = [],
  ) {
    this.yaos = yaos;
    this.question = clampQuestionLength(question.trim());
    this.remark = remark;
    this.tags = normalizeTags(tags);
    this.timeSource = timeSource;
    this.createdAt =
      timeSource.mode === "date" ? new Date(timeSource.date) : new Date();
    this.id = id;
    this.title = buildChartTitle(this.question, timeSource);
  }

  static random(
    question = "随机起卦",
    timeSource: TimeSource = createDateTimeSource(),
    tags: string[] = [],
  ): LiuYaoChart {
    const yaos = Array.from({ length: 6 }, (_, position) => {
      const coinTotal = 6 + Math.floor(Math.random() * 4);
      return new Yao(
        position,
        coinTotal % 2 === 1,
        coinTotal === 6 || coinTotal === 9,
      );
    });
    return new LiuYaoChart(yaos, question, timeSource, undefined, "", tags);
  }

  static sample(): LiuYaoChart {
    return new LiuYaoChart(
      [
        new Yao(0, true, false),
        new Yao(1, false, true),
        new Yao(2, false, false),
        new Yao(3, false, false),
        new Yao(4, true, false),
        new Yao(5, false, true),
      ],
      "示例排盘",
    );
  }

  static fromSnapshot(snapshot: ChartSnapshot): LiuYaoChart {
    return new LiuYaoChart(
      snapshot.yaos.map(
        (yao) => new Yao(yao.position, yao.isYang, yao.isMoving),
      ),
      snapshot.question,
      snapshot.timeSource,
      snapshot.id,
      snapshot.remark ?? "",
      snapshot.tags,
    );
  }

  updateMeta(patch: {
    question?: string;
    remark?: string;
    tags?: string[];
  }): LiuYaoChart {
    return new LiuYaoChart(
      this.yaos,
      patch.question ?? this.question,
      this.timeSource,
      this.id,
      patch.remark ?? this.remark,
      patch.tags ?? this.tags,
    );
  }

  toSnapshot(
    useYaoPosition: number | null = null,
    yaoPositionCategory?: YaoPositionCategory,
    scoreConfig: ScoreConfig = DEFAULT_SCORE_CONFIG,
  ): ChartSnapshot {
    const originalTrigrams = this.getTrigrams(this.yaos);
    const changedYaos = this.yaos.map((yao) => yao.changed());

    const originalName = getGuaName(originalTrigrams);
    const changedName = getGuaName(this.getTrigrams(changedYaos));

    const changedTrigrams = this.getTrigrams(changedYaos);
    const world = this.getWorldAndPalace(this.yaos);
    const changedWorld = this.getWorldAndPalace(changedYaos);
    const branches = this.getBranches(originalTrigrams);
    const changedBranches = this.getBranches(changedTrigrams);
    const hiddenSpirits = getHiddenSpirits(
      world.palace,
      world.palaceElement,
      this.yaos,
      branches,
      changedBranches,
    );
    const calendar = this.getCalendar();
    const spirits = this.getSixSpirits(calendar.day[0]);
    const monthBranch = calendar.monthBranch;
    const dayBranch = calendar.dayBranch;
    const ruleYaos: RuleYaoContext[] = this.yaos.map((yao) => {
      const branch = branches[yao.position];
      const changedBranch = changedBranches[yao.position];
      const element = branch2Element(branch);
      const changedElement = branch2Element(changedBranch);
      return {
        position: yao.position,
        spirit: spirits[yao.position],
        branch,
        element,
        relative: getRelative(world.palaceElement, element),
        changedBranch,
        changedElement,
        changedRelative: getRelative(
          changedWorld.palaceElement,
          changedElement,
        ),
        isMoving: yao.isMoving,
        isDarkMoving: false,
      };
    });
    const ruleEvaluation = evaluateRulePipeline({
      calendar,
      scoreConfig,
      palace: world.palace,
      palaceElement: world.palaceElement,
      changedPalace: changedWorld.palace,
      changedPalaceElement: changedWorld.palaceElement,
      yaos: ruleYaos,
      month: {
        branch: monthBranch,
        element: branch2Element(monthBranch),
      },
      day: {
        branch: dayBranch,
        element: branch2Element(dayBranch),
      },
      voidBranches: calendar.voidBranches,
      yaoPositionCategory,
    });
    const ruleTraces = ruleEvaluation.traces;
    const evaluatedRuleYaos = ruleEvaluation.context.yaos;

    const yaos: YaoSnapshot[] = this.yaos.map((yao) => {
      const ruleYao = evaluatedRuleYaos[yao.position];
      const branch = branches[yao.position];
      const changedBranch = changedBranches[yao.position];
      const element = branch2Element(branch);
      const changedElement = branch2Element(changedBranch);
      const relative = getRelative(world.palaceElement, element);
      const traces = ruleTraces.filter((trace) =>
        isTraceTargetingYao(trace, yao.position),
      );
      const strength = traces
        .filter((trace) => trace.layer !== "取象参考")
        .reduce((sum, trace) => sum + trace.score, 0);

      return {
        position: yao.position,
        name: YAO_NAMES[yao.position],
        isYang: yao.isYang,
        isMoving: yao.isMoving,
        isDarkMoving: ruleYao?.isDarkMoving ?? false,
        branch,
        element,
        relative,
        spirit: spirits[yao.position],
        role:
          world.worldIndex === yao.position
            ? "世"
            : world.respondIndex === yao.position
              ? "应"
              : "",
        changedBranch,
        changedElement,
        changedRelative: getRelative(
          changedWorld.palaceElement,
          changedElement,
        ),
        changedIsYang: changedYaos[yao.position].isYang,
        changedRole:
          changedWorld.worldIndex === yao.position
            ? "世"
            : changedWorld.respondIndex === yao.position
              ? "应"
              : "",
        changedMonthEffect: compareYaoForSKCH(monthBranch, changedBranch),
        changedDayEffect: compareYaoForSKCH(dayBranch, changedBranch),
        changedIsVoid: calendar.voidBranches.includes(changedBranch),
        strength,
        strengthLabel:
          strength >= scoreConfig.strengthThreshold
            ? "旺"
            : strength <= -scoreConfig.strengthThreshold
              ? "衰"
              : "平",
        useSpiritRole: "",
        traces,
        hiddenSpirit: hiddenSpirits.get(yao.position) ?? null,
        monthEffect: compareYaoForSKCH(monthBranch, branch),
        dayEffect: compareYaoForSKCH(dayBranch, branch),
        isVoid: calendar.voidBranches.includes(branch),
      };
    });
    const useYao = yaos.find((yao) => yao.position === useYaoPosition);
    const yaosWithUseSpirit = useYao
      ? yaos.map((yao) => ({
          ...yao,
          useSpiritRole: getUseSpiritRole(yao, useYao),
        }))
      : yaos;

    return {
      id: this.id,
      title: this.title,
      question: this.question,
      remark: this.remark,
      tags: [...this.tags],
      timeSource: this.timeSource,
      useYaoPosition,
      yaoPositionCategory,
      calendar,
      originalName,
      changedName,
      originalType: getGuaSpecialType(originalName),
      changedType: getGuaSpecialType(changedName),
      palace: world.palace,
      changedPalace: changedWorld.palace,
      palaceElement: trigramElement(world.palace),
      changedPalaceElement: trigramElement(changedWorld.palace),
      yaos: yaosWithUseSpirit,
    };
  }

  private getCalendar(): CalendarInfo {
    return getCalendarInfo(this.timeSource, this.createdAt);
  }

  private getTrigrams(yaos: Yao[]): TrigramPair {
    return {
      lower: trigramByBits(yaos.slice(0, 3).map(toBit).join("")),
      upper: trigramByBits(yaos.slice(3, 6).map(toBit).join("")),
    };
  }

  private getBranches(trigrams: TrigramPair): BranchName[] {
    return [
      ...NA_JIA[trigrams.lower.name].slice(0, 3),
      ...NA_JIA[trigrams.upper.name].slice(3, 6),
    ];
  }

  private getWorldAndPalace(yaos: Yao[]) {
    const trigrams = this.getTrigrams(yaos);
    const heaven = yaos[5].isYang === yaos[2].isYang ? 0 : 1;
    const earth = yaos[3].isYang === yaos[0].isYang ? 0 : 1;
    const human = yaos[4].isYang === yaos[1].isYang ? 0 : 1;
    const key = `${heaven},${earth},${human}`;
    const worldMap: Record<string, number> = {
      "0,0,0": 5,
      "0,1,0": 0,
      "0,1,1": 1,
      "1,1,1": 2,
      "1,0,1": 3,
      "1,0,0": 4,
      "1,1,0": 3,
      "0,0,1": 2,
    };
    const worldIndex = worldMap[key];
    const palace =
      key === "0,0,1"
        ? trigrams.lower.name
        : worldIndex === 3 || worldIndex === 4
          ? trigramByBits(
              yaos
                .slice(0, 3)
                .map((yao) => (yao.isYang ? "0" : "1"))
                .join(""),
            ).name
          : trigrams.upper.name;

    return {
      palace,
      palaceElement: trigramElement(palace),
      worldIndex,
      respondIndex: (worldIndex + 3) % 6,
    };
  }

  private getSixSpirits(dayStem: string): SixSpiritName[] {
    const startMap: Record<string, number> = {
      甲: 0,
      乙: 0,
      丙: 1,
      丁: 1,
      戊: 2,
      己: 3,
      庚: 4,
      辛: 4,
      壬: 5,
      癸: 5,
    };
    const start = startMap[dayStem] ?? 0;
    return Array.from(
      { length: 6 },
      (_, index) => SIX_SPIRIT_NAMES[(start + index) % SIX_SPIRIT_NAMES.length],
    );
  }

  exportToCode(): string {
    if (this.timeSource.mode !== "date") {
      throw new Error("古书干支排盘暂不支持导出存档代码");
    }
    return encode({
      question: this.question,
      remark: this.remark,
      createdAt: this.createdAt.getTime(),
      yaos: this.yaos.map((yao) => ({
        isYang: yao.isYang,
        isMoving: yao.isMoving,
      })),
    });
  }

  static importFromCode(code: string): LiuYaoChart {
    const data = decode(code);

    return new LiuYaoChart(
      data.yaos.map(
        (yao, position) => new Yao(position, yao.isYang, yao.isMoving),
      ),
      data.question,
      createDateTimeSource(new Date(data.createdAt)),
      createId("chart"),
      data.remark,
    );
  }

  static importFromText(text: string): LiuYaoChart {
    throw new Error(`TODO: 此功能尚待开发 ///-_-💧, 你的输入是:${text}`);
  }

  }

function formatCalendarPillars(calendar: CalendarInfo): string {
  if (calendar.year && calendar.month && calendar.hour) {
    return `${calendar.year}年${calendar.month}月${calendar.day}日${calendar.hour}时`;
  }
  return `${calendar.monthBranch}月${calendar.day}日（古书记录，未记年柱与时辰）`;
}

export function getPromptContext(snapshot: ChartSnapshot): string {
    const worldYao = snapshot.yaos.find((yao) => yao.role === "世");
    const respondYao = snapshot.yaos.find((yao) => yao.role === "应");

    const originalTypeText = snapshot.originalType
      ? `，${snapshot.originalType}`
      : "";
    const changedTypeText = snapshot.changedType
      ? `，${snapshot.changedType}`
      : "";

    const headerParts: string[] = [
      `占事：${snapshot.question}`,
      `占时：${formatCalendarPillars(snapshot.calendar)}`,
      `日旬空：${snapshot.calendar.voidBranches.join("、")}`,
      `本卦${snapshot.originalName}（${snapshot.palace}宫${snapshot.palaceElement}${originalTypeText}）`,
    ];

    if (worldYao) {
      headerParts.push(`${worldYao.name}持世`);
    }
    if (respondYao) {
      headerParts.push(`${respondYao.name}为应`);
    }

    headerParts.push(
      `变卦${snapshot.changedName}（${snapshot.changedPalace}宫${snapshot.changedPalaceElement}${changedTypeText}）`,
    );

    const yaoDescriptions = snapshot.yaos.map((yao) =>
      formatYaoForPrompt(yao, snapshot.calendar.dayLifeStages[yao.element]),
    );

    const hiddenSpirits = snapshot.yaos
      .filter((yao) => yao.hiddenSpirit)
      .map(
        (yao) =>
          `${yao.name}下伏${yao.hiddenSpirit!.relative}${yao.hiddenSpirit!.branch}${yao.hiddenSpirit!.element}`,
      );

    const contextParts: string[] = [...headerParts, yaoDescriptions.join("；")];

    if (hiddenSpirits.length > 0) {
      contextParts.push(`伏神：${hiddenSpirits.join("，")}`);
    }

    const worldRelationText = formatWorldYaoRelations(snapshot);
    if (worldRelationText) {
      contextParts.push(worldRelationText);
    }

    const sanHeText = formatSanHeRelations(snapshot);
    if (sanHeText) {
      contextParts.push(sanHeText);
    }

    return (
      contextParts.join("。") +
      "\n\n请严格按以下要求输出：" +
      "1. 不要使用任何 Markdown 格式（不要有 #、*、-、列表、代码块、表格等）；" +
      "2. 只输出两段文本：第一段说明你的推断过程，第二段给出断语；" +
      "3. 不要输出任何与推断无关的内容，不要解释性废话、不要建议、不要参考性描述、不要对占事类别作假设、不要免责声明；" +
      "4. 基于上述排盘事实进行推理，逻辑链必须清晰、每一步都给出明确依据。"
    );
}

function getRelative(
  palaceElement: ElementName,
  yaoElement: ElementName,
): RelativeName {
  if (palaceElement === yaoElement) return "兄弟";
  if (FIVE_ELEMENT_GENERATES[yaoElement] === palaceElement) return "父母";
  if (FIVE_ELEMENT_GENERATES[palaceElement] === yaoElement) return "子孙";
  if (FIVE_ELEMENT_CONTROLS[yaoElement] === palaceElement) return "官鬼";
  return "妻财";
}

/**
 * 寻伏神：当某六亲在本卦六爻、以及动爻所化的变爻中（皆以本宫论六亲）
 * 都不出现时，到本宫首卦（八纯卦）中按爻位取出该六亲作为伏神，
 * 伏于本卦同爻位之下。返回「爻位 → 伏神」映射。
 *
 * 依《增删卜易》引《黄金策》「飞爻变爻，俱无用神者，始寻伏神」，
 * 故本卦或变爻已现的六亲不再补伏神。
 */
function getHiddenSpirits(
  palace: TrigramName,
  palaceElement: ElementName,
  yaos: Yao[],
  branches: BranchName[],
  changedBranches: BranchName[],
): Map<number, HiddenSpirit> {
  // 统计本卦六爻 + 动爻所化变爻已经出现的六亲（皆以本宫为「我」）
  const present = new Set<RelativeName>();
  yaos.forEach((yao) => {
    present.add(
      getRelative(palaceElement, branch2Element(branches[yao.position])),
    );
    if (yao.isMoving) {
      present.add(
        getRelative(
          palaceElement,
          branch2Element(changedBranches[yao.position]),
        ),
      );
    }
  });

  // 本宫首卦（八纯卦）：上下卦皆为本宫，按纳甲取六爻地支
  const pureBranches = [
    ...NA_JIA[palace].slice(0, 3),
    ...NA_JIA[palace].slice(3, 6),
  ];

  const hidden = new Map<number, HiddenSpirit>();
  pureBranches.forEach((branch, position) => {
    const element = branch2Element(branch);
    const relative = getRelative(palaceElement, element);
    if (!present.has(relative)) {
      hidden.set(position, { branch, element, relative });
    }
  });
  return hidden;
}

function getUseSpiritRole(
  yao: YaoSnapshot,
  useYao: YaoSnapshot,
): UseSpiritRole {
  if (yao.position === useYao.position) return "用";
  if (FIVE_ELEMENT_GENERATES[yao.element] === useYao.element) return "元";
  if (FIVE_ELEMENT_CONTROLS[yao.element] === useYao.element) return "忌";

  const jiElement = getElementControlling(useYao.element);
  if (FIVE_ELEMENT_GENERATES[yao.element] === jiElement) return "仇";

  return "";
}

function getElementControlling(element: ElementName): ElementName {
  const controller = ELEMENT_NAMES.find(
    (item) => FIVE_ELEMENT_CONTROLS[item] === element,
  );
  if (!controller) {
    throw new Error(`未知五行克制关系：${element}`);
  }
  return controller;
}

function trigramByBits(bits: string): TrigramInfo {
  const trigram = TRIGRAMS.find((item) => item.bits === bits);
  if (!trigram) {
    throw new Error(`未知三爻组合：${bits}`);
  }
  return trigram;
}

function trigramElement(name: TrigramName): ElementName {
  const trigram = TRIGRAMS.find((item) => item.name === name);
  if (!trigram) {
    throw new Error(`未知八卦：${name}`);
  }
  return trigram.element;
}

function getGuaName(trigrams: {
  upper: { name: TrigramName };
  lower: { name: TrigramName };
}) {
  return (
    GUA_NAMES[trigrams.upper.name + trigrams.lower.name] ??
    `${trigrams.upper.name}上${trigrams.lower.name}下`
  );
}

function toBit(yao: Yao) {
  return yao.isYang ? "1" : "0";
}

function formatYaoForPrompt(
  yao: YaoSnapshot,
  lifeStage: string,
): string {
  let text = `${yao.name}${yao.relative}${yao.branch}${yao.element}`;

  if (yao.role === "世") {
    text += "持世";
  } else if (yao.role === "应") {
    text += "为应";
  }

  text += `临${yao.spirit}${getYaoYinYangState(yao)}`;

  const extras: string[] = [];

  if (yao.isDarkMoving) {
    extras.push(
      `暗动，变卦为${yao.changedRelative}${yao.changedBranch}${yao.changedElement}`,
    );
  }

  if (yao.isMoving) {
    extras.push(
      `化${yao.changedRelative}${yao.changedBranch}${yao.changedElement}`,
    );
  }

  if (yao.monthEffect !== "无") {
    extras.push(`月${yao.monthEffect}`);
  }

  if (yao.dayEffect !== "无") {
    extras.push(`日${yao.dayEffect}`);
  }

  if (yao.isVoid) {
    extras.push("旬空");
  }

  if (lifeStage) {
    extras.push(`日${lifeStage}`);
  }

  if (yao.strengthLabel) {
    extras.push(`${yao.strengthLabel}相`);
  }

  if (yao.useSpiritRole) {
    extras.push(`为${yao.useSpiritRole}神`);
  }

  if (extras.length > 0) {
    text += `，${extras.join("，")}`;
  }

  return text;
}

function getYaoYinYangState(yao: YaoSnapshot): string {
  if (yao.isMoving) {
    return yao.isYang ? "老阳发动" : "老阴发动";
  }
  return yao.isYang ? "少阳" : "少阴";
}

function formatWorldYaoRelations(snapshot: ChartSnapshot): string {
  const worldYao = snapshot.yaos.find((yao) => yao.role === "世");
  if (!worldYao) {
    return "";
  }

  const worldPosition = worldYao.position;
  const facts = getUniqueTraces(snapshot.yaos.flatMap((yao) => yao.traces))
    .filter(
      (trace) =>
        isTraceRelatedToYao(trace, worldPosition) ||
        isTraceFromYao(trace, worldPosition),
    )
    .map((trace) => formatTraceFact(trace))
    .filter(Boolean);

  if (facts.length === 0) {
    return "";
  }

  return `世爻关系：${facts.join("；")}`;
}

function formatSanHeRelations(snapshot: ChartSnapshot): string {
  const facts = getUniqueTraces(snapshot.yaos.flatMap((yao) => yao.traces))
    .filter((trace) => trace.effect === "三合局")
    .map((trace) => formatTraceFact(trace))
    .filter(Boolean);

  if (facts.length === 0) {
    return "";
  }

  return `三合局：${facts.join("；")}`;
}

function formatTraceFact(trace: RuleTrace): string {
  const sources = normalizeActors(trace.source);
  const targets = normalizeActors(trace.target);

  if (trace.effect === "三合局") {
    const branches = sources
      .map((actor) => actor.be_pair?.branch ?? actor.label)
      .join("、");
    return `${trace.title}：${branches}`;
  }

  if (trace.effect === "暗动") {
    return `${formatActor(targets[0])}受${formatActor(sources[0])}冲起暗动`;
  }

  if (trace.effect === "进神" || trace.effect === "退神") {
    return `${formatActor(targets[0])}动化${formatBranchElement(
      sources[0],
    )}，为${trace.effect}`;
  }

  if (["长生", "帝旺", "墓", "绝"].includes(trace.effect)) {
    const targetElement = targets[0].be_pair?.element ?? "";
    return `${formatActor(targets[0])}动化${formatBranchElement(
      sources[0],
    )}，为${targetElement}之${trace.effect}`;
  }

  const sourceText = sources.map(formatActor).join("、");
  const targetText = targets.map(formatActor).join("、");

  if (trace.title.startsWith("回头")) {
    return `${sourceText}${trace.title}${targetText}`;
  }

  return `${sourceText}${trace.effect}${targetText}`;
}

function normalizeActors(actorOrActors: RuleActor | RuleActor[]): RuleActor[] {
  return Array.isArray(actorOrActors) ? actorOrActors : [actorOrActors];
}

function formatActor(actor: RuleActor): string {
  if (actor.be_pair) {
    return `${actor.label}${actor.be_pair.branch}${actor.be_pair.element}`;
  }
  return actor.label;
}

function formatBranchElement(actor: RuleActor): string {
  if (actor.be_pair) {
    return `${actor.be_pair.branch}${actor.be_pair.element}`;
  }
  return actor.label;
}

function getUniqueTraces(traces: RuleTrace[]): RuleTrace[] {
  return traces.filter(
    (trace, index, self) =>
      self.findIndex(
        (item) => item.title === trace.title && item.reason === trace.reason,
      ) === index,
  );
}

function isTraceRelatedToYao(trace: RuleTrace, position: number): boolean {
  const targets = Array.isArray(trace.target) ? trace.target : [trace.target];
  return targets.some(
    (actor) =>
      (actor.kind === "yao" || actor.kind === "changedYao") &&
      actor.position === position,
  );
}

function isTraceFromYao(trace: RuleTrace, position: number): boolean {
  const sources = Array.isArray(trace.source) ? trace.source : [trace.source];
  return sources.some(
    (actor) =>
      (actor.kind === "yao" || actor.kind === "changedYao") &&
      actor.position === position,
  );
}

export const getGuaSpecialType = (guaName: string): GuaSpecialType => {
  if (LIU_CHONG_GUA_NAMES.has(guaName)) {
    return "六冲";
  } else if (LIU_HE_GUA_NAMES.has(guaName)) {
    return "六合";
  } else if (YOU_HUN_GUA_NAMES.has(guaName)) {
    return "游魂";
  } else if (GUI_HUN_GUA_NAMES.has(guaName)) {
    return "归魂";
  }
  return "";
};
