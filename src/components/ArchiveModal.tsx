import { Modal } from "antd-mobile";
import type { ChartSnapshot } from "../models/Gua";

export function ArchiveModal({
  item,
  onClose,
  onLoad,
}: {
  item: ChartSnapshot | null;
  onClose: () => void;
  onLoad: (item: ChartSnapshot) => void;
}) {
  return (
    <Modal
      visible={Boolean(item)}
      title={item?.title}
      closeOnMaskClick
      closeOnAction
      onClose={onClose}
      content={
        item ? (
          <div className="archive-preview">
            <p>
              {item.calendar.year
                ? `${item.calendar.year}年${
                    item.calendar.yearVoidBranches
                      ? `（${item.calendar.yearVoidBranches.join("")}）`
                      : ""
                  } `
                : "年份未记录 "}
              {item.calendar.month
                ? `${item.calendar.month}月${
                    item.calendar.monthVoidBranches
                      ? `（${item.calendar.monthVoidBranches.join("")}）`
                      : ""
                  } `
                : `${item.calendar.monthBranch}月 `}
              {item.calendar.day}日（{item.calendar.dayVoidBranches.join("")}）
            </p>
            <p>
              {item.originalName}（{item.palace}宫）变 {item.changedName}
            </p>
            <p>旬空：{item.calendar.voidBranches.join("、")}</p>
            {item.tags.length > 0 ? (
              <p>标签：{item.tags.map((tag) => `#${tag}`).join(" ")}</p>
            ) : null}
            {item.remark ? <p>备注：{item.remark}</p> : null}
          </div>
        ) : null
      }
      actions={[
        { key: "cancel", text: "关闭" },
        {
          key: "load",
          text: "读档",
          primary: true,
          onClick: () => {
            if (item) onLoad(item);
          },
        },
      ]}
    />
  );
}
