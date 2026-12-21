import { Link } from "react-router-dom";
import "./NotFoundPage.css";

function Pixel404() {
  return (
    <svg
      className="not-found-number"
      viewBox="0 0 20 8"
      shapeRendering="crispEdges"
      role="img"
      aria-label="404"
    >
      <g fill="#26331c" transform="translate(1 1)">
        <path d="M0 0h1v3h4v1H0zm4 0h1v7H4zM8 0h3v1H8zM7 1h1v5H7zm4 0h1v5h-1zM8 6h3v1H8zM14 0h1v3h4v1h-5zm4 0h1v7h-1z" />
      </g>
      <g fill="#c6f36a">
        <path d="M0 0h1v3h4v1H0zm4 0h1v7H4zM8 0h3v1H8zM7 1h1v5H7zm4 0h1v5h-1zM8 6h3v1H8zM14 0h1v3h5v1h-6zm4 0h1v7h-1z" />
      </g>
    </svg>
  );
}

export default function NotFoundPage() {
  return (
    <main className="not-found-page">
      <title>404 技能節點斷線｜Skill Tree</title>
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Silkscreen:wght@400;700&display=swap"
      />
      <div className="not-found-content">
        <div className="not-found-path" aria-hidden="true">
          <span className="not-found-node not-found-node--complete">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="m5 12 4 4L19 6" />
            </svg>
          </span>
          <span className="not-found-path-line not-found-path-line--complete" />
          <span className="not-found-node not-found-node--broken">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M10 13a5 5 0 0 0 7.54.54l2-2a5 5 0 0 0-7.07-7.07l-1.14 1.14M14 11a5 5 0 0 0-7.54-.54l-2 2a5 5 0 0 0 7.07 7.07l1.14-1.14M3 3l18 18" />
            </svg>
          </span>
          <span className="not-found-path-line not-found-path-line--locked" />
          <span className="not-found-node not-found-node--locked">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect x="5" y="10" width="14" height="11" rx="2" />
              <path d="M8 10V7a4 4 0 0 1 8 0v3" />
            </svg>
          </span>
        </div>

        <Pixel404 />
        <span className="not-found-badge">NOT FOUND</span>

        <div className="not-found-copy">
          <h1>找不到這個技能節點</h1>
          <p>這條支線的連結已經失效或尚未解鎖，請返回首頁。</p>
        </div>

        <Link className="not-found-home" to="/skilltree">
          回到首頁
        </Link>
      </div>
    </main>
  );
}
