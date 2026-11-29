type AppDetails = {
  name: string;
  category: string;
  description: string;
  logo: string;
  character: "father" | "mother" | "child" | "care" | "family";
  illustration: string;
  href?: string;
  downloadUrl?: string;
};

const logo = (name: string) => `/family-site/app-logos/${name}.svg`;
const scene = (name: string) => `/family-site/ink/cover-${name}.webp`;

// The insertion order is the published order in the directory and subscription banner.
export const familyApps = {
  cards: {
    name: "证件卡包", category: "家庭资料", description: "证件资料、有效期与换证",
    logo: "/family-site/card-assets/wallet-icon.webp", href: "/id-cards", character: "father", illustration: scene("cards"),
  },
  health: {
    name: "健康记录", category: "健康照护", description: "健康观察与就医记录",
    logo: "/family-site/make-media/records-icon.webp", character: "care", illustration: scene("health"),
  },
  finance: {
    name: "财务", category: "家庭财务", description: "家庭收支与票据",
    logo: logo("finance"), illustration: scene("finance"), character: "mother",
  },
  items: {
    name: "物品管理", category: "日常生活", description: "日常物品的收纳与整理",
    logo: logo("items"), illustration: scene("items"), character: "child",
  },
  assets: {
    name: "资产", category: "家庭资料", description: "房产、车位等家庭资产及权属资料",
    logo: logo("assets"), illustration: scene("assets"), character: "father",
  },
  meals: {
    name: "餐食", category: "日常生活", description: "家庭食谱与备餐安排",
    logo: logo("meals"), illustration: scene("meals"), character: "mother",
  },
  lifeMap: {
    name: "人生地图", category: "关系与成长", description: "长期目标与阶段计划",
    logo: logo("life-map"), illustration: scene("map"), character: "child",
  },
  pets: {
    name: "宠物", category: "日常生活", description: "宠物照护与交接",
    logo: logo("pets"), illustration: scene("pets"), character: "child",
  },
  photos: {
    name: "照片", category: "关系与成长", description: "家庭照片与相册",
    logo: logo("photos"), illustration: scene("photos"), character: "family",
  },
} satisfies Record<string, AppDetails>;

export type AppId = keyof typeof familyApps;
export type FamilyApp = AppDetails & { id: AppId };
export const products: readonly FamilyApp[] = (Object.keys(familyApps) as AppId[]).map(id => ({ id, ...familyApps[id] }));
