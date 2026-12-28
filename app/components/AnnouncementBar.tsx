import type { ReactElement } from "react";

interface Announcement {
  content: ReactElement;
}

// Add announcements as JSX elements here.
const ANNOUNCEMENTS: Announcement[] = [
  {
    content: (
      <>
        Free tracked shipping on orders over $50
        <span className="hidden sm:inline"> · Delivered in 5–10 business days</span>
      </>
    ),
  },
];

export function AnnouncementBar() {
  if (ANNOUNCEMENTS.length === 0) return null;

  return (
    <div
      role="region"
      aria-label="Announcement"
      className="bg-espresso px-margin py-2 text-center"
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
  return <li className="text-champagne text-sm wrap-anywhere">{content}</li>;
}
