import { useState } from "react";
import "./family-home-story.css";

const householdTasks = [
  { id: "visit", when: "今天", title: "整理女儿的复诊记录", owner: "爸爸", source: "护护记录", reminder: "今天先把复诊记录备好。" },
  { id: "trip", when: "周五", title: "定下全家的出行日期", owner: "全家", source: "家庭日程", reminder: "今天的事办好了。下一件在周五。" },
  { id: "passport", when: "下月", title: "给女儿换护照", owner: "妈妈", source: "护护证件卡包", reminder: "近期的事办好了。下个月记得给女儿换护照。" },
];

function TaskSheet() {
  const [finished, setFinished] = useState<string[]>([]);
  const next = householdTasks.find(task => !finished.includes(task.id));
  const message = next?.reminder ?? "都办好了。把余下的时间留给家人。";

  return (
    <div className="fh-desk">
      <div className="fh-sheet">
        <div className="fh-sheet-heading">
          <h2>全家待办总表</h2>
          <span>互动示例</span>
        </div>
        <p className="fh-sheet-help">点一下，把办好的事勾掉。</p>
        <div className="fh-progress" aria-hidden="true">
          {householdTasks.map(task => <i key={task.id} className={finished.includes(task.id) ? "is-done" : ""} />)}
        </div>
        <ul className="fh-task-list">
          {householdTasks.map(task => {
            const done = finished.includes(task.id);
            return (
              <li key={task.id}>
                <label className={done ? "fh-task is-done" : "fh-task"}>
                  <input type="checkbox" checked={done} onChange={() => setFinished(previous =>
                    previous.includes(task.id) ? previous.filter(id => id !== task.id) : [...previous, task.id]
                  )} />
                  <span className="fh-date">{task.when}</span>
                  <span className="fh-task-text">
                    <strong>{task.title}</strong>
                    <small>{task.owner} · {task.source}</small>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
        <div className="fh-summary" role="status" aria-live="polite" aria-atomic="true">
          <span>{message}</span>
          <span className="fh-count" aria-label={`已完成 ${finished.length} 项，共 ${householdTasks.length} 项`}>{finished.length} / {householdTasks.length}</span>
        </div>
      </div>
    </div>
  );
}

export default function FamilyHomeStory() {
  return (
    <>
      <section className="fh-opening container" aria-labelledby="hero-title">
        <div className="fh-copy">
          <h1 id="hero-title">做时间的<span>朋友。</span></h1>
          <p className="fh-lead">女儿半夜咳嗽，先记下一条。接着把后几晚的变化也记下来。到了复诊那天，哪天开始、哪天好转，翻着日期就能讲清楚。</p>
          <figure className="fh-plan">
            <figcaption>一份月费，管理全家的大小事</figcaption>
            <div className="fh-plan-map">
              <div className="fh-amount"><span>¥</span><strong>8.8</strong><small>/ 月</small></div>
              <ul className="fh-included">
                <li><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="11" r="2" /><path d="M6 16c1-3.5 5-3.5 6 0m2-6h4m-4 4h4" /></svg>家庭证件</li>
                <li><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 20 4.5 12.5C-.5 7.5 6 1 11 6l1 1 1-1c5-5 11.5 1.5 6.5 6.5Z" /><path d="M5 12h4l1.5-3 3 6 1.5-3h4" /></svg>健康记录</li>
                <li><svg aria-hidden="true" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4m10-4v4M3 10h18m-13 5 2.5 2.5L16 12" /></svg>日程待办</li>
              </ul>
            </div>
          </figure>
          <p className="fh-control">全家的待办排进一张表。谁来办、哪天办、还剩几件，一眼有数，生活也多一分掌控感。</p>
          <a className="button button-dark fh-cta" href="/#apps">看看护护旗下 App</a>
        </div>
        <TaskSheet />
      </section>

      <section className="fh-history container" aria-labelledby="fh-history-title">
        <header className="fh-story-heading">
          <h2 id="fh-history-title">一本护照，用了五年。</h2>
          <p>女儿的护照只录入一次，后来办的事都有据可查。</p>
        </header>
        <ol className="fh-timeline">
          <li>
            <div className="fh-vignette fh-vignette-passport" aria-hidden="true">
              <div className="fh-passport"><i className="fh-globe" /><b>护照</b></div>
              <div className="fh-record"><span>女儿的护照</span><strong>2028.06</strong><small>有效期至</small></div>
            </div>
            <div className="fh-moment"><span>2023</span><h3>第一次办护照</h3></div>
            <p>把护照收进卡包，记下号码和有效期。</p>
          </li>
          <li>
            <div className="fh-vignette fh-vignette-ticket" aria-hidden="true">
              <div className="fh-ticket"><span>出行资料</span><b>乘机人 · 女儿</b><strong>护照号　•••• 6291</strong></div>
            </div>
            <div className="fh-moment"><span>2025</span><h3>出发前订机票</h3></div>
            <p>填乘机资料时，打开卡包就能找到护照号。</p>
          </li>
          <li>
            <div className="fh-vignette fh-vignette-calendar" aria-hidden="true">
              <div className="fh-calendar"><small>2028 年</small><b>06<span>月</span></b></div>
              <div className="fh-agenda"><span>全家待办总表</span><b>给女儿换护照</b></div>
            </div>
            <div className="fh-moment"><span>2028</span><h3>该换新护照了</h3></div>
            <p>翻到六月的家庭总表，就能看到换证这件事。</p>
          </li>
        </ol>
      </section>
    </>
  );
}
