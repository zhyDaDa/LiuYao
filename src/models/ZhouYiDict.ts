import rawDictionary from "../../doc/zhouyi_dictionary.json";

export type ZhouYiRawLine = {
  name: string;
  yaoci: string;
  annotation: string;
};

export type ZhouYiRawHexagram = {
  id: number;
  name: string;
  full_name: string;
  symbol: string;
  guaci: string;
  annotation: string;
  lines: ZhouYiRawLine[];
  special_line: ZhouYiRawLine | null;
};

export type HexagramEntry = {
  name: string;
  ancientText: string;
  annotation: string;
};

export type HexagramDetailProps = {
  title: string;
  symbol: string;
  entries: HexagramEntry[];
};

const RAW_HEXAGRAMS = rawDictionary.hexagrams as Record<
  string,
  ZhouYiRawHexagram
>;

export class HexagramModel {
  readonly id: number;
  readonly name: string;
  readonly fullName: string;
  readonly symbol: string;
  readonly entries: HexagramEntry[];

  constructor(raw: ZhouYiRawHexagram) {
    this.id = raw.id;
    this.name = raw.name;
    this.fullName = raw.full_name;
    this.symbol = raw.symbol;
    this.entries = [
      { name: "卦辞", ancientText: raw.guaci, annotation: raw.annotation },
      ...raw.lines.map(toEntry),
      ...(raw.special_line ? [toEntry(raw.special_line)] : []),
    ];
  }

  toDetailProps(): HexagramDetailProps {
    return {
      title: this.fullName,
      symbol: this.symbol,
      entries: this.entries,
    };
  }

  static fromFullName(fullName: string): HexagramModel {
    const model = HEXAGRAM_BY_FULL_NAME.get(fullName);
    if (!model) {
      throw new Error(`周易辞书缺少卦名：${fullName}`);
    }
    return model;
  }
}

function toEntry(line: ZhouYiRawLine): HexagramEntry {
  return {
    name: line.name,
    ancientText: line.yaoci,
    annotation: line.annotation,
  };
}

const HEXAGRAM_BY_FULL_NAME = new Map(
  Object.values(RAW_HEXAGRAMS).map((raw) => [
    raw.full_name,
    new HexagramModel(raw),
  ]),
);