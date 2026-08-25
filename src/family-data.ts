export type Category = "主食" | "肉菜" | "鱼虾" | "蛋类" | "素菜" | "汤粥";
export type Difficulty = "简单" | "适中" | "进阶";

export type Member = {
  id: string;
  name: string;
  avatar: string;
  color: string;
  dietaryTags: string[];
  allergyTags: string[];
  sortOrder: number;
};

export type Dish = {
  id: string;
  name: string;
  category: Category;
  price: number;
  image: string;
  description: string;
  ingredients: string[];
  durationMinutes: number;
  difficulty: Difficulty;
  spicyLevel: 0 | 1 | 2 | 3;
  dietaryTags: string[];
  allergyTags: string[];
};

export type OrderItem = {
  dishId: string;
  name: string;
  image: string;
  category: Category;
  price: number;
  qty: number;
};

export type Order = {
  id: string;
  memberId: string;
  memberSnapshot: { name: string; avatar: string; color: string };
  items: OrderItem[];
  total: number;
  note: string;
  mealDate?: string;
  mealType?: "早餐" | "午餐" | "晚餐" | "宵夜";
  status: "已提交" | "准备中" | "已完成";
  createdAt: string;
};

export type FridgeItem = {
  id: string;
  name: string;
  normalizedName: string;
  quantity: number;
  unit: string;
  zone: "冷藏" | "冷冻";
  addedAt: string;
  expiresAt?: string;
};

export type ShoppingItem = {
  id: string;
  name: string;
  quantity?: number;
  unit?: string;
  checked: boolean;
  sourceDishIds: string[];
};

export type AppState = {
  version: 1;
  selectedMemberId: string;
  members: Member[];
  dishes: Dish[];
  carts: Record<string, Record<string, number>>;
  favorites: Record<string, string[]>;
  orders: Order[];
  fridgeItems: FridgeItem[];
  shoppingItems: ShoppingItem[];
};

export const categories: Array<"全部" | Category | "收藏"> = ["全部", "主食", "肉菜", "鱼虾", "蛋类", "素菜", "汤粥", "收藏"];
export const foodCategories: Category[] = ["主食", "肉菜", "鱼虾", "蛋类", "素菜", "汤粥"];

export const seedMembers: Member[] = [
  { id: "dad", name: "爸爸", avatar: "/avatars/dad.png", color: "#9fd8f4", dietaryTags: [], allergyTags: [], sortOrder: 0 },
  { id: "mom", name: "妈妈", avatar: "/avatars/mom.png", color: "#f4a9bd", dietaryTags: ["少油"], allergyTags: [], sortOrder: 1 },
  { id: "sister", name: "姐姐", avatar: "/avatars/sister.png", color: "#c5afe8", dietaryTags: [], allergyTags: [], sortOrder: 2 },
  { id: "brother", name: "弟弟", avatar: "/avatars/brother.png", color: "#a9dfc8", dietaryTags: ["不吃辣"], allergyTags: [], sortOrder: 3 },
];

type DishSeed = [name: string, price: number, ingredients: string[], description?: string];

const dishGroups: Record<Category, DishSeed[]> = {
  主食: [
    ["腊肠煎蛋饭", 16, ["米饭", "腊肠", "鸡蛋"]], ["香喷喷白米饭", 3, ["大米"]],
    ["私房牛肉面", 18, ["面条", "牛肉", "青菜"]], ["番茄意面", 18, ["意面", "番茄", "牛肉末"]],
    ["阳春汤面", 12, ["面条", "葱"]], ["鲜肉小笼包", 14, ["面粉", "猪肉"]],
    ["黄金蛋炒饭", 14, ["米饭", "鸡蛋", "玉米"]], ["葱油拌面", 12, ["面条", "葱"]],
    ["香菇鸡肉饭", 18, ["米饭", "鸡肉", "香菇"]], ["南瓜小米粥", 10, ["南瓜", "小米"]],
    ["红烧牛肉饭", 22, ["米饭", "牛肉", "胡萝卜"]], ["虾仁炒饭", 20, ["米饭", "虾仁", "鸡蛋"]],
    ["家常水饺", 16, ["面粉", "猪肉", "白菜"]],
  ],
  肉菜: [
    ["蜜汁红烧肉", 28, ["五花肉", "冰糖", "葱"]], ["酱香排骨", 30, ["排骨", "生姜", "葱"]],
    ["可乐鸡翅", 26, ["鸡翅", "可乐", "生姜"]], ["梅菜扣肉", 30, ["五花肉", "梅干菜"]],
    ["锅包肉", 28, ["猪里脊", "胡萝卜", "醋"]], ["辣子鸡", 26, ["鸡肉", "辣椒", "花椒"]],
    ["糖醋里脊", 25, ["猪里脊", "番茄酱"]], ["土豆炖牛腩", 32, ["牛肉", "土豆", "胡萝卜"]],
    ["香煎鸡腿", 24, ["鸡腿", "黑胡椒"]], ["孜然羊肉", 32, ["羊肉", "孜然", "洋葱"]],
    ["蒜香小酥肉", 24, ["猪肉", "大蒜", "面粉"]], ["青椒肉丝", 20, ["猪肉", "青椒"]],
    ["家常肉丸", 22, ["猪肉", "莲藕", "葱"]],
  ],
  鱼虾: [
    ["清蒸鲈鱼", 36, ["鲈鱼", "葱", "生姜"]], ["白灼鲜虾", 32, ["虾", "生姜"]],
    ["蛤蜊蒸蛋", 22, ["蛤蜊", "鸡蛋"]], ["水煮鱼片", 38, ["草鱼", "豆芽", "辣椒"]],
    ["蒜蓉粉丝虾", 36, ["虾", "粉丝", "大蒜"]], ["番茄龙利鱼", 32, ["龙利鱼", "番茄"]],
    ["香煎三文鱼", 40, ["三文鱼", "柠檬"]], ["虾仁滑豆腐", 26, ["虾仁", "豆腐"]],
    ["葱烧带鱼", 30, ["带鱼", "葱", "生姜"]], ["剁椒鱼头", 38, ["鱼头", "辣椒"]],
    ["椒盐鱿鱼", 30, ["鱿鱼", "椒盐"]], ["清炒虾仁", 28, ["虾仁", "黄瓜", "胡萝卜"]],
    ["紫苏焖鱼", 34, ["鱼", "紫苏", "生姜"]],
  ],
  蛋类: [
    ["番茄炒鸡蛋", 15, ["番茄", "鸡蛋"]], ["嫩滑蒸蛋", 12, ["鸡蛋", "葱"]],
    ["青椒炒蛋", 14, ["鸡蛋", "青椒"]], ["虾仁蒸蛋", 18, ["鸡蛋", "虾仁"]],
    ["香葱煎蛋", 12, ["鸡蛋", "葱"]], ["虎皮卤蛋", 14, ["鸡蛋", "酱油"]],
    ["苦瓜炒蛋", 15, ["鸡蛋", "苦瓜"]], ["木耳炒鸡蛋", 16, ["鸡蛋", "木耳"]],
    ["秋葵厚蛋烧", 18, ["鸡蛋", "秋葵"]], ["肉末抱蛋", 20, ["鸡蛋", "猪肉"]],
    ["蟹柳滑蛋", 19, ["鸡蛋", "蟹柳"]], ["荷包蛋焖面", 16, ["鸡蛋", "面条"]],
    ["韭菜炒蛋", 14, ["鸡蛋", "韭菜"]],
  ],
  素菜: [
    ["干煸四季豆", 16, ["四季豆", "辣椒"]], ["酸辣土豆丝", 14, ["土豆", "辣椒", "醋"]],
    ["蚝油香菇", 16, ["香菇", "青菜"]], ["蒜蓉西兰花", 14, ["西兰花", "大蒜"]],
    ["清炒小白菜", 12, ["小白菜", "大蒜"]], ["手撕包菜", 13, ["包菜", "辣椒"]],
    ["家常豆腐", 16, ["豆腐", "青椒", "木耳"]], ["麻婆豆腐", 18, ["豆腐", "辣椒", "花椒"]],
    ["地三鲜", 18, ["茄子", "土豆", "青椒"]], ["清炒藕片", 15, ["莲藕", "青椒"]],
    ["上汤娃娃菜", 16, ["娃娃菜", "皮蛋"]], ["荷塘小炒", 18, ["莲藕", "荷兰豆", "木耳"]],
    ["凉拌黄瓜", 10, ["黄瓜", "大蒜"]],
  ],
  汤粥: [
    ["鲫鱼豆腐汤", 28, ["鲫鱼", "豆腐", "生姜"]], ["冬瓜虾仁汤", 22, ["冬瓜", "虾仁"]],
    ["番茄蛋花汤", 14, ["番茄", "鸡蛋"]], ["紫菜蛋花汤", 12, ["紫菜", "鸡蛋"]],
    ["菌菇豆腐汤", 18, ["香菇", "豆腐"]], ["玉米排骨汤", 28, ["排骨", "玉米", "胡萝卜"]],
    ["海带冬瓜汤", 14, ["海带", "冬瓜"]], ["莲藕花生汤", 24, ["莲藕", "花生", "排骨"]],
    ["山药鸡汤", 30, ["鸡肉", "山药", "红枣"]], ["皮蛋瘦肉粥", 18, ["大米", "皮蛋", "猪肉"]],
    ["青菜肉末粥", 16, ["大米", "青菜", "猪肉"]], ["银耳红枣羹", 16, ["银耳", "红枣", "冰糖"]],
    ["酸辣汤", 18, ["豆腐", "木耳", "鸡蛋", "醋"]],
  ],
};

const hotNames = new Set(["辣子鸡", "水煮鱼片", "剁椒鱼头", "麻婆豆腐", "酸辣土豆丝", "手撕包菜", "酸辣汤", "口水鸡"]);
const easyNames = new Set(["香喷喷白米饭", "嫩滑蒸蛋", "香葱煎蛋", "清炒小白菜", "凉拌黄瓜", "紫菜蛋花汤", "番茄蛋花汤", "空气菜", "冬瓜汤", "清炒丝瓜"]);

// “家庭价”按约 2–3 人份的日常食材成本估算，不按餐馆售价计算。
const householdPriceRules: Record<Category, { factor: number; minimum: number; maximum: number }> = {
  主食: { factor: 0.45, minimum: 1, maximum: 13 },
  肉菜: { factor: 0.48, minimum: 6, maximum: 18 },
  鱼虾: { factor: 0.52, minimum: 8, maximum: 22 },
  蛋类: { factor: 0.45, minimum: 4, maximum: 9 },
  素菜: { factor: 0.42, minimum: 3, maximum: 8 },
  汤粥: { factor: 0.45, minimum: 4, maximum: 14 },
};

const householdPrice = (category: Category, referencePrice: number) => {
  const { factor, minimum, maximum } = householdPriceRules[category];
  return Math.max(minimum, Math.min(maximum, Math.round(referencePrice * factor)));
};

const createDish = (numericId: number, category: Category, [name, referencePrice, ingredients, description]: DishSeed): Dish => {
  const spicyLevel = (hotNames.has(name) ? 2 : name.includes("辣") || name.includes("椒") ? 1 : 0) as 0 | 1 | 2 | 3;
  const difficulty: Difficulty = easyNames.has(name) ? "简单" : numericId % 5 === 0 ? "进阶" : "适中";
  return {
    id: `dish-${numericId}`,
    name,
    category,
    price: householdPrice(category, referencePrice),
    image: `/menu/generated-v2/webp/dish-${numericId}.webp`,
    description: description ?? (difficulty === "简单" ? "轻松上桌，家里人都爱吃" : "家常好味道，配饭正合适"),
    ingredients,
    durationMinutes: difficulty === "简单" ? 15 : difficulty === "进阶" ? 45 : 30,
    difficulty,
    spicyLevel,
    dietaryTags: category === "素菜" ? ["素食"] : [],
    allergyTags: ingredients.some((item) => ["虾", "虾仁", "鱼", "鲈鱼", "草鱼", "带鱼", "蛤蜊", "鱿鱼"].some((allergen) => item.includes(allergen))) ? ["水产"] : [],
  };
};

const coreDishes = foodCategories.flatMap((category, categoryIndex) =>
  dishGroups[category].map((seed, dishIndex) => createDish(categoryIndex * 13 + dishIndex + 1, category, seed)),
);

const extraDishSeeds: Array<[numericId: number, category: Category, seed: DishSeed]> = [
  [79, "肉菜", ["番茄土豆炖牛腩", 32, ["牛肉", "番茄", "土豆"]]],
  [80, "主食", ["咖喱鸡肉饭", 20, ["米饭", "鸡肉", "土豆", "咖喱"]]],
  [81, "鱼虾", ["虾滑豆腐", 26, ["虾滑", "豆腐", "葱"]]],
  [82, "素菜", ["咸蛋黄茄子", 18, ["茄子", "咸蛋黄"]]],
  [83, "主食", ["披萨", 28, ["面粉", "芝士", "番茄", "香菇"]]],
  [84, "鱼虾", ["蒜香油焖大虾", 38, ["大虾", "大蒜", "葱"]]],
  [85, "肉菜", ["口水鸡", 26, ["鸡肉", "辣椒", "花生"]]],
  [86, "素菜", ["空气菜", 13, ["空气菜", "大蒜"]]],
  [87, "汤粥", ["冬瓜汤", 14, ["冬瓜", "猪肉", "生姜"]]],
  [88, "素菜", ["清炒丝瓜", 14, ["丝瓜", "大蒜"]]],
  [89, "肉菜", ["西葫芦炒肉", 20, ["西葫芦", "猪肉", "辣椒"]]],
  [90, "肉菜", ["胡萝卜炒牛肉", 24, ["胡萝卜", "牛肉", "葱"]]],
];

export const seedDishes: Dish[] = [
  ...coreDishes,
  ...extraDishSeeds.map(([numericId, category, seed]) => createDish(numericId, category, seed)),
];

export const normalizeIngredient = (value: string) => {
  const trimmed = value.trim().toLowerCase();
  const aliases: Record<string, string> = { 西红柿: "番茄", 青葱: "葱", 小葱: "葱", 大白菜: "白菜", 鲜虾: "虾", 鸡子: "鸡蛋" };
  return aliases[trimmed] ?? trimmed;
};

export const initialState = (): AppState => ({
  version: 1,
  selectedMemberId: "dad",
  members: seedMembers,
  dishes: seedDishes,
  carts: Object.fromEntries(seedMembers.map((member) => [member.id, {}])),
  favorites: Object.fromEntries(seedMembers.map((member) => [member.id, []])),
  orders: [],
  fridgeItems: [
    { id: "fridge-1", name: "鸡蛋", normalizedName: "鸡蛋", quantity: 6, unit: "个", zone: "冷藏", addedAt: new Date().toISOString() },
    { id: "fridge-2", name: "番茄", normalizedName: "番茄", quantity: 3, unit: "个", zone: "冷藏", addedAt: new Date().toISOString() },
    { id: "fridge-3", name: "豆腐", normalizedName: "豆腐", quantity: 2, unit: "盒", zone: "冷藏", addedAt: new Date().toISOString() },
    { id: "fridge-4", name: "虾仁", normalizedName: "虾仁", quantity: 1, unit: "袋", zone: "冷冻", addedAt: new Date().toISOString() },
    { id: "fridge-5", name: "大米", normalizedName: "大米", quantity: 1, unit: "袋", zone: "冷藏", addedAt: new Date().toISOString() },
  ],
  shoppingItems: [],
});

export const STORE_KEY = "family-menu:v1";

export function loadState(): AppState {
  const fallback = initialState();
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (parsed.version !== 1 || !Array.isArray(parsed.members) || !Array.isArray(parsed.dishes)) return fallback;
    const seedImageById = new Map(fallback.dishes.map((dish) => [dish.id, dish.image]));
    const parsedDishById = new Map(parsed.dishes.map((dish) => [dish.id, dish]));
    const dishes = fallback.dishes.map((seedDish) => ({
      ...seedDish,
      ...(parsedDishById.get(seedDish.id) ?? {}),
      image: seedDish.image,
      price: seedDish.price,
    }));
    dishes.push(...parsed.dishes.filter((dish) => !seedImageById.has(dish.id)));
    const orders = (parsed.orders ?? fallback.orders).map((order) => ({
      ...order,
      items: order.items.map((item) => ({
        ...item,
        image: seedImageById.get(item.dishId) ?? item.image,
      })),
    }));
    return {
      ...fallback,
      ...parsed,
      dishes,
      orders,
      carts: { ...fallback.carts, ...(parsed.carts ?? {}) },
      favorites: { ...fallback.favorites, ...(parsed.favorites ?? {}) },
    };
  } catch (error) {
    console.warn("家庭菜单数据无法读取，已恢复默认数据。", error);
    return fallback;
  }
}

export function saveState(state: AppState) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch (error) {
    console.warn("家庭菜单数据暂时无法保存。", error);
  }
}
