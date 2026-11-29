export const healthRecord = {
  person: "女儿",
  morning: "07:30",
  evening: "19:30",
  allergen: "花生",
  feedingDates: ["04.06", "04.07", "04.08"],
};

const groceryPrices = [
  { name: "鸡肉", pricePerJin: 16 },
  { name: "番茄", pricePerJin: 5 },
  { name: "大米", pricePerJin: 4 },
] as const;

// Grams for a shared family dish, per preparation. These are sample shopping quantities.
type Recipe = {
  name: string;
  timesServed: number;
  ingredients: { name: string; grams: number }[];
};
const recipes: Recipe[] = [
  { name: "番茄鸡肉饭", timesServed: 9, ingredients: [
    { name: "鸡肉", grams: 150 }, { name: "番茄", grams: 200 }, { name: "大米", grams: 160 },
  ] },
  { name: "番茄拌饭", timesServed: 6, ingredients: [
    { name: "番茄", grams: 200 }, { name: "大米", grams: 160 },
  ] },
  { name: "鸡肉粥", timesServed: 6, ingredients: [
    { name: "鸡肉", grams: 150 }, { name: "大米", grams: 100 },
  ] },
  { name: "花生拌面", timesServed: 0, ingredients: [
    { name: "花生", grams: 30 }, { name: "面条", grams: 200 },
  ] },
];

function containsRecordedAllergen(recipe: Recipe) {
  return recipe.ingredients.some(ingredient => ingredient.name === healthRecord.allergen);
}

export const excludedRecipe = recipes.find(containsRecordedAllergen)!;
export const familyDishes = recipes
  .filter(recipe => !containsRecordedAllergen(recipe))
  .sort((left, right) => right.timesServed - left.timesServed);

const weekdays = ["一", "二", "三", "四", "五", "六", "日"];
// Rotate through the ranked dishes. The family's most frequent dish gets the seventh slot.
export const weekMenu = weekdays.map((day, index) => ({
  day, recipe: familyDishes[index % familyDishes.length],
}));
export const menuLines = familyDishes.map(recipe => ({
  recipe,
  days: weekMenu.filter(meal => meal.recipe === recipe).map(meal => meal.day),
}));

export const shoppingList = groceryPrices.map(({ name, pricePerJin }) => {
  const grams = weekMenu.reduce((total, meal) => {
    const ingredient = meal.recipe.ingredients.find(item => item.name === name);
    return total + (ingredient?.grams ?? 0);
  }, 0);
  const jin = grams / 500;
  return { name, grams, jin, pricePerJin, subtotal: jin * pricePerJin };
});
export const budgetTotal = shoppingList.reduce((sum, item) => sum + item.subtotal, 0);
