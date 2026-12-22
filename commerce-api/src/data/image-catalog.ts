
type ImageCatalog = Record<string, string[]>;

const restaurantImages: ImageCatalog = {
  "South Indian": [
    "https://images.unsplash.com/photo-1589301760014-d929f3979dbc",
    "https://images.unsplash.com/photo-1630383249896-424e482df921",
    "https://images.unsplash.com/photo-1668236543090-82eba5ee5976",
    "https://images.unsplash.com/photo-1601050690597-df0568f70950",
    "https://images.unsplash.com/photo-1547592180-85f173990554",
  ],
  "North Indian": [
    "https://images.unsplash.com/photo-1546833999-b9f581a1996d",
    "https://images.unsplash.com/photo-1585937421612-70a008356fbe",
    "https://images.unsplash.com/photo-1565557623262-b51c2513a641",
    "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398",
    "https://images.unsplash.com/photo-1631452180519-c014fe946bc7",
  ],
  Chinese: [
    "https://images.unsplash.com/photo-1563245372-f21724e3856d",
    "https://images.unsplash.com/photo-1569718212165-3a8278d5f624",
    "https://images.unsplash.com/photo-1525755662778-989d0524087e",
    "https://images.unsplash.com/photo-1512058564366-18510be2db19",
    "https://images.unsplash.com/photo-1585032226651-759b368d7246",
  ],
  "Street Food": [
    "https://images.unsplash.com/photo-1601050690597-df0568f70950",
    "https://images.unsplash.com/photo-1606491956689-2ea866880c84",
    "https://images.unsplash.com/photo-1601050690117-94f5f6fa8bd7",
    "https://images.unsplash.com/photo-1626777552726-4a6b54c97e46",
    "https://images.unsplash.com/photo-1626132647523-66f5bf380027",
  ],
  Healthy: [
    "https://images.unsplash.com/photo-1512621776951-a57141f2eefd",
    "https://images.unsplash.com/photo-1546069901-ba9599a7e63c",
    "https://images.unsplash.com/photo-1490645935967-10de6ba17061",
    "https://images.unsplash.com/photo-1511690743698-d9d85f2fbf38",
    "https://images.unsplash.com/photo-1512621776951-a57141f2eefd",
  ],
  Seafood: [
    "https://images.unsplash.com/photo-1559737558-2f5a35f4523b",
    "https://images.unsplash.com/photo-1510130387422-82bed34b37e9",
    "https://images.unsplash.com/photo-1559847844-5315695dadae",
    "https://images.unsplash.com/photo-1565680018434-b513d5e5fd47",
    "https://images.unsplash.com/photo-1579871494447-9811cf80d66c",
  ],
  Biryani: [
    "https://images.unsplash.com/photo-1563379091339-03246963d96c",
    "https://images.unsplash.com/photo-1589302168068-964664d93dc0",
    "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8",
    "https://images.unsplash.com/photo-1599043513900-ed6fe01d3833",
    "https://images.unsplash.com/photo-1633945274405-b6c8069047b0",
  ],
  Desserts: [
    "https://images.unsplash.com/photo-1551024506-0bccd828d307",
    "https://images.unsplash.com/photo-1563805042-7684c019e1cb",
    "https://images.unsplash.com/photo-1488477181946-6428a0291777",
    "https://images.unsplash.com/photo-1578985545062-69928b1d9587",
    "https://images.unsplash.com/photo-1551879400-111a9087cd86",
  ],
};

const dishImages: ImageCatalog = {
  dosa: [
    "https://images.unsplash.com/photo-1589301760014-d929f3979dbc",
    "https://images.unsplash.com/photo-1630383249896-424e482df921",
    "https://images.unsplash.com/photo-1668236543090-82eba5ee5976",
    "https://images.unsplash.com/photo-1601050690597-df0568f70950",
    "https://images.unsplash.com/photo-1547592180-85f173990554",
  ],
  idli: [
    "https://images.unsplash.com/photo-1589301760014-d929f3979dbc",
    "https://images.unsplash.com/photo-1630383249896-424e482df921",
    "https://images.unsplash.com/photo-1668236543090-82eba5ee5976",
    "https://images.unsplash.com/photo-1601050690597-df0568f70950",
    "https://images.unsplash.com/photo-1547592180-85f173990554",
  ],
  biryani: [
    "https://images.unsplash.com/photo-1563379091339-03246963d96c",
    "https://images.unsplash.com/photo-1589302168068-964664d93dc0",
    "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8",
    "https://images.unsplash.com/photo-1599043513900-ed6fe01d3833",
    "https://images.unsplash.com/photo-1633945274405-b6c8069047b0",
  ],
  chicken: [
    "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398",
    "https://images.unsplash.com/photo-1532550907401-a500c9a57435",
    "https://images.unsplash.com/photo-1598103442097-8b74394b95c6",
    "https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec",
    "https://images.unsplash.com/photo-1527477396000-e27163b481c2",
  ],
  paneer: [
    "https://images.unsplash.com/photo-1631452180519-c014fe946bc7",
    "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8",
    "https://images.unsplash.com/photo-1546833999-b9f581a1996d",
    "https://images.unsplash.com/photo-1585937421612-70a008356fbe",
    "https://images.unsplash.com/photo-1565557623262-b51c2513a641",
  ],
  noodles: [
    "https://images.unsplash.com/photo-1569718212165-3a8278d5f624",
    "https://images.unsplash.com/photo-1525755662778-989d0524087e",
    "https://images.unsplash.com/photo-1512058564366-18510be2db19",
    "https://images.unsplash.com/photo-1585032226651-759b368d7246",
    "https://images.unsplash.com/photo-1563245372-f21724e3856d",
  ],
  pizza: [
    "https://images.unsplash.com/photo-1513104890138-7c749659a591",
    "https://images.unsplash.com/photo-1579751626657-72bc17010498",
    "https://images.unsplash.com/photo-1571407970349-bc81e7e96d47",
    "https://images.unsplash.com/photo-1593560708920-61dd98c46a4e",
    "https://images.unsplash.com/photo-1574071318508-1cdbab80d002",
  ],
  burger: [
    "https://images.unsplash.com/photo-1568901346375-23c9450c58cd",
    "https://images.unsplash.com/photo-1550547660-d9450f859349",
    "https://images.unsplash.com/photo-1561758033-d89a9ad46330",
    "https://images.unsplash.com/photo-1571091718767-18b5b1457add",
    "https://images.unsplash.com/photo-1553979459-d2229ba7433a",
  ],
  dessert: [
    "https://images.unsplash.com/photo-1551024506-0bccd828d307",
    "https://images.unsplash.com/photo-1563805042-7684c019e1cb",
    "https://images.unsplash.com/photo-1488477181946-6428a0291777",
    "https://images.unsplash.com/photo-1578985545062-69928b1d9587",
    "https://images.unsplash.com/photo-1551879400-111a9087cd86",
  ],
  seafood: [
    "https://images.unsplash.com/photo-1559737558-2f5a35f4523b",
    "https://images.unsplash.com/photo-1510130387422-82bed34b37e9",
    "https://images.unsplash.com/photo-1559847844-5315695dadae",
    "https://images.unsplash.com/photo-1565680018434-b513d5e5fd47",
    "https://images.unsplash.com/photo-1579871494447-9811cf80d66c",
  ],
  salad: [
    "https://images.unsplash.com/photo-1512621776951-a57141f2eefd",
    "https://images.unsplash.com/photo-1546069901-ba9599a7e63c",
    "https://images.unsplash.com/photo-1490645935967-10de6ba17061",
    "https://images.unsplash.com/photo-1511690743698-d9d85f2fbf38",
    "https://images.unsplash.com/photo-1512621776951-a57141f2eefd",
  ],
  default: [
    "https://images.unsplash.com/photo-1546069901-ba9599a7e63c",
    "https://images.unsplash.com/photo-1490645935967-10de6ba17061",
    "https://images.unsplash.com/photo-1512621776951-a57141f2eefd",
    "https://images.unsplash.com/photo-1547592180-85f173990554",
    "https://images.unsplash.com/photo-1511690743698-d9d85f2fbf38",
  ],
};

const selectImage = (images: string[], seed: string): string => {
  if (images.length === 0) {
    throw new Error("Image catalog cannot be empty");
  }

  const safeSeed = seed || "default";

  const hash = Array.from(safeSeed).reduce(
    (total, char) => total + char.charCodeAt(0),
    0
  );

  return images[hash % images.length];
};

export const getRestaurantImage = (
  cuisine: string,
  restaurantId: string
): string => {
  const images = restaurantImages[cuisine] ?? dishImages.default;
  return selectImage(images, restaurantId);
};

export const getDishImage = (
  dishName: string,
  dishId: string
): string => {
  const name = dishName.toLowerCase();

  const matchedCategory = Object.keys(dishImages)
    .filter((category) => category !== "default")
    .sort((a, b) => b.length - a.length)
    .find((category) => name.includes(category));

  const images = matchedCategory
    ? dishImages[matchedCategory]
    : dishImages.default;

  return selectImage(images, dishId);
};
