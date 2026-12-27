export type LinkItem = {
  label: string;
  href: string;
  /** 省略すると、名前を文字で表示する */
  iconSrc?: string;
  tone?: "dark";
};

/** 書いた順に表示する */
export const links: LinkItem[] = [
  { label: "GitHub", href: "https://github.com/ntrl0124", iconSrc: "/images/github-logo.svg" },
  { label: "booth", href: "https://torica.booth.pm/" },
  { label: "note", href: "https://note.com/torica" },
  { label: "YouTube", href: "https://www.youtube.com/@inishi--torica" },
  { label: "X", href: "https://x.com/torica124nishi", iconSrc: "/images/x-logo.svg", tone: "dark" },
  { label: "mixi2", href: "https://mixi.social/@nishi124", iconSrc: "/images/mixi2-logo.png" },
];

/** GoogleフォームのURL。公開前に必ず設定する（空の間、ボタンは表示されるが押しても移動しない） */
export const contactHref = "";

export const supportHref = "https://ofuse.me/torica124nishi";

export const noteFeedUrl = "https://note.com/torica/rss";
