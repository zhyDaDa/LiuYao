# 周易六十四卦辞书 · 字段说明

版本：1.0.0 ｜ 文件：`zhouyi_dictionary.json` ｜ UTF-8 ｜ 简体中文

## 1. 内容与约定

-   采用文王卦序（1--64），上经 1--30，下经 31--64。
-   每卦恰有六条常规爻，合计 384 条；乾卦"用九"、坤卦"用六"独立存储，合计 386 条爻辞及用辞。
-   每卦包含卦辞、彖传、大象及现代简注；每爻包含爻辞、小象及现代简注。乾、坤另附文言传。
-   爻位从下向上数：初、二、三、四、五、上。初至三为下卦（内卦），四至上为上卦（外卦）。
-   阳爻为 `1`，阴爻为 `0`。阴阳是静态卦画，不是起卦时的 6、7、8、9 四种动静数值。
-   卦象字符是 Unicode（U+4DC0--U+4DFF），并非 ASCII。另提供 ASCII 线条，便于终端展示。
-   经传文本与现代释义分开：`annotation` 是独立撰写的入门简注，不是古籍原文或唯一权威解释。

## 2. JSON 根节点

  -------------------------------------------------------------------------------------------------------
  字段                    类型                    含义
  ----------------------- ----------------------- -------------------------------------------------------
  `metadata`              object                  版本、范围、编码约定、文献来源及校验说明

  `trigrams`              object                  八卦字典，以乾、兑、离等名称为键

  `hexagrams`             object                  六十四卦字典，以字符串形式的卦序 `"1"` 至 `"64"` 为键

  `indexes`               object                  多种反向查询索引，值均为数字型卦序
  -------------------------------------------------------------------------------------------------------

`metadata` 中的 `sources` 记录来源标题、URL、用途及适用的权利说明。其余元数据字段按名称直接描述数据范围、版本、数量和整理约定。

## 3. 单卦字段

  --------------------------------------------------------------------------------------------------------
  字段                       类型                    含义
  -------------------------- ----------------------- -----------------------------------------------------
  `id`                       number                  文王卦序，1--64

  `name`                     string                  简体卦名，如"谦"

  `traditional_name`         string                  繁体或古籍常用卦名，如"謙""遯"

  `aliases`                  string\[\]              可供检索的其他卦名，可能为空

  `full_name`                string                  通俗全称，如"地山谦""乾为天"

  `section`                  string                  `upper_classic` 上经；`lower_classic` 下经

  `symbol`                   string                  Unicode 六爻卦象，如 ䷎

  `unicode`                  string                  Unicode 十六进制码位，如 `U+4DCE`

  `unicode_decimal`          number                  Unicode 十进制码位，可传入 `String.fromCodePoint()`

  `upper_trigram`            object                  上卦，即外卦

  `lower_trigram`            object                  下卦，即内卦

  `bottom_line`              string                  初爻名称，如"初六"

  `top_line`                 string                  上爻名称，如"上六"

  `bits_bottom_up`           string                  从初爻到上爻的六位阴阳串，保留前导零

  `bits_top_down`            string                  从上爻到初爻的六位阴阳串

  `bitmask`                  number                  0--63 的整数位掩码，最低位为初爻

  `ascii_diagram_top_down`   string\[\]              从上向下排列的 ASCII 卦画；`-----` 阳，`-- --` 阴

  `guaci`                    string                  《易经》卦辞原文，不重复存储卦名

  `tuan`                     string                  《彖传》原文，不含"彖曰"前缀

  `daxiang`                  string                  《象传》大象原文，不含"象曰"前缀

  `annotation`               string                  全卦的现代简明释义

  `lines`                    object\[\]              六条常规爻，按初爻至上爻排列

  `special_line`             object / null           乾卦用九、坤卦用六，其他卦为 null

  `wenyan`                   string / null           乾、坤的《文言传》原文，其他卦为 null

  `related`                  object                  错卦、综卦、互卦的卦序

  `reference_url`            string                  对应维基文库分卦页面，用于复核

  `textual_note`             string（可选）          部分已知异文或版本差异，不保证穷尽
  --------------------------------------------------------------------------------------------------------

这里的单卦记录即静态"本卦"资料。某次占筮的本卦、动爻、变卦和梅花易数的体用，属于运行时状态，不应作为卦的固定属性。

### 八卦对象

  ---------------------------------------------------------------------------------------------------------
  字段                    类型                    含义
  ----------------------- ----------------------- ---------------------------------------------------------
  `name`                  string                  八卦名称

  `image`                 string                  自然象，如天、地、雷、水

  `symbol`                string                  三爻 Unicode 卦象

  `unicode`               string                  三爻 Unicode 码位

  `bits_bottom_up`        string                  从下向上的三位阴阳串

  `line_positions`        number\[\]              仅在单卦的上下卦对象中存在，分别为 `[4,5,6]`、`[1,2,3]`
  ---------------------------------------------------------------------------------------------------------

  卦   自然象   符号   自下向上
  ---- -------- ------ ----------
  乾   天       ☰      `111`
  兑   泽       ☱      `110`
  离   火       ☲      `101`
  震   雷       ☳      `100`
  巽   风       ☴      `011`
  坎   水       ☵      `010`
  艮   山       ☶      `001`
  坤   地       ☷      `000`

## 4. 单爻字段

`lines[0]` 是初爻，`lines[5]` 是上爻。

  字段                    类型     含义
  ----------------------- -------- --------------------------------
  `position`              number   爻位 1--6，不是数组下标
  `name`                  string   爻名，如初九、六二、上九
  `yin_yang`              string   `yang` 阳；`yin` 阴
  `bit`                   number   阳 1，阴 0
  `symbol`                string   单爻字符：⚊ 或 ⚋
  `trigram_role`          string   `lower` 内卦；`upper` 外卦
  `trigram_position`      number   在所属三爻卦中的位置，1--3
  `yaoci`                 string   《易经》爻辞原文，不含爻名
  `xiaoxiang`             string   《象传》小象原文，不含"象曰"
  `annotation`            string   结合爻辞和小象的现代简注
  `changed_hexagram_id`   number   仅翻转本爻阴阳时所得变卦的卦序

`special_line` 只有 `name`、`yaoci`、`xiaoxiang`、`annotation` 四个字段。用九、用六不是第七爻，没有固定爻位，也不参与六位卦画。

### 示例：乾卦初九

``` json
{
  "position": 1,
  "name": "初九",
  "yin_yang": "yang",
  "bit": 1,
  "symbol": "⚊",
  "trigram_role": "lower",
  "trigram_position": 1,
  "yaoci": "潜龙勿用。",
  "xiaoxiang": "潜龙勿用，阳在下也。",
  "annotation": "阳气尚在下位，时机未到，宜蓄养德能。",
  "changed_hexagram_id": 44
}
```

## 5. 索引与衍生卦

  字段                          含义
  ----------------------------- --------------------------------------
  `indexes.by_name`             卦名、全称、繁体名或别名 → 卦序
  `indexes.by_symbol`           六爻 Unicode 卦象 → 卦序
  `indexes.by_bits_bottom_up`   自下向上的六位阴阳串 → 卦序
  `indexes.by_bitmask`          位掩码的字符串形式 → 卦序
  `related.opposite_id`         错卦：六爻全部阴阳反转
  `related.reverse_id`          综卦：六爻顺序上下颠倒
  `related.nuclear_id`          互卦：二三四爻为下卦，三四五爻为上卦

**注意：** `bitmask` 不等于文王卦序，也不等于直接把 `bits_bottom_up` 当作常规二进制字符串解析的结果。它以初爻为最低有效位。谦卦 `bits_bottom_up` 为 `001000`，`bitmask` 为 4。

## 6. TypeScript 查询示例

启用 TypeScript 的 `resolveJsonModule`，并根据项目模块设置导入 JSON。

``` ts
import raw from "./zhouyi_dictionary.json";

const byName = raw.indexes.by_name as Record<string, number>;
const byBits = raw.indexes.by_bits_bottom_up as Record<string, number>;
type Hexagram = (typeof raw.hexagrams)[keyof typeof raw.hexagrams];
const hexagrams: Record<string, Hexagram> = raw.hexagrams;

const id = byName["谦"];
const gua = hexagrams[String(id)];
console.log(gua.full_name, gua.symbol);
console.log(gua.lines[2].name, gua.lines[2].yaoci);

// 从六位阴阳串查询
console.log(hexagrams[String(byBits["001000"])].name); // 谦

// 仅第三爻变化
console.log(hexagrams[String(gua.lines[2].changed_hexagram_id)].name);

// 多爻变化：positions 是从 1 开始的爻位
function changeGua(bits: string, positions: number[]) {
  if (!/^[01]{6}$/.test(bits)) throw new Error("Invalid hexagram");
  if (positions.some(p => !Number.isInteger(p) || p < 1 || p > 6)) {
    throw new Error("Invalid line position");
  }
  const moving = new Set(positions);
  const changed = [...bits].map((b, i) =>
    moving.has(i + 1) ? (b === "1" ? "0" : "1") : b
  ).join("");
  return hexagrams[String(byBits[changed])];
}
```

在 PowerShell 7 中也可直接查看：

``` powershell
$data = Get-Content ./zhouyi_dictionary.json -Raw -Encoding utf8 | ConvertFrom-Json -AsHashtable
$gua = $data.hexagrams["15"]
$gua.lines[2] | ConvertTo-Json -Depth 5
```

## 7. 文献来源与使用限制

经传古籍原文主要参考公开的 [decoding-iching 六十四卦电子文本](https://github.com/muyen/decoding-iching/blob/main/data/zhouyi-64gua/zhouyi_64gua.json)，并参考 [维基文库《周易》](https://zh.wikisource.org/wiki/周易) 的卦序、上下卦表、分卦原文及 [彖传](https://zh.wikisource.org/wiki/周易/彖)、[大象](https://zh.wikisource.org/wiki/周易/大象)、[小象](https://zh.wikisource.org/wiki/周易/小象)。乾、坤文言参考维基文库对应分卦页面。古籍原文属于公版；如涉及维基文库编辑整理成果，应遵守其 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 等适用条款。本数据没有复制现代商业出版物的译注，也不对参考仓库的其他内容作授权保证。

经传体例参考 [中国孔子网《周易》](https://www.chinakongzi.org/baike/DIANJI/JINGBU/201706/t20170627_137771.htm) 与 [清华大学出版社《周易大传今注》自序](https://www.tup.tsinghua.edu.cn/bookscenter/bookpreface?id=03655701)。

本版为简体学习型辞书，不是严格的单一底本校勘版。原文经过人工转录、部分纠错、简繁与标点整理，并对部分字句抽查；没有逐字校勘全部经传，仍可能有异文、讹字或断句差异。`annotation` 是独立撰写的入门解释，存在其他合理读法。古代礼制与性别角色的表述应结合时代背景理解。

不包含《系辞》《说卦》《序卦》《杂卦》的全文，也不包含纳甲、六亲、六神、世应等后世六爻术数体系。辞书适合学习与软件开发，不将古代占筮判断视为对现实事件的可靠预测。

## 8. 数据校验结果

-   64 个卦序、64 个不同 Unicode 卦象、64 种不同六位阴阳组合：通过。
-   每卦六爻、共 384 条常规爻，另有用九、用六两条：通过。
-   上下卦与维基文库六十四卦速查矩阵一致：通过。
-   卦辞、彖传、大象、爻辞、小象、现代简注均非空：通过。
-   单爻变卦、错卦、综卦的互逆关系：通过。
-   UTF-8 JSON 序列化及重新解析：通过。
-   全文逐字校勘：未完成，不属于上述程序校验的范围。
