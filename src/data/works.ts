export type Genre = "app" | "web" | "lyrics" | "video" | "graphic";

export type WorkVideo = {
  src: string;
  orientation: "portrait" | "landscape";
};

export type WorkExtraLink = {
  label: string;
  href: string;
  /** false の間は、開発サーバーでだけ表示する */
  published: boolean;
};

export type Work = {
  slug: string;
  title: string;
  genres: Genre[];
  kind: string;
  summary: string;
  /** 選ばれたときの背景色 */
  color: string;
  /** 背景色の上の文字。light は白、dark は黒 */
  textColor: "light" | "dark";
  imageSrc: string;
  /** 紹介ムービー。キャプチャより優先して流す */
  movie?: WorkVideo;
  /** 画面のキャプチャ。紹介ムービーがないときに流す */
  capture?: WorkVideo;
  href: string;
  /** false の間は、開発サーバーでだけ表示する */
  published: boolean;
  extraLink?: WorkExtraLink;
  /** true なら、noteの新着より下に並べる */
  minor?: boolean;
};

/** 書いた順に表示する */
export const works: Work[] = [
  {
    slug: "haisuke",
    title: "はいすけ",
    genres: ["web"],
    kind: "Webツール",
    summary: "配信スケジュールの画像をサクッとブラウザで作成",
    color: "#5C5F97",
    textColor: "light",
    imageSrc: "/works/haisuke.png",
    movie: { src: "/works/haisuke-movie.mp4", orientation: "portrait" },
    capture: { src: "/works/haisuke.mp4", orientation: "landscape" },
    href: "https://haisuke.torica.me/",
    published: true,
  },
  {
    slug: "fukuyomi",
    title: "ふくよみクローゼット",
    genres: ["app"],
    kind: "iPhoneアプリ",
    summary: "あの日と同じ気温の服がわかる記録アプリ",
    color: "#1876A8",
    textColor: "light",
    imageSrc: "/works/fukuyomi.jpg",
    movie: { src: "/works/fukuyomi-movie.mp4", orientation: "portrait" },
    href: "https://app.torica.me/fukuyomi/",
    published: true,
  },
  {
    slug: "tsuibami",
    title: "ついばみルーティン",
    genres: ["app"],
    kind: "iPhoneアプリ",
    summary: "調子に合わせて、毎日の支度をひとつずつ",
    color: "#4F7A4A",
    textColor: "light",
    imageSrc: "/works/tsuibami.jpg",
    movie: { src: "/works/tsuibami-movie.mp4", orientation: "portrait" },
    href: "https://app.torica.me/tsuibami/",
    published: true,
  },
  {
    slug: "rokumeirock",
    title: "ロクメイロック",
    genres: ["video", "lyrics" ],
    kind: "作詞・MV制作",
    summary: "池崎エリィ オリジナルソング",
    color: "#F6CF2E",
    textColor: "dark",
    imageSrc: "/works/rokumeirock.webp",
    movie: { src: "/works/rokumeirock-movie.mp4", orientation: "landscape" },
    href: "https://www.youtube.com/watch?v=AGIX0W1o6y4",
    published: true,
  },
  {
    slug: "voyager",
    title: "Voyager",
    genres: ["lyrics"],
    kind: "作詞",
    summary: "ヴォイドレウァール オリジナルソング",
    color: "#0E6F73",
    textColor: "light",
    imageSrc: "https://i.ytimg.com/vi/F05YN-Urjk4/maxresdefault.jpg",
    href: "https://www.youtube.com/watch?v=F05YN-Urjk4",
    published: false,
  },
  {
    slug: "umi-to-yutori-to",
    title: "うみとゆとりと",
    genres: ["lyrics", "graphic"],
    kind: "作詞・作字",
    summary: "碧海ゆとり オリジナルソング",
    color: "#45CBDD",
    textColor: "dark",
    imageSrc: "https://i.ytimg.com/vi/2KhFIs2i5C4/maxresdefault.jpg",
    href: "https://www.youtube.com/watch?v=2KhFIs2i5C4",
    published: false,
    extraLink: {
      label: "オリジナル版",
      href: "https://www.youtube.com/watch?v=1XzOGYO4LwA",
      published: false,
    },
  },
  {
    slug: "moppyon-timer",
    title: "もっぴょんタイマー",
    genres: ["app"],
    kind: "Mac/Win アプリ",
    summary: "文鳥もなかの鳴き声で、休憩を知らせるタイマー",
    color: "#B93263",
    textColor: "light",
    imageSrc: "/works/moppyon.png",
    capture: { src: "/works/moppyon.mp4", orientation: "landscape" },
    href: "https://moppyon-timer.torica.me/",
    published: true,
    minor: true,
  },
  {
    slug: "twipip",
    title: "TwiPiP",
    genres: ["web"],
    kind: "Chromeブラウザ拡張",
    summary: "Twitchの配信を小窓で",
    color: "#7A3BEB",
    textColor: "light",
    imageSrc: "/works/twipip.png",
    href: "https://chromewebstore.google.com/detail/twipip/ajpfniobijokjiehohenlfanjcnklbjp",
    published: true,
    minor: true,
  },
  {
    slug: "portfolio-2022-2023",
    title: "ポートフォリオ 2022-2023",
    genres: ["web"],
    kind: "Webサイト",
    summary: "ひとつ前のポートフォリオ",
    color: "#2F4A8A",
    textColor: "light",
    imageSrc: "/works/old.png",
    capture: { src: "/works/old.mp4", orientation: "landscape" },
    href: "/old_portfolio/index.html",
    published: true,
    minor: true,
  },
];
