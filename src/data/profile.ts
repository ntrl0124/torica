export type ProfileSection = {
  title: string;
  items: string[];
  variant?: "list" | "chips";
};

export type ProfileData = {
  name: string;
  intro: string;
  sections: ProfileSection[];
};

export const profile: ProfileData = {
  name: "TORICA",
  intro:
    "トリカ（別名義：いにし）\n道産子。文鳥と一緒に暮らしています。\n2017年からフリーランスとして活動中。デザインがちょっとわかるフロントエンドエンジニア／コーダー。自作ツール、ロゴ、イラスト、モーショングラフィック、作詞など、趣味でも色々つくります。\n日常の小さな不便にものづくりで応えたい。",
  sections: [
    {
      title: "SKILLS / TOOLS",
      variant: "chips",
      items: [
        "HTML",
        "CSS",
        "TypeScript",
        "JavaScript",
        "JQuery",
        "React",
        "WordPress",
        "Photoshop",
        "Illustrator",
        "After Effects",
        "Graphic Design",
        "Motion Design",
      ],
    },
    {
      title: "STRENGTH FINDER",
      variant: "chips",
      items: [
        "1. 親密性",
        "2. 最上志向",
        "3. 適応性",
        "4. 収集心",
        "5. 着想",
      ],
    },
  ],
};
