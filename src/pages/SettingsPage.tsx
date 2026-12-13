import { Toast } from "antd-mobile";
import { useState } from "react";
import { AiConfigModal } from "../components/AiConfigModal";
import { ScoreConfigPanel } from "../components/ScoreConfigPanel";
import { TapButton } from "../components/TapButton";
import type { AiConfig } from "../models/AiConfig";
import type { ScoreConfig } from "../models/ScoreConfig";

export function SettingsPage({
  aiConfig,
  onAiConfigChange,
  scoreConfig,
  onScoreConfigChange,
}: {
  aiConfig: AiConfig | null;
  onAiConfigChange: (config: AiConfig) => void;
  scoreConfig: ScoreConfig;
  onScoreConfigChange: (config: ScoreConfig) => void;
}) {
  const [aiVisible, setAiVisible] = useState(false);

  return (
    <section className="page settings-page">
      <div className="page-title compact-title">
        <span className="eyebrow">设定</span>
        <h1>应用设定</h1>
        <p>配置 AI 接口与排盘评分权重。评分保存后会立即反映到当前排盘。</p>
      </div>

      <div className="panel">
        <h2>AI 接口</h2>
        <p>
          {aiConfig?.useCustomModel
            ? `当前使用自定义模型：${aiConfig.model}`
            : "当前使用内置默认接口。"}
        </p>
        <div className="button-row">
          <TapButton color="primary" onTap={() => setAiVisible(true)}>
            配置 AI
          </TapButton>
        </div>
      </div>

      <ScoreConfigPanel config={scoreConfig} onSave={onScoreConfigChange} />

      <AiConfigModal
        visible={aiVisible}
        config={aiConfig}
        onClose={() => setAiVisible(false)}
        onSave={(config) => {
          onAiConfigChange(config);
          setAiVisible(false);
          Toast.show({ content: "配置已保存" });
        }}
      />
    </section>
  );
}