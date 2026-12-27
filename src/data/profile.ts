export type ProfileSection = {
  title: string;
  items: string[];
};

export type ProfileData = {
  copy: string;
  name: string;
  intro: string;
  sections: ProfileSection[];
};

export const profile: ProfileData = {
  copy: "ひとくちサイズの便利を。",
  name: "TORICA（トリカ／いにし）",
  intro:
    "道産子。文鳥と一緒に暮らしています。\nデザインがちょっとわかるフロントエンドエンジニア。\n自作ツール、ロゴ、イラスト、モーショングラフィック、作詞など。趣味でも色々つくります。",
  sections: [
    {
      title: "SKILLS / TOOLS",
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
