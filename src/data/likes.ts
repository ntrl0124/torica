export type LikeItem = {
  id: string;
  title: string;
  description: string;
  imageSrc: string;
  tileImageStyle: string;
  modalImageStyle: string;
};

export const likes: LikeItem[] = [
  {
    id: "buncho",
    title: "文鳥",
    description:
      "白文鳥の「もなか」を飼ってます。握り文鳥でべったりです。",
    imageSrc: "/images/likes-buncho.svg",
    tileImageStyle: "width: 110%; left: 8%; top: 10%;",
    modalImageStyle: "width: 24%; left: 2%; top: -35%; transform: rotate(-10deg);",
  },
  {
    id: "penguin",
    title: "ペンギン",
    description:
      "大きいお腹とよちよち歩きがたまりません。",
    imageSrc: "/images/likes-penguin.svg",
    tileImageStyle: "width: 180%; left: -30%; top: 5%;",
    modalImageStyle: "width: 34%; left: -4%; top: -16%; transform: rotate(8deg);",
  },
  {
    id: "rollbahn",
    title: "Rollbahn",
    description:
      "限定の表紙デザインがかわいくて、ついつい買い足してしまいます。",
    imageSrc: "/images/likes-rollbahn.svg",
    tileImageStyle: "width: 220%; left: -15%; top: -10%;",
    modalImageStyle: "width: 45%; right: -6%; bottom: -30%; transform: rotate(2deg);",
  },
  {
    id: "books",
    title: "本",
    description:
      "Kindle、Audible、マンガアプリで色々読みます。",
    imageSrc: "/images/likes-books.svg",
    tileImageStyle: "width: 170%; left: -18%; top: 5%;",
    modalImageStyle: "width: 40%; left: -4%; top: -28%;",
  },
  {
    id: "ff14",
    title: "FF14",
    description:
      "友達に誘われて10年以上続けてます。大好きなMMOです。",
    imageSrc: "/images/likes-alpha.svg",
    tileImageStyle: "width: 120%; left: 5%; top: 5%;",
    modalImageStyle: "width: 26%; left: -10%; bottom: -8%; transform: rotate(-10deg);",
  },
];
