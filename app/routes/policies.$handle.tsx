import { Link } from "react-router";

import { POLICIES } from "~/lib/policies";
import { formatPageTitle, getShopNameFromRootMatch } from "~/lib/storefront-shop";

import type { Route } from "./+types/policies.$handle";

export function loader({ params }: Route.LoaderArgs) {
  const policy = POLICIES.find((item) => item.handle === params.handle);
  if (!policy) throw new Response("Not Found", { status: 404 });
  return { policy };
}

export function meta({ matches, loaderData }: Route.MetaArgs) {
  const shopName = getShopNameFromRootMatch(matches[0]);
  return [
    { title: formatPageTitle(loaderData?.policy.title ?? "Client care", shopName) },
    { name: "description", content: loaderData?.policy.intro ?? "" },
  ];
}

const slug = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

function CareIcon({ name }: { name: string }) {
  const paths: Record<string, string> = {
    gift: "M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-1.5-3-5-3-5-1s3 1 5 1c2 0 5 1 5-1s-3.5-2-5 1",
    clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2",
    pin: "M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11zM12 7.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z",
    return: "M9 7H4V2M4.5 7A8.5 8.5 0 1 1 3.5 13",
    shield: "M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6zM8.5 12l2.5 2.5 4.5-5",
    card: "M3 6h18v12H3zM3 10h18M7 15h4",
    lock: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
    mail: "M3 6h18v12H3zM3 6l9 7 9-7",
  };
  return (
    <svg viewBox="0 0 24 24" className="care-icon" aria-hidden="true">
      <path d={paths[name] ?? paths.shield} pathLength={1} />
    </svg>
  );
}

export default function PolicyPage({ loaderData }: Route.ComponentProps) {
  const { policy } = loaderData;
  return (
    <main id="main-content" tabIndex={-1} className="care flex-1">
      <header className="care-hero" data-reveal>
        <p className="caps text-accent">Client care</p>
        <h1 className="care-title">{policy.title}</h1>
        <p className="care-intro">{policy.intro}</p>
      </header>

      <ul role="list" className="care-highlights">
        {policy.highlights.map((item, index) => (
          <li key={item.label} className="care-highlight" data-reveal style={{ transitionDelay: `${index * 120}ms` }}>
            <CareIcon name={item.icon} />
            <p className="care-figure">{item.figure}</p>
            <p className="care-label">{item.label}</p>
          </li>
        ))}
      </ul>

      <div className="care-body">
        <aside className="care-aside">
          <nav aria-label="Client care" className="care-nav">
            <p className="caps text-on-surface-secondary">Client care</p>
            {POLICIES.map((item) => (
              <Link
                key={item.handle}
                to={`/policies/${item.handle}`}
                aria-current={item.handle === policy.handle ? "page" : undefined}
                prefetch="intent"
              >
                {item.title}
              </Link>
            ))}
          </nav>
          <nav aria-label="On this page" className="care-toc">
            <p className="caps text-on-surface-secondary">On this page</p>
            {policy.sections.map((section) => (
              <a key={section.heading} href={`#${slug(section.heading)}`}>
                {section.heading}
              </a>
            ))}
          </nav>
        </aside>

        <article className="care-article">
          {policy.sections.map((section) => (
            <section key={section.heading} id={slug(section.heading)} className="care-section" data-reveal>
              <h2>{section.heading}</h2>
              {section.blocks.map((block, index) =>
                Array.isArray(block) ? (
                  <ul
                    key={index}
                    role="list"
                    className={section.heading === "Mailing address" ? "care-address" : "care-list"}
                  >
                    {block.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                ) : (
                  <p key={index}>{block}</p>
                ),
              )}
            </section>
          ))}

          <aside className="care-contact" data-reveal>
            <p className="caps text-accent">We are here</p>
            <p className="care-contact-line">Still have a question? Write to us and we will gladly help.</p>
            <a className="btn btn-ivory" href="mailto:hello@ellavoir.com">
              hello@ellavoir.com
            </a>
          </aside>
        </article>
      </div>
    </main>
  );
}
