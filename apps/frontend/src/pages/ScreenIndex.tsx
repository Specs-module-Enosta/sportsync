import { Link } from "react-router-dom";
import { routeGroups } from "./registry";

export default function ScreenIndex() {
  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-8 px-8 py-10 mobile:px-4">
      <header className="flex flex-col gap-1">
        <h1 className="text-heading-2 font-heading-2 text-default-font">Danh sách màn hình</h1>
        <p className="text-body font-body text-subtext-color">
          Tất cả màn hình được chuyển từ thiết kế Subframe.
        </p>
      </header>
      {routeGroups.map((group) => (
        <section key={group.id} className="flex flex-col gap-3">
          <h2 className="text-heading-3 font-heading-3 text-default-font">
            {group.title} <span className="text-caption text-subtext-color">({group.routes.length})</span>
          </h2>
          <ul className="grid grid-cols-3 gap-2 mobile:grid-cols-1">
            {group.routes.map((r) => (
              <li key={r.path}>
                <Link
                  to={r.path}
                  className="flex flex-col rounded-md border border-solid border-neutral-border bg-white px-4 py-3 hover:border-brand-600 focus-visible:outline-2 focus-visible:outline-brand-600"
                >
                  <span className="text-body-bold font-body-bold text-default-font">{r.title}</span>
                  <span className="text-caption text-subtext-color">{r.path}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
