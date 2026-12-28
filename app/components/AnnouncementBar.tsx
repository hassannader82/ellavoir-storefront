import type { ReactElement } from "react";

interface Announcement {
  content: ReactElement;
}

// Add announcements as JSX elements here.
const ANNOUNCEMENTS: Announcement[] = [
  { content: <>Complimentary tracked shipping on orders over $50</> },
];

export function AnnouncementBar() {
  if (ANNOUNCEMENTS.length === 0) return null;

  return (
    <div
      role="region"
      aria-label="Announcement"
      className="bg-espresso px-margin py-2.5 text-center"
    >
      <ul role="list">
        {ANNOUNCEMENTS.map((announcement, index) => (
          <AnnouncementBarItem key={index} {...announcement} />
        ))}
      </ul>
    </div>
  );
}

function AnnouncementBarItem({ content }: Announcement) {
  return <li className="text-champagne text-[0.68rem] tracking-[0.24em] uppercase wrap-anywhere">{content}</li>;
}
