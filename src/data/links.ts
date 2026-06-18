export type LinkItem = {
  platform: "github" | "x" | "mixi2";
  label: string;
  href: string;
  iconSrc: string;
  linkClassName?: string;
  iconClassName?: string;
};

export const links: LinkItem[] = [
  {
    platform: "github",
    label: "GitHub",
    href: "https://github.com/ntrl0124",
    iconSrc: "/images/github-logo.svg",
    linkClassName: "social-link--github",
    iconClassName: "social-icon__image--github",
  },
  {
    platform: "x",
    label: "X",
    href: "https://x.com/torica124nishi",
    iconSrc: "/images/x-logo.svg",
    linkClassName: "social-link--x",
    iconClassName: "social-icon__image--x",
  },
  {
    platform: "mixi2",
    label: "mixi2",
    href: "https://mixi.social/@nishi124",
    iconSrc: "/images/mixi2-logo.png",
    linkClassName: "social-link--mixi2",
    iconClassName: "social-icon__image--mixi2",
  },
];
