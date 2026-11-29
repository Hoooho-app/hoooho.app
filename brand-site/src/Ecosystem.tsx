import { products } from "./family-apps";
import "./ecosystem.css";

export default function Ecosystem() {
  return (
    <div className="container ecosystem-directory" id="ecosystem">
      <details className="ecosystem-disclosure">
        <summary>
          <span>家庭 App 功能清单</span>
          <span className="ecosystem-mark" aria-hidden="true" />
        </summary>
        <ul className="ecosystem-apps">
          {products.map(app => (
            <li key={app.id}>
              <img src={app.logo} alt="" width="36" height="36" loading="lazy" />
              <div>
                {app.href ? <a href={app.href}>{app.name}</a> : <strong>{app.name}</strong>}
                <p>{app.description}</p>
              </div>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
