export const healthRecord = {
  person: "女儿",
  morning: "07:30",
  evening: "19:30",
  allergen: "花生",
  secondAllergen: "虾",
  feedingDates: ["04.06", "04.07", "04.08"],
};

const groceryPrices = [
  { name: "鸡肉", pricePerJin: 16 },
  { name: "番茄", pricePerJin: 5 },
  { name: "大米", pricePerJin: 4 },
  { name: "虾", pricePerJin: 32 },
];

// Sample ingredient weights for one shared family dish.
type Recipe = {
  name: string;
  timesServed: number;
  ingredients: { name: string; grams: number }[];
};

export const replacementRecipe: Recipe = {
  name: "番茄拌饭", timesServed: 6,
  ingredients: [{ name: "番茄", grams: 200 }, { name: "大米", grams: 160 }],
};
export const shrimpRecipe: Recipe = {
  name: "鲜虾番茄饭", timesServed: 7,
  ingredients: [...replacementRecipe.ingredients, { name: "虾", grams: 125 }],
};
export const excludedRecipe: Recipe = {
  name: "花生拌面", timesServed: 8,
  ingredients: [{ name: "花生", grams: 30 }, { name: "面条", grams: 200 }],
};
const chickenRice: Recipe = {
  name: "番茄鸡肉饭", timesServed: 9,
  ingredients: [...replacementRecipe.ingredients, { name: "鸡肉", grams: 150 }],
};
const porridge: Recipe = {
  name: "鸡肉粥", timesServed: 6,
  ingredients: [{ name: "鸡肉", grams: 150 }, { name: "大米", grams: 100 }],
};

const weekdays = ["一", "二", "三", "四", "五", "六", "日"];
// Each slot has its own favourites and substitutes. A new restriction changes only affected days.
const rotationChoices = [[chickenRice], [excludedRecipe, shrimpRecipe, replacementRecipe], [porridge]];

function planWeek(allergens: string[]) {
  const rotation = rotationChoices.map(choices => {
    const selected = choices.find(recipe => recipe.ingredients.every(item => !allergens.includes(item.name)));
    if (!selected) throw new Error("Each sample dinner slot needs a recipe matching the family record");
    return selected;
  });
  const weekMenu = weekdays.map((day, index) => ({ day, recipe: rotation[index % rotation.length] }));
  const menuLines = rotation.map(recipe => ({
    recipe,
    days: weekMenu.filter(meal => meal.recipe === recipe).map(meal => meal.day),
  }));
  const shoppingList = groceryPrices.map(({ name, pricePerJin }) => {
    const grams = weekMenu.reduce((sum, meal) => {
      const ingredient = meal.recipe.ingredients.find(item => item.name === name);
      return sum + (ingredient?.grams ?? 0);
    }, 0);
    const jin = grams / 500;
    return { name, grams, jin, pricePerJin, subtotal: jin * pricePerJin };
  }).filter(item => item.grams > 0);
  const budgetTotal = shoppingList.reduce((sum, item) => sum + item.subtotal, 0);
  return { allergens, weekMenu, menuLines, shoppingList, budgetTotal };
}

export const initialPlan = planWeek([healthRecord.allergen]);
export const revisedPlan = planWeek([...initialPlan.allergens, healthRecord.secondAllergen]);
