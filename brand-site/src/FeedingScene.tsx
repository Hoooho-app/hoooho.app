import FlowIcon from "./FlowIcon";
import { healthRecord } from "./family-flow-data";

export default function FeedingScene({ phase }: { phase: number }) {
  const { allergen, morning, evening, feedingDates } = healthRecord;
  return (
    <div className="flow-sheet" data-view="source">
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
        <li className="flow-row" data-token="allergy">
          <FlowIcon name="peanut" />
          <span className="flow-row-main"><b>过敏原</b></span>
          <span className="flow-row-value"><mark className="flow-keyword" data-highlight={phase === 1 || phase === 2}>{allergen}</mark></span>
        </li>
      </ul>
    </div>
  );
}
