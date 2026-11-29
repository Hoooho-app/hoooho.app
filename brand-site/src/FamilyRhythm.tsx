import { useEffect, useRef, useState } from "react";
import FeedingScene from "./FeedingScene";
import MealsScene from "./MealsScene";
import BudgetScene from "./BudgetScene";
import "./family-rhythm.css";

const topics = [
  { id: "feeding", title: "喂养与就诊", Component: FeedingScene },
  { id: "meals", title: "过敏与餐食", Component: MealsScene },
  { id: "budget", title: "餐食与预算", Component: BudgetScene },
] as const;

// The middle two beats change one band at a time; both complete groups get a reading hold.
const beatLengths = [4700, 2350, 2350, 6400];

export default function FamilyRhythm() {
  const surface = useRef<HTMLElement>(null);
  const [results, setResults] = useState<number>(topics.length);
  const [reduced, setReduced] = useState(true);
  const [visible, setVisible] = useState(false);
  const [keyboardFocus, setKeyboardFocus] = useState(false);
  const clock = useRef({ beat: -1, remaining: 0 });
  const playing = visible && !reduced && !keyboardFocus;

  useEffect(() => {
    const node = surface.current;
    if (!node) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let inView = typeof IntersectionObserver === "undefined";
    function updateVisibility() {
      setVisible(inView && !document.hidden);
    }
    function updateMotion() {
      setReduced(preference.matches);
      setResults(preference.matches ? topics.length : 0);
    }
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= .08;
      updateVisibility();
    }, { threshold: .08 });
    observer?.observe(node);
    document.addEventListener("visibilitychange", updateVisibility);
    preference.addEventListener("change", updateMotion);
    updateMotion();
    updateVisibility();
    return () => {
      observer?.disconnect();
      preference.removeEventListener("change", updateMotion);
      document.removeEventListener("visibilitychange", updateVisibility);
    };
  }, []);

  useEffect(() => {
    if (clock.current.beat !== results) clock.current = { beat: results, remaining: beatLengths[results] };
    if (!playing) return;
    const current = clock.current;
    const start = performance.now();
    const timeout = window.setTimeout(() => setResults(value => (value + 1) % beatLengths.length), current.remaining);
    return () => {
      window.clearTimeout(timeout);
      current.remaining = Math.max(0, current.remaining - (performance.now() - start));
    };
  }, [results, playing]);

  return (
    <figure className="care-stack" ref={surface} aria-label="同一个家庭的日常记录和安排"
      data-motion={reduced ? "static" : playing ? "running" : "paused"}
      onFocusCapture={event => setKeyboardFocus(event.target.matches(":focus-visible"))}
      onBlurCapture={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setKeyboardFocus(false);
      }}>
      {topics.map(({ id, title, Component }, index) => {
        const isResult = index < results;
        return (
          <section className="care-band" key={id} data-topic={id} data-side={isResult ? "result" : "record"}
            aria-labelledby={`care-topic-${id}`}>
            <div className="care-band-label"><h3 id={`care-topic-${id}`}>{title}</h3></div>
            <div className="care-band-body">
              {[false, true].map(result => {
                const active = isResult === result;
                return <div className="care-face-layer" key={String(result)} data-active={active}
                  aria-hidden={!active} {...(active ? {} : { inert: "" })}>
                  <Component result={result} />
                </div>;
              })}
            </div>
          </section>
        );
      })}
    </figure>
  );
}
