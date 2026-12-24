import { Fragment } from "react";
import { Tag } from "antd-mobile";
import type { SimpleInfo } from "../App";
import type { ChartSnapshot } from "../models/Gua";
import type { GuaSpecialType } from "../types/basicTerms";
import { TwelveLifeStages } from "./TwelveLifeStages";
import { guaSpecialTypeKnowledges } from "../models/RuleKnowledge";
import { HexagramModel } from "../models/ZhouYiDict";
import { useAppTour } from "../tour/tourProvider";

export function CalendarPanel({
  snapshot,
  onSimpleInfo,
}: {
  snapshot: ChartSnapshot;
  onSimpleInfo: (info: SimpleInfo) => void;
}) {
  const { registerTarget } = useAppTour();
  const selectedUseYao = snapshot.yaos.find(
    (yao) => yao.position === snapshot.useYaoPosition,
  );
  const lifeStageElement = selectedUseYao?.element ?? snapshot.palaceElement;

  const showGuaSummary = (info: {
    name: string;
    type: GuaSpecialType;
    palace: string;
    palaceElement: string;
  }) => {
    const entries = HexagramModel.fromFullName(info.name).entries;
    onSimpleInfo(
      <>
        <h3>概览</h3>
        <p>
          <Tag>{info.name}</Tag>
        </p>
        <p>
          {info.palace}宫 · {info.palaceElement}
        </p>
        {info.type && (
          <>
            <h3>{info.type}</h3>
            <p>{guaSpecialTypeKnowledges[info.type]}</p>
          </>
        )}
        <div className="info-divider" role="separator" />
        {entries.map((entry, index) => (
          <Fragment key={entry.name}>
            {index > 0 && <div className="info-divider" role="separator" />}
            <div className="hexagram-entry">
              <strong>{entry.name}</strong>
              <span>{entry.ancientText}</span>
              <p>{entry.annotation}</p>
            </div>
          </Fragment>
        ))}
      </>,
    );
  };

  return (
    <div className="chart-side">
      <div className="calendar-band" ref={registerTarget("divine-calendar")}>
        <div>
          <strong>{snapshot.calendar.year ?? "—"}</strong>
          <span>年</span>
        </div>
        <div>
          <strong>{snapshot.calendar.month ?? snapshot.calendar.monthBranch}</strong>
          <span>月</span>
        </div>
        <div>
          <strong>{snapshot.calendar.day}</strong>
          <span>日</span>
        </div>
        <div>
          <span>旬空：</span>
          <strong>{snapshot.calendar.dayVoidBranches.join("")}</strong>
        </div>
      </div>

      <TwelveLifeStages element={lifeStageElement} />

      <div className="gua-summary">
        <button
          type="button"
          className="gua-summary-item"
          onClick={() =>
            showGuaSummary({
              name: snapshot.originalName,
              type: snapshot.originalType,
              palace: snapshot.palace,
              palaceElement: snapshot.palaceElement,
            })
          }
          ref={registerTarget("divine-summary")}
        >
          <span>本卦</span>
          <strong>
            {snapshot.originalName}
            {snapshot.originalType === "" ? "" : `(${snapshot.originalType})`}
          </strong>
          <em>
            {snapshot.palace}宫 {snapshot.palaceElement}
          </em>
        </button>
        <button
          type="button"
          className="gua-summary-item"
          onClick={() =>
            showGuaSummary({
              name: snapshot.changedName,
              type: snapshot.changedType,
              palace: snapshot.changedPalace,
              palaceElement: snapshot.changedPalaceElement,
            })
          }
        >
          <span>变卦</span>
          <strong>
            {snapshot.changedName}
            {snapshot.changedType === "" ? "" : `(${snapshot.changedType})`}
          </strong>
          <em>
            {snapshot.changedPalace}宫 {snapshot.changedPalaceElement}
          </em>
        </button>
      </div>
    </div>
  );
}
