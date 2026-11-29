import { useEffect, useRef, useState, type CSSProperties } from "react";
import { products } from "./family-apps";
import "./app-bundle-art.css";

// Read the spread from left to right; the middle row leaves space for the folder.
const rows = [
  { y: -26.1, columns: [-27, 0, 27] },
  { y: -1.1, columns: [-34, 34] },
  { y: 20.6, columns: [-32.5, -10.8, 10.8, 32.5] },
];
const positions = rows.flatMap(({ y, columns }, row) => columns.map((x, column) => ({
  "--bundle-x": `${x}cqi`,
  "--bundle-y": `${y}cqi`,
  "--bundle-entry-x": `${x * .09}cqi`,
  "--bundle-tilt": `${[-3, 2, -1, 3][(row + column) % 4]}deg`,
  "--bundle-delay": `${(row + column) * 85}ms`,
} as CSSProperties)));

export default function AppBundleArt() {
  const surface = useRef<HTMLElement>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const node = surface.current;
    if (!node) return;
    let inView = typeof IntersectionObserver === "undefined";
    const update = () => setPlaying(inView && !document.hidden);
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      update();
    });
    observer?.observe(node);
    document.addEventListener("visibilitychange", update);
    update();
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  return (
    <figure className="app-bundle-art" ref={surface} data-playing={playing} aria-label="护护旗下应用收进一个家庭管家的动画">
      <div className="bundle-desk">
        <div className="bundle-folder bundle-back" aria-hidden="true"><i /></div>
        <div className="bundle-folder bundle-inserts" aria-hidden="true"><i /><i /></div>
        <ul className="bundle-collection" aria-label="家庭管家连接的应用">
          {products.map((product, index) => (
            <li className="bundle-tile" data-bundle-app={product.id} aria-label={product.name} key={product.id}
              style={positions[index]}>
              <img src={product.logo} alt="" width="72" height="72" loading="lazy" decoding="async" />
              <span className="bundle-app-name" aria-hidden="true">{product.name}</span>
            </li>
          ))}
        </ul>
        <div className="bundle-folder bundle-pocket" aria-hidden="true">
          <div className="bundle-face">
            <img src="/family-site/make-media/brand-mark.svg" alt="" width="32" height="32" />
            <strong>护护家庭管家</strong>
          </div>
          <span className="bundle-seal"><svg viewBox="0 0 16 16" fill="none">
            <path d="M2.9 8.1q1.6 2 3.5 3.2 3-3.8 6.7-6.7" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          </svg></span>
        </div>
      </div>
      <figcaption>旗下 {products.length} 款 App，含筹备中的产品。</figcaption>
    </figure>
  );
}
