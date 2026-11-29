import { useEffect, useRef, useState } from "react";
import PickupIllustration from "./PickupIllustration";
import "./family-rhythm.css";

type Beat = {
  phase: "pickup" | "record" | "match" | "suggest";
  week: number;
  records: number;
  duration: number;
};

const days = ["07", "14", "21", "28"];
const beats: Beat[] = [1, 2, 3].flatMap((week): Beat[] => [
  { phase: "pickup", week, records: week - 1, duration: 1850 },
  { phase: "record", week, records: week, duration: 1150 },
]);
beats.push(
  { phase: "match", week: 3, records: 3, duration: 2900 },
  { phase: "suggest", week: 4, records: 3, duration: 7100 },
);
const suggestion = beats.length - 1;
const diary = ["爸爸到幼儿园接女儿。", "一周后，爸爸又准时到了。", "这个周三，还是爸爸来接。"];

function Check({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="m3.3 8.2 3.1 3.1 6.4-6.7" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export default function FamilyRhythm() {
  const journal = useRef<HTMLElement>(null);
  const [environment, setEnvironment] = useState({ visible: false, reduced: true });
  const [index, setIndex] = useState<number | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const [keyboardFocus, setKeyboardFocus] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const clock = useRef({ key: "", left: 0 });
  const beat = beats[environment.reduced || index === null || confirmed ? suggestion : index];
  const phase = confirmed ? "confirmed" : beat.phase;
  const matched = beat.phase === "match" || beat.phase === "suggest";
  const canConfirm = beat.phase === "suggest";
  const playing = environment.visible && !environment.reduced && !keyboardFocus && index !== null;
  const day = days[beat.week - 1];

  useEffect(() => {
    const node = journal.current;
    if (!node) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let onScreen = typeof IntersectionObserver === "undefined";
    const update = () => {
      const reduced = preference.matches;
      const visible = onScreen && !document.hidden;
      setEnvironment(previous => previous.reduced === reduced && previous.visible === visible ? previous : { visible, reduced });
      if (reduced) setIndex(null);
      else if (visible) setIndex(current => current ?? 0);
    };
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(entries => {
      onScreen = (entries[0]?.intersectionRatio ?? 0) >= .25;
      update();
    }, { threshold: .25 });
    observer?.observe(node);
    document.addEventListener("visibilitychange", update);
    preference.addEventListener("change", update);
    update();
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", update);
      preference.removeEventListener("change", update);
    };
  }, []);

  useEffect(() => {
    if (index === null) return;
    const key = confirmed ? "confirmed" : String(index);
    if (clock.current.key !== key) clock.current = { key, left: confirmed ? 8500 : beat.duration };
    if (!playing) return;
    const timer = clock.current;
    const started = performance.now();
    const timeout = window.setTimeout(() => {
      if (confirmed) setConfirmed(false);
      setAnnouncement("");
      setIndex((index + 1) % beats.length);
    }, timer.left);
    return () => {
      window.clearTimeout(timeout);
      timer.left = Math.max(0, timer.left - (performance.now() - started));
    };
  }, [beat.duration, confirmed, index, playing]);

  function changePlan() {
    setIndex(suggestion);
    setConfirmed(!confirmed);
    setAnnouncement(confirmed ? "已撤销，建议仍可确认。" : "已加入示例日程，4 月 28 日 17:30，爸爸接园。");
  }

  return (
    <figure className="rhythm-journal" ref={journal} aria-label="四个周三的接园手记，家庭节奏演示"
      data-week={beat.week} data-records={beat.records} data-phase={phase}
      data-motion={environment.reduced || index === null ? "static" : playing ? "running" : "paused"}>
      <div className="rhythm-landscape">
        <header className="rhythm-scene-header">
          <div className="rhythm-date" aria-label={`4 月 ${Number(day)} 日，周三`}>
            <span aria-hidden="true">四月</span>
            <b key={day} aria-hidden="true">{day}</b>
          </div>
          <div className="rhythm-scene-heading">
            <small>周三 · 幼儿园</small>
            <strong>{canConfirm ? "下周的接园安排" : "放学了，爸爸来接"}</strong>
          </div>
          <time className="rhythm-time" dateTime="17:30"><svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="7.1"/><path d="M10 5.6v4.6l3.2 1.9"/></svg>17:30</time>
        </header>
        <div className="rhythm-picture" aria-hidden="true"><PickupIllustration week={beat.week} matched={matched} planned={confirmed} /></div>
      </div>

      <div className="rhythm-diary">
        <div className="rhythm-ledger-heading"><strong>四月接园手记</strong><span>{matched ? "连续三个周三" : `已记录 ${beat.records} 次`}</span></div>
        <ol className="rhythm-records" aria-label="三周的接园记录" data-matched={matched}>
          {days.slice(0, 3).map((recordDay, slot) => (
            <li key={recordDay} className="rhythm-record" data-filled={slot < beat.records} aria-hidden={slot >= beat.records}>
              <div className="rhythm-record-ink">
                <div className="rhythm-record-date"><time dateTime={`2027-04-${recordDay}`}>04<span>.</span>{recordDay}</time><Check /></div>
                <strong>爸爸接园</strong><small>周三 · 17:30</small>
              </div>
            </li>
          ))}
        </ol>
        <div className="rhythm-note" data-suggestion={canConfirm}>
          <span className="rhythm-note-mark" aria-hidden="true">{canConfirm ? (confirmed ? <Check /> : <svg viewBox="0 0 24 24"><path d="M5.5 16.7 14.7 7.5l2.9 2.9-9.2 9.2-4 .9 1.1-3.8Zm10.8-10.8 1.2-1.2a1.45 1.45 0 0 1 2 0l.9.9a1.45 1.45 0 0 1 0 2l-1.2 1.2"/></svg>) : <svg viewBox="0 0 24 24"><path d="M4 5.3c3.2-.9 5.9-.3 8 1.2 2.1-1.5 4.8-2.1 8-1.2v13c-3.3-.8-5.9-.2-8 1.2-2.1-1.4-4.7-2-8-1.2v-13Zm8 1.3v12.7"/></svg>}</span>
          <div className="rhythm-note-copy" key={confirmed ? "confirmed" : canConfirm ? "suggest" : matched ? "match" : beat.week}>
            <small>{confirmed ? "已加入示例日程" : canConfirm ? "护护为下周预填" : matched ? "护护发现了规律" : "这一天"}</small>
            <strong>{canConfirm ? "4 月 28 日 · 17:30 爸爸接园" : matched ? "每周三 17:30，爸爸接园。" : diary[beat.week - 1]}</strong>
          </div>
          {canConfirm && <button type="button" className="rhythm-action" onClick={changePlan}
            onFocus={event => setKeyboardFocus(event.target.matches(":focus-visible"))} onBlur={() => setKeyboardFocus(false)}>
            {confirmed ? "撤销安排" : "确认安排"}
          </button>}
        </div>
      </div>
      <span role="status" className="rhythm-sr">{announcement}</span>
    </figure>
  );
}
