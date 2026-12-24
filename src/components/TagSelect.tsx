import { Select } from "antd";
import { TAG_SUGGESTIONS } from "../const";
import { normalizeTags } from "../utils/tags";

export function TagSelect({
  value,
  onChange,
  placeholder = "输入标签后回车，如：古书学习",
  className,
}: {
  value: string[];
  onChange: (tags: string[]) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <Select
      mode="tags"
      value={value}
      onChange={(next: string[]) => onChange(normalizeTags(next))}
      options={TAG_SUGGESTIONS.map((tag) => ({
        label: `#${tag}`,
        value: tag,
      }))}
      placeholder={placeholder}
      tokenSeparators={["#", ",", "，", " "]}
      allowClear
      maxTagCount="responsive"
      className={className}
    />
  );
}