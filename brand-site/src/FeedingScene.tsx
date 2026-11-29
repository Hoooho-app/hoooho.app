const recordDays = ["04.06", "04.07", "04.08"];
const morning = "07:30";
const evening = "19:30";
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

export default function FeedingScene({ result }: { result: boolean }) {
  return (
    <div className="ledger-face">
      <div className="ledger-summary">
        <h4>{result ? reportTitle : "女儿每天早晚喝奶"}</h4>
        <p>{result ? "平时照旧，只补记变化。问诊时带上这张单。" : "连续三天，早晚两次都记在健康记录里。"}</p>
        {result && <a className="ledger-download" href={reportUrl} download="小儿就诊情况单-喂养示例.html">导出示例情况单</a>}
      </div>
      <div className="ledger-evidence">
        {result ? (
          <dl className="ledger-fields">
            <div><dt>平时喂养</dt><dd>{usualFeeding}</dd></div>
            <div><dt>就诊当天</dt><dd>{todayFeeding}</dd></div>
          </dl>
        ) : (
          <table className="ledger-table" aria-label="四月六日至八日早晚喝奶记录">
            <thead><tr><th scope="col">日期</th>{recordDays.map(day => <th scope="col" key={day}>{day}</th>)}</tr></thead>
            <tbody>
              <tr><th scope="row">早</th>{recordDays.map(day => <td key={day}>{morning}</td>)}</tr>
              <tr><th scope="row">晚</th>{recordDays.map(day => <td key={day}>{evening}</td>)}</tr>
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
