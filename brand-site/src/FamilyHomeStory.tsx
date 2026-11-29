import { useCallback, useEffect, useRef, useState } from "react";
import "./family-home-story.css";

const tasks = [
  { id: "passport", source: "护护证件卡包", sheet: "证件有效期", day: 26, name: "女儿护照换证", owner: "妈妈" },
  { id: "visit", source: "护护记录", sheet: "复诊安排", day: 12, name: "带女儿去复诊", owner: "爸爸" },
  { id: "school", source: "家庭日程", sheet: "接送安排", day: 18, name: "去幼儿园接女儿", owner: "爸爸" },
];
const byDate = [...tasks].sort((a, b) => a.day - b.day);

function TaskMap() {
  const diagram = useRef<HTMLDivElement>(null);
  const animations = useRef<Animation[]>([]);
  const [done, setDone] = useState<string[]>([]);
  const next = byDate.find(task => !done.includes(task.id));

  const stop = useCallback(() => {
    animations.current.forEach(animation => animation.cancel());
    animations.current = [];
  }, []);

  const play = useCallback(() => {
    stop();
    const board = diagram.current;
    if (!board || !board.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const bounds = board.getBoundingClientRect();

    // Use the rendered rows as endpoints so the same transfer works top-down on a phone.
    tasks.forEach((task, i) => {
      const source = board.querySelector<HTMLElement>(`[data-source="${task.id}"]`);
      const target = board.querySelector<HTMLElement>(`[data-target="${task.id}"]`);
      const slip = board.querySelector<HTMLElement>(`[data-slip="${task.id}"]`);
      if (!source || !target || !slip) return;
      const position = (element: HTMLElement) => {
        const rect = element.getBoundingClientRect();
        const x = rect.left - bounds.left + (rect.width - slip.offsetWidth) / 2;
        const y = rect.top - bounds.top + (rect.height - slip.offsetHeight) / 2;
        return `translate(${x}px, ${y}px)`;
      };
      const from = position(source);
      const to = position(target);
      const delay = 180 + i * 670;
      const travel = 1060;
      animations.current.push(
        slip.animate([
          { transform: from + " scale(.90)", opacity: 0 },
          { transform: from, opacity: 1, offset: .15 },
          { transform: to, opacity: 1, offset: .85 },
          { transform: to + " scale(.94)", opacity: 0 },
        ], { delay, duration: travel, easing: "ease-in-out" }),
        target.animate([
          { opacity: .18 }, { opacity: .18, offset: .78 }, { opacity: 1 },
        ], { delay, duration: travel, fill: "backwards" }),
      );
    });
  }, [stop]);

  useEffect(() => {
    const board = diagram.current;
    if (!board || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.intersectionRatio >= .45)) {
        observer.disconnect();
        play();
      }
    }, { threshold: .45 });
    observer.observe(board);
    window.addEventListener("resize", stop);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", stop);
      stop();
    };
  }, [play, stop]);

  return (
    <figure className="manager-merge">
      <figcaption className="manager-figure-top">
        <span>跨 App 汇总示例</span>
        <button type="button" className="manager-replay" onClick={play}>
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 8a6 6 0 1 1 .4 5M4 3v5h5" /></svg>
          重播汇总
        </button>
      </figcaption>
      <div className="merge-board" ref={diagram}>
        <ul className="merge-inputs" aria-label="三个来源">
          {tasks.map(task => (
            <li className="merge-source" data-kind={task.id} key={task.id}>
              <strong>{task.source}</strong>
              <small>{task.sheet}</small>
              <span className="merge-entry" data-source={task.id}>6/{task.day} <span>{task.name}</span></span>
            </li>
          ))}
        </ul>
        <div className="merge-ledger">
          <div className="ledger-heading"><strong>全家待办总表</strong><span>6 月</span></div>
          <ul aria-label="按日期排列的全家待办">
            {byDate.map(task => {
              const checked = done.includes(task.id);
              return (
                <li data-target={task.id} data-kind={task.id} key={task.id}>
                  <label className="ledger-task">
                    <input type="checkbox" checked={checked} onChange={() => setDone(previous => (
                      previous.includes(task.id) ? previous.filter(id => id !== task.id) : [...previous, task.id]
                    ))} />
                    <span>
                      <small>6 月 {task.day} 日 · {task.owner}</small>
                      <b>{task.name}</b>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
          <p className="ledger-next" role="status">{next ? `下一件：${next.name}` : "六月的事，都办好了。"}</p>
        </div>
        {tasks.map(task => (
          <span className="merge-slip" data-kind={task.id} data-slip={task.id} aria-hidden="true" key={task.id}>
            6/{task.day} · {task.name}
          </span>
        ))}
      </div>
    </figure>
  );
}

function RoutineExample() {
  const [confirmed, setConfirmed] = useState(false);
  return (
    <figure className="routine-paper">
      <figcaption className="routine-caption"><strong>四月的接园记录</strong><span>规律分析示例</span></figcaption>
      <ol className="routine-weeks">
        {["07", "14", "21"].map(day => (
          <li key={day}>
            <span>周三</span>
            <time dateTime={`2027-04-${day}`}>{day}</time>
            <small>17:30</small>
            <b>爸爸接园</b>
          </li>
        ))}
      </ol>
      <p className="routine-finding">连续三周，都是爸爸在周三傍晚接园。</p>
      <div className="routine-suggestion">
        <div aria-live="polite">
          <small>{confirmed ? "已加入示例日程" : "为下周预填"}</small>
          <strong>4 月 28 日 · 17:30 爸爸接园</strong>
        </div>
        <button type="button" onClick={() => setConfirmed(value => !value)}>{confirmed ? "撤销" : "确认安排"}</button>
      </div>
    </figure>
  );
}

type ListedApp = { name: string; category: string };
type StoryProps = { products: readonly ListedApp[]; onSelectCategory: (category?: string) => void };

export default function FamilyHomeStory({ products, onSelectCategory }: StoryProps) {
  const groups = [...new Set(products.map(product => product.category))];
  return (
    <div className="manager-stories container">
      <section className="manager-banner manager-overview" aria-labelledby="manager-overview-title">
        <div className="manager-copy">
          <h2 id="manager-overview-title">一张总表，<br />生活更有掌控感。</h2>
          <p>卡包里快到期的护照、记录里的复诊安排、日历里的接送，都按日期汇到这里。哪天办、谁来办，一张表就清楚。</p>
        </div>
        <TaskMap />
      </section>

      <section className="manager-banner manager-memory" aria-labelledby="manager-memory-title">
        <div className="manager-copy">
          <h2 id="manager-memory-title">用得越久，<br />越懂你家的节奏。</h2>
          <p>接送、作息、出行，一天天连成你家的生活轨迹。连着三个周三都是爸爸接园，到了第四周，管家先填好时间和人选，你确认一下就行。</p>
        </div>
        <RoutineExample />
      </section>

      <section className="manager-banner manager-membership" aria-labelledby="manager-membership-title">
        <div className="manager-copy">
          <h2 id="manager-membership-title"><span className="manager-price"><small>¥</small>8.8<em> / 月</em></span><span>管全家的大小事。</span></h2>
          <p>一份家庭月费，打通护护旗下所有 App。家人在各自需要的 App 里记，回到同一个家庭管家就能一起看。</p>
          <a className="manager-directory-link" href="#apps" onClick={() => onSelectCategory()}>查看旗下全部 App</a>
        </div>
        <div className="membership-map">
          <div className="membership-hub">
            <img src="/family-site/make-media/brand-mark.svg" alt="" width="37" height="37" />
            <div><strong>护护家庭管家</strong><span>一个家庭 · 一份月费</span></div>
          </div>
          <ul className="membership-groups" aria-label="家庭管家连接的 App 类别">
            {groups.map(category => {
              const apps = products.filter(product => product.category === category);
              return (
                <li key={category}>
                  <a href="#apps" onClick={() => onSelectCategory(category)} aria-label={`查看${category}的 ${apps.length} 款 App`}>
                    <strong>{category}</strong>
                    <span>{apps[0].name}{apps.length > 1 && ` 等 ${apps.length} 款`}</span>
                  </a>
                </li>
              );
            })}
          </ul>
          <p className="membership-note">共 {products.length} 款，含筹备中的产品。点选类别查看进展。</p>
        </div>
      </section>
    </div>
  );
}
