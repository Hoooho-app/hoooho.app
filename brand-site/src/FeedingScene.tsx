import { healthRecord } from "./family-flow-data";

const { morning, evening } = healthRecord;
const visitDate = "4 月 12 日";
const usualFeeding = `通常早 ${morning}、晚 ${evening} 喝奶。`;
const todayFeeding = "未记录，待就诊时核对。";
const recordSource = "4 月 6 日至 8 日的喂养记录";
const reportTitle = "小儿就诊情况单";
const report = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${reportTitle} · 喂养示例</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#f4f2eb;color:#263c35;font:16px/1.65 system-ui,sans-serif}main{max-width:760px;padding:clamp(24px,7vw,60px);margin:30px auto;background:white}header{border-bottom:2px solid #506c5d;padding-bottom:16px}h1{margin:4px 0;font-size:28px}small,footer{color:#526659}dt{font-weight:bold;margin-top:20px}dd{margin:3px 0}footer{border-top:1px solid #c8d3ca;margin-top:32px;padding-top:12px;font-size:14px}@page{size:A4;margin:18mm}@media print{body{background:white}main{max-width:none;padding:0;margin:0}}
</style></head><body><main><header><small>护护健康记录 · 喂养示例</small><h1>${reportTitle}</h1><div>示例就诊日　${visitDate}</div></header>
<dl><dt>平时喂养（既往记录归纳）</dt><dd>${usualFeeding}</dd><dt>归纳依据</dt><dd>${recordSource}，三天均记有早、晚两次喝奶。</dd><dt>就诊当日实际喂养</dt><dd>${todayFeeding}</dd></dl><footer>此为官网演示使用的虚构情况单。</footer></main></body></html>`;
const reportUrl = "data:text/html;charset=utf-8," + encodeURIComponent(report);

export default function FeedingScene({ phase }: { phase: number }) {
  const { person, allergen, feedingDates } = healthRecord;
  return <div className="flow-sheet" data-view="source">
    <div className="flow-detail">
      <h4>{person}的喂养档案</h4>
      <p className="flow-caption">4 月 6–8 日，连续 {feedingDates.length} 天的记录</p>
      <ul className="flow-entries">
        <li data-token="feeding"><span>早上喝奶</span><strong>{morning}</strong></li>
        <li data-token="feeding"><span>晚上喝奶</span><strong>{evening}</strong></li>
        <li data-token="allergy" data-highlight={phase === 1}><span>已记过敏原</span><strong>{allergen}</strong></li>
      </ul>
      <p className="flow-foot">照常喂，只补记变化。问诊可带上平时的规律。</p>
    </div>
    <div className="flow-brief">
      <p>早晚喝奶</p>
      <strong data-token="feeding">{morning}<br />{evening}</strong>
      <p data-token="allergy" data-highlight={phase === 1}>{allergen}过敏</p>
    </div>
    <a className="flow-download" href={reportUrl} download="小儿就诊情况单-喂养示例.html" aria-label="导出示例小儿就诊情况单"><span className="flow-detail-label">导出示例情况单</span><span className="flow-brief-label">情况单</span></a>
  </div>;
}
