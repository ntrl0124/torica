export type LinkItem = {
  label: string;
  href: string;
  iconSrc: string;
};

/** 書いた順に表示する */
export const links: LinkItem[] = [
  {
    label: "booth",
    iconSrc: "/images/booth.svg",
    href: "https://torica.booth.pm/",
  },
  {
    label: "note",
    iconSrc: "/images/note.svg",
    href: "https://note.com/torica",
  },
  {
    label: "YouTube",
    iconSrc: "/images/youtube.svg",
    href: "https://www.youtube.com/@inishi--torica",
  },
  {
    label: "twitch",
    iconSrc: "/images/twitch.svg",
    href: "https://www.twitch.tv/sansa_westin",
  },
  {
    label: "X",
    iconSrc: "/images/x-logo.svg",
    href: "https://x.com/torica124nishi",
  },
  {
    label: "mixi2",
    iconSrc: "/images/mixi2-logo.png",
    href: "https://mixi.social/@nishi124",
  },
  {
    label: "GitHub",
    iconSrc: "/images/github-logo.svg",
    href: "https://github.com/ntrl0124",
  }
];

export const contactHref =
  "https://docs.google.com/forms/d/e/1FAIpQLSdAoy4olZagnI9I0J-mCdsNf5cBNG5Aoag4iLjiczlJAc114w/viewform?usp=publish-editor";

export const supportHref = "https://ofuse.me/torica124nishi";

export const noteFeedUrl = "https://note.com/torica/rss";
