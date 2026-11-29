import { useId } from "react";
import "./feeding-scene.css";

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

function KitchenWindow({ eveningLight }: { eveningLight: boolean }) {
  const id = useId();
  return <svg viewBox="0 0 500 158" className="feed-art" aria-hidden="true" focusable="false">
    <defs><clipPath id={id}><path d="M72 112V32a89 34 0 0 1 178 0v80Z" /></clipPath></defs>
    <path fill="#eddfca" d="M0 0h500v158H0z" />
    <path d="m0 0 51 0v115H0zm466 0h34v116h-34z" fill="#e4cfb4" />
    <path d="M65 115V32a96 41 0 0 1 192 0v83z" fill="#c49875" />
    <g clipPath={`url(#${id})`}>
      <path fill="#e5d7b2" d="M65 0h197v116H65z" />
      <path className="feed-evening" opacity={eveningLight ? .9 : 0} fill="#a4aabe" d="M65 0h197v116H65z" />
      <g className="feed-sun" style={{transform: eveningLight ? "translate(19px,13px)" : undefined}}>
        <circle cx="190" cy="25" r="18" fill="#ffefb1" /><circle cx="190" cy="25" r="25" fill="#ffefb1" opacity=".22" />
      </g>
      <path d="M53 78q37-12 55-9 18-23 61-16 34-17 53-6 19-4 48 9v58H52z" fill="#b6bc9d" />
      <path d="M48 89q31-17 59-9 25-2 42 3 31-17 55-17 30-5 67 3v49H47z" fill="#96a88e" />
      <path d="M72 90h24v-9l10-9 12 9v30H73zm45-5h22V70l11-10 13 11v40h-46z" fill="#cfb89d"/>
      <path d="m93 82 13-12 14 11m16-9 14-15 16 13" fill="none" stroke="#ab8974" strokeWidth="4" strokeLinejoin="round"/>
      <path d="M102 87h6v7h-6zm42-8h5v6h-5zm9 0h5v6h-5z" fill="#8d9386"/>
      <path d="M72 109q36-11 65-4 42-8 63-10 19-6 54-8v27H72z" fill="#7d947a" />
      <path d="M159-5v120M70 49h181" stroke="#ead7b9" strokeWidth="6" />
    </g>
    <path d="M59 111h204v6H59z" fill="#bd9775" />
    <path d="M4 0h48q10 31 4 55-2 21-17 46l-21-6q14-29 13-48C28 31 16 15 4 0Z" fill="#d59b81" />
    <path d="M26 0q24 41 13 80" stroke="#b87f6b" strokeWidth="3" fill="none"/>
    <path d="M257 0h20q-3 53-11 93l-13 3q9-43 4-96z" fill="#d9ad91" />
    <g fill="#80987a" stroke="#597661" strokeWidth="2.5" strokeLinecap="round">
      <path d="M405 93q-11-27-2-58m2 57q4-27 19-40" fill="none"/>
      <path d="M400 69q-19 0-25-18 19 1 25 18zm2-19q-9-17 4-29 6 17-4 29zm12 17q1-16 22-20-5 15-22 20z"/>
    </g>
    <path d="M385 81h40l-5 27q-11 4-29 0z" fill="#b97656" /><path d="M383 78h43v8h-43z" fill="#cb8865"/>
    <path d="M0 112h500v46H0z" fill="#cfa87f" /><path d="M0 113h500" stroke="#b88c68" strokeWidth="2"/>
    <path d="m95 153 103-36 167 5 45 36H94z" fill="#c08469" />
    <path d="m218 117-55 40m85-39-35 39m64-38-18 39m48-37 3 37m22-36 20 36M154 133l230 5m-267 7 285 8" fill="none" stroke="#e3ae8e" strokeWidth="2.2"/>
    <ellipse cx="240" cy="132" rx="44" ry="5.8" fill="#866e56" opacity=".23"/>
    <g className="feed-bottle">
      <path d="M223 73q1-5 7-10V55h25v8q8 5 8 11v48q0 8-8 9h-25q-8-1-8-9Z" fill="#fff7db" stroke="#a69873" strokeWidth="2"/>
      <path d="M224 92q9-3 20 0 8 1 16-1v30q0 8-6 8h-24q-6-1-6-8Z" fill="#ead7aa"/>
      <path d="M226 57q3-7 8-9 1-6 3-10 2-4 6-4 6 0 7 7l1 7q6 2 8 9" fill="#e6ab80" stroke="#b48561" strokeWidth="1.6"/>
      <rect x="224" y="54" width="37" height="10" rx="3" fill="#a8bc9e" stroke="#778f74" strokeWidth="1.7"/>
      <path d="M230 56v6m6-6v6m6-6v6m6-6v6m6-6v6" stroke="#7d9477" strokeWidth="1.2"/>
      <path d="M228 76v39" stroke="#fff9e8" strokeWidth="3" strokeLinecap="round"/>
      <path d="M250 78h7m-4 8h4m-7 8h7m-4 8h4m-7 8h7" stroke="#a18c69" strokeWidth="1.6"/>
    </g>
    <ellipse cx="308" cy="137" rx="38" ry="4.3" fill="#826c56" opacity=".22"/>
    <path d="M326 111q20-8 16 5-2 10-17 11" fill="none" stroke="#a65f49" strokeWidth="6"/>
    <path d="M277 104q3 26 13 30 13 5 30-1 7-6 10-29Z" fill="#c47d61"/>
    <ellipse cx="303.5" cy="104" rx="26.5" ry="6.4" fill="#a66450"/>
    <ellipse cx="303.5" cy="104.6" rx="22" ry="3.6" fill="#f2dbb0"/>
    <path d="M288 115q5 3 9 1t9-1q6 2 12-1" stroke="#e8b99b" strokeWidth="2" fill="none"/>
    <path d="m357 139 34-10" fill="none" stroke="#7a7c6e" strokeWidth="3.5" strokeLinecap="round"/>
    <ellipse cx="353" cy="141" rx="8" ry="3" transform="rotate(-18 353 141)" fill="#92988a" />
  </svg>;
}

function ClinicArt() {
  return <svg viewBox="0 0 500 102" className="feed-clinic" aria-hidden="true" focusable="false">
    <path fill="#d8e3d7" d="M0 0h500v102H0z"/><path fill="#bfcebf" d="M0 88h500v14H0z"/>
    <path d="M46 0h117v70H46z" fill="#fff5d8" stroke="#abbca8" strokeWidth="5"/>
    <path d="M46 64q29-29 53-15 25-22 64-17v37H46z" fill="#ced5ae"/>
    <path d="M102 0v69" stroke="#d6c9a4" strokeWidth="4"/>
    <g transform="translate(302 0)"><path d="M0 43q-12 1-17 13l-15 37h77l-10-36q-3-12-14-14" fill="#fbf8e6" stroke="#99a69b" strokeWidth="1.5"/>
      <path d="m0 43 10 23 10-23" fill="#94b1a7"/><path d="m-4 45-3 12 7 4-2 4 12 13 13-14-3-5 8-3-5-12" fill="none" stroke="#b7c7b8" strokeWidth="1.6"/>
      <path d="M5 40v9q5 6 11 0V39" fill="#ce9c7d"/><path d="M-4 20q-2-14 13-15 16-1 19 13l-2 16q-2 10-13 10T-1 31Z" fill="#dcaf8d"/>
      <path d="M-4 26q-5-10-1-17t15-8q17 1 18 15l1 13-5-6-3-10q-8 8-20 7z" fill="#4d5b50"/>
      <path d="M-2 26h10m2 0h10" fill="none" stroke="#596c60" strokeWidth="1.6"/><path d="M0 24v5q3 4 7 0v-5m5 0v5q4 3 7-1v-4" stroke="#596c60" strokeWidth="1.1" fill="none"/>
      <path d="M0 47q-6 3-6 13t7 12m20-25q6 0 6 13t-5 11" stroke="#637d72" strokeWidth="2" fill="none"/><circle cx="21" cy="72" r="3" fill="#637d72"/>
    </g>
    <path d="M175 51q-13 0-22 19l-6 19h60l-5-25q-4-13-14-13z" fill="#bb7964"/>
    <path d="M175 43v12q5 5 11-1V42" fill="#c99775"/><path d="M166 29q-1-13 12-14 14-1 16 11l1 6 3 5-4 2q-1 9-11 9-12 0-14-10Z" fill="#d8aa86"/>
    <path d="M166 38q-9-12-4-21 3-9 15-9 13-1 18 13-12 7-19 4l-3 9-2 11q-1 6-9 9l-5-6q7-5 9-10Z" fill="#5b584b"/>
    <path d="m193 71 16 7 21-4m45-2-16 10-15-3" fill="none" stroke="#d4a684" strokeWidth="6" strokeLinecap="round"/>
    <path d="M127 85h241v7H127z" fill="#a17e63"/><path d="M136 92h6v10h-6zm215 0h6v10h-6z" fill="#876e5a"/>
    <path d="m219 69 17-6 12 17-20 3z" fill="#fffbea" stroke="#899a89" strokeWidth="1"/><path d="m225 69 8-2m-6 5 9-2m-6 5 8-2" stroke="#96a99b" strokeWidth="1.3"/>
    <path d="M393 19h37v36h-37z" fill="#f6f2df" stroke="#9eae9d" strokeWidth="2"/><path d="M400 38h7l4-9 4 15 3-7h5" stroke="#a4b6a0" strokeWidth="1.7" fill="none"/>
  </svg>;
}

function DownloadIcon() {
  return <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 3v8m-3-3 3 3 3-3M4 12v3a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-3" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}

export default function FeedingScene({ step }: { step: number }) {
  return <div className="feeding-scene" data-step={step}>
    {step === 2 ? <>
      <div className="feed-illustration"><ClinicArt /></div>
      <div className="feed-paper">
        <header><span>健康记录 · 喂养摘要</span><span>{visitDate}</span></header>
        <h4>{reportTitle}</h4>
        <dl>
          <div><dt>平时喂养<span>（既往记录归纳）</span></dt><dd>{usualFeeding}</dd></div>
          <div><dt>就诊当日实际喂养</dt><dd>{todayFeeding}</dd></div>
        </dl>
        <a className="feed-download" href={reportUrl} download="小儿就诊情况单-喂养示例.html"><DownloadIcon />导出示例情况单</a>
      </div>
    </> : <>
      <div className="feed-illustration"><KitchenWindow eveningLight={step === 1}/></div>
      <div className="feed-journal">
        <header><small>健康记录 · 喂养</small><h4>{step === 0 ? "早晚两次，渐渐有了规律" : "平时照旧，只记有变化的那天"}</h4></header>
        {step === 0 ? <ol className="feed-history" aria-label="过去三天的实际喂养记录">
          {recordDays.map((day, index) => <li key={day} style={{animationDelay:`${index * .18}s`}}><time dateTime={day.replace(".", "-")}>{day}</time><span>早 {morning}</span><span>晚 {evening}</span></li>)}
        </ol> : <div className="feed-pattern">
          <div className="feed-pattern-head"><span>平时的喝奶时间</span><small>根据 3 天记录</small></div>
          <div className="feed-pair"><span><i>早</i><b>{morning}</b></span><span><i>晚</i><b>{evening}</b></span></div>
        </div>}
      </div>
    </>}
  </div>;
}
