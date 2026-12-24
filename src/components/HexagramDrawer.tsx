import { Fragment } from "react";
import { Popup } from "antd-mobile";
import type { HexagramDetailProps } from "../models/ZhouYiDict";
import { TapButton } from "./TapButton";

export function HexagramDrawer({
  detail,
  onClose,
}: {
  detail: HexagramDetailProps | null;
  onClose: () => void;
}) {
  return (
    <Popup
      visible={Boolean(detail)}
      onMaskClick={onClose}
      position="right"
      bodyClassName="hexagram-drawer"
    >
      {detail && (
        <div className="drawer-content">
          <div className="drawer-title">
            <span>周易辞书</span>
            <h2>
              {detail.symbol} {detail.title}
            </h2>
          </div>
          <div className="trace-list">
            {detail.entries.map((entry, index) => (
              <Fragment key={entry.name}>
                {index > 0 && <div className="trace-divider" role="separator" />}
                <div className="hexagram-entry">
                  <strong>{entry.name}</strong>
                  <span>{entry.ancientText}</span>
                  <p>{entry.annotation}</p>
                </div>
              </Fragment>
            ))}
          </div>
          <TapButton block color="primary" onTap={onClose}>
            关闭
          </TapButton>
        </div>
      )}
    </Popup>
  );
}