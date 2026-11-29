import { useEffect, useRef, useState, type CSSProperties } from "react";
import "./app-bundle-art.css";

type BundleProduct = { id: string | number; name: string; image?: string };

// Leave two middle columns free for the open folder.
const positions = [
  { y: -22, columns: [-37, -22, -7.3, 7.3, 22, 37] },
  { y: -7.4, columns: [-37, -22, 22, 37] },
  { y: 7.4, columns: [-37, -22, 22, 37] },
  { y: 22, columns: [-37, -22, -7.3, 7.3, 22, 37] },
].flatMap(({ y, columns }, row) => columns.map((x, column) => ({
  "--bundle-x": `${x}cqi`,
  "--bundle-y": `${y}cqi`,
  "--bundle-entry-x": `${x * .09}cqi`,
  "--bundle-tilt": `${[-3, 2, -1, 3][(row + column) % 4]}deg`,
  "--bundle-delay": `${(row + column) * 70}ms`,
} as CSSProperties)));

function ProductMark({ product }: { product: BundleProduct }) {
  if (product.image || typeof product.id === "number") {
    return <img src={product.image ?? `/family-site/project-art/idea-${product.id}.webp`}
      alt="" width="64" height="64" loading="lazy" decoding="async" />;
  }
  if (product.id === "moments") {
    return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 9c-7-11-15 1-5 4-12 5-1 14 4 5 3 11 15 3 7-4 11-3 3-15-6-5Z" />
      <circle cx="12" cy="13" r="2.5" />
    </svg>;
  }
  return <span>{product.name.slice(0, 1)}</span>;
}

export default function AppBundleArt({ products }: { products: readonly BundleProduct[] }) {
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
              style={positions[index % positions.length]}>
              <ProductMark product={product} />
            </li>
          ))}
        </ul>
        <div className="bundle-folder bundle-pocket" aria-hidden="true">
          <div className="bundle-face">
            <img src="/family-site/make-media/brand-mark.svg" alt="" width="32" height="32" />
            <strong>护护家庭管家</strong>
          </div>
          <span className="bundle-seal"><svg viewBox="0 0 16 16" fill="none">
            <path d="m3.1 8.1 3.2 3.1 6.6-6.3" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          </svg></span>
        </div>
      </div>
      <figcaption>旗下 {products.length} 款 App，含筹备中的产品。</figcaption>
    </figure>
  );
}
