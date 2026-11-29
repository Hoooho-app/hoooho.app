import { useEffect, useRef, useState } from "react";
import FeedingScene from "./FeedingScene";
import MealsScene from "./MealsScene";
import BudgetScene from "./BudgetScene";
import "./family-rhythm.css";

const scenes = [
  { id: "feeding", title: "喂养与就诊", Component: FeedingScene },
  { id: "meals", title: "过敏与餐食", Component: MealsScene },
  { id: "budget", title: "餐食与预算", Component: BudgetScene },
] as const;

const durations = [3100, 3200, 5300];
const finalStep = durations.length - 1;
const cycleLength = scenes.length * durations.length;

export default function FamilyRhythm() {
  const surface = useRef<HTMLElement>(null);
  const [active, setActive] = useState(finalStep);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [readingAction, setReadingAction] = useState(false);
  const started = useRef(false);
  const clock = useRef({ beat: -1, remaining: 0 });
  const sceneIndex = Math.floor(active / durations.length);
  const step = active % durations.length;
  const { id, Component } = scenes[sceneIndex];
  const running = visible && !reduced && !readingAction;

  useEffect(() => {
    const node = surface.current;
    if (!node) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let inView = typeof IntersectionObserver === "undefined";
    const update = () => {
      const shown = inView && !document.hidden;
      setVisible(shown);
      setReduced(preference.matches);
      if (preference.matches) {
        setActive(value => Math.floor(value / durations.length) * durations.length + finalStep);
      } else if (shown && !started.current) {
        started.current = true;
        setActive(0);
      }
    };
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= .25;
      update();
    }, { threshold: .25 });
    observer?.observe(node);
    preference.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    update();
    return () => {
      observer?.disconnect();
      preference.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  useEffect(() => {
    if (clock.current.beat !== active) clock.current = { beat: active, remaining: durations[step] };
    if (!running) return;
    const current = clock.current;
    const start = performance.now();
    const timeout = window.setTimeout(() => setActive(value => (value + 1) % cycleLength), current.remaining);
    return () => {
      window.clearTimeout(timeout);
      current.remaining = Math.max(0, current.remaining - (performance.now() - start));
    };
  }, [active, running, step]);

  function chooseScene(index: number) {
    started.current = true;
    setReadingAction(false);
    setActive(index * durations.length + (reduced ? finalStep : 0));
  }

  return (
    <figure className="care-stories" ref={surface} aria-label="一家人的喂养、餐食与预算示例"
      data-scene={id} data-step={step} data-motion={reduced ? "static" : running ? "running" : "paused"}>
      <div className="care-switcher" role="group" aria-label="选择生活场景">
        {scenes.map((scene, i) => <button key={scene.id} type="button" aria-pressed={i === sceneIndex}
          onClick={() => chooseScene(i)}>{scene.title}</button>)}
      </div>
      <div key={id} className="care-stage" onFocusCapture={event => setReadingAction(event.target.matches(":focus-visible"))}
        onBlurCapture={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) setReadingAction(false);
        }}>
        <Component step={step} />
      </div>
    </figure>
  );
}
