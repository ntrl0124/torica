export type Work = {
  slug: string;
  title: string;
  summary: string;
  tags: string[];
  href: string;
  thumbnailSrc: string;
  previewVideoSrc: string;
};

export const works: Work[] = [
  {
    slug: "haisuke",
    title: "はいすけ",
    summary: "配信者お助けツール。配信スケジュール画像をブラウザで簡単に作成。",
    tags: ["#WebTool", "#Web", "#React", "#v0"],
    href: "https://haisuke.torica.me/",
    thumbnailSrc: "/works/haisuke.png",
    previewVideoSrc: "/works/haisuke.mp4",
  },
  {
    slug: "moppyon-timer",
    title: "もっぴょんタイマー",
    summary: "自分の使い方にあわせたポモドーロタイマーが欲しくて自作。オーバーレイで作業を強制中断＆愛鳥もなかの可愛い鳴き声でお知らせ。",
    tags: ["#DesktopApplication", "#Electron", "#Codex"],
    href: "https://moppyon-timer.torica.me/",
    thumbnailSrc: "/works/moppyon.png",
    previewVideoSrc: "/works/moppyon.mp4",
  },
  {
    slug: "portfolio-2022-2023",
    title: "ポートフォリオ 2022-2023",
    summary: "過去のポートフォリオサイト。",
    tags: ["#Web", "#JavaScript"],
    href: "/old_portfolio/index.html",
    thumbnailSrc: "/works/old.png",
    previewVideoSrc: "/works/old.mp4",
  },
];
