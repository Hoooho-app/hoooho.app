import type { CSSProperties } from "react";
import FlowIcon from "./FlowIcon";
import { healthRecord } from "./family-flow-data";

function AllergyEntry({ allergen, added, typing, highlight }: {
  allergen: string;
  added?: boolean;
  typing: boolean;
  highlight: boolean;
}) {
  const phrase = allergen + "过敏";
  return (
    <li className="flow-row flow-allergy" data-allergen={allergen}>
      <FlowIcon name={added ? "shrimp" : "peanut"} />
      <span className="flow-row-main"><b>{added ? "新增记录" : "过敏记录"}</b></span>
      <span className="flow-row-value">
        <mark className="flow-keyword" data-highlight={highlight}>
          <span className="flow-typed" data-typing={typing} style={{ "--letters": phrase.length } as CSSProperties}>
            <span className="flow-typed-ink">{phrase}</span>
          </span>
        </mark>
      </span>
    </li>
  );
}

export default function FeedingScene({ phase }: { phase: number }) {
  const { allergen, secondAllergen, morning, evening, feedingDates } = healthRecord;
  return (
    <div className="flow-sheet" data-view={phase >= 5 ? "amended" : "source"}>
      <h4 className="flow-scene-title">女儿的喂养记录</h4>
      <p className="flow-context">连续 {feedingDates.length} 天<span className="flow-support-only"> · 早晚奶点相同</span></p>
      <ul className="flow-rows">
        <li className="flow-row">
          <FlowIcon name="morning-milk" />
          <span className="flow-row-main"><b>早奶</b></span>
          <time className="flow-row-value">{morning}</time>
        </li>
        <li className="flow-row">
          <FlowIcon name="evening-milk" />
          <span className="flow-row-main"><b>晚奶</b></span>
          <time className="flow-row-value">{evening}</time>
        </li>
        <AllergyEntry allergen={allergen} typing={phase === 0} highlight={phase === 1 || phase === 2} />
        {phase >= 5 && <AllergyEntry allergen={secondAllergen} added typing={phase === 5} highlight={phase === 6} />}
      </ul>
    </div>
  );
}
