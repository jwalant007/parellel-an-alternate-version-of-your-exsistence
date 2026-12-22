import { ClothingItem, WeatherType } from '../types/game';

export const WARDROBE_CATALOG: ClothingItem[] = [
  // Tops
  {
    id: 'top_white_tee',
    name: 'Classic White Tee',
    slot: 'top',
    color: '#f1f5f9',
    price: 0,
    style: ['casual', 'warm'],
    weatherSuitability: ['Clear', 'GoldenHour', 'Cloudy'],
    confidenceBonus: 2,
    description: 'Clean everyday staple that pairs with anything.',
  },
  {
    id: 'top_navy_hoodie',
    name: 'Midnight Fleece Hoodie',
    slot: 'top',
    color: '#1e3a5f',
    price: 0,
    style: ['casual', 'rainy'],
    weatherSuitability: ['Cloudy', 'Rain', 'Windy', 'Snow'],
    confidenceBonus: 3,
    description: 'Cozy layered hoodie for cool mornings and late walks.',
  },
  {
    id: 'top_olive_bomber',
    name: 'Olive Bomber Jacket',
    slot: 'top',
    color: '#4d6b53',
    price: 85,
    style: ['casual', 'party', 'rainy'],
    weatherSuitability: ['Cloudy', 'Windy', 'GoldenHour', 'Rain'],
    confidenceBonus: 7,
    description: 'Effortless street confidence with structured shoulders.',
  },
  {
    id: 'top_cream_blazer',
    name: 'Tailored Sand Blazer',
    slot: 'top',
    color: '#e6d8c3',
    price: 160,
    style: ['formal', 'party'],
    weatherSuitability: ['Clear', 'GoldenHour', 'Cloudy'],
    confidenceBonus: 12,
    description: 'Sharp impression for interviews, dates, and big nights.',
  },
  {
    id: 'top_spain_track',
    name: 'La Roja Training Tracksuit',
    slot: 'top',
    color: '#b91c1c',
    secondaryColor: '#f59e0b',
    price: 95,
    style: ['athletic', 'casual'],
    weatherSuitability: ['Clear', 'Windy', 'Cloudy', 'GoldenHour'],
    confidenceBonus: 8,
    description: 'Breathable pitch-ready jacket inspired by Spanish academies.',
  },
  {
    id: 'top_rain_trench',
    name: 'Slate Raincoat',
    slot: 'top',
    color: '#475569',
    price: 120,
    style: ['rainy', 'formal'],
    weatherSuitability: ['Rain', 'Windy', 'Cloudy', 'Snow'],
    confidenceBonus: 6,
    description: 'Weather-sealed trench that keeps you sharp in a downpour.',
  },
  {
    id: 'top_burgundy_knit',
    name: 'Burgundy Knit Sweater',
    slot: 'top',
    color: '#7f1d3a',
    price: 75,
    style: ['casual', 'formal', 'party'],
    weatherSuitability: ['Cloudy', 'GoldenHour', 'Snow', 'Windy'],
    confidenceBonus: 8,
    description: 'Warm, approachable knitwear for coffee dates and autumn evenings.',
  },

  // Bottoms
  {
    id: 'bot_dark_jeans',
    name: 'Indigo Straight Jeans',
    slot: 'bottom',
    color: '#1e293b',
    price: 0,
    style: ['casual', 'party'],
    weatherSuitability: ['Clear', 'Cloudy', 'GoldenHour', 'Windy', 'Rain'],
    confidenceBonus: 2,
    description: 'Reliable dark denim ready for class, work, or evenings out.',
  },
  {
    id: 'bot_chinos_tan',
    name: 'Tailored Stone Chinos',
    slot: 'bottom',
    color: '#a89a84',
    price: 65,
    style: ['formal', 'casual', 'party'],
    weatherSuitability: ['Clear', 'GoldenHour', 'Cloudy'],
    confidenceBonus: 6,
    description: 'Smart-casual trousers that elevate any outfit.',
  },
  {
    id: 'bot_joggers_black',
    name: 'Pro Taper Joggers',
    slot: 'bottom',
    color: '#18181b',
    price: 55,
    style: ['athletic', 'casual'],
    weatherSuitability: ['Clear', 'Cloudy', 'Windy'],
    confidenceBonus: 4,
    description: 'Flexible athletic fit built for training and errands.',
  },

  // Shoes
  {
    id: 'shoe_canvas_white',
    name: 'Clean Court Sneakers',
    slot: 'shoe',
    color: '#e2e8f0',
    price: 0,
    style: ['casual', 'warm'],
    weatherSuitability: ['Clear', 'GoldenHour', 'Cloudy'],
    confidenceBonus: 2,
    description: 'Versatile low-tops with subtle comfort.',
  },
  {
    id: 'shoe_leather_boots',
    name: 'Espresso Chelsea Boots',
    slot: 'shoe',
    color: '#4a3222',
    price: 130,
    style: ['formal', 'rainy', 'party'],
    weatherSuitability: ['Rain', 'Windy', 'Snow', 'Cloudy', 'GoldenHour'],
    confidenceBonus: 8,
    description: 'Sleek weather-ready boots for dates and major presentations.',
  },
  {
    id: 'shoe_pitch_runners',
    name: 'Aero Turf Trainers',
    slot: 'shoe',
    color: '#0ea5e9',
    price: 110,
    style: ['athletic'],
    weatherSuitability: ['Clear', 'Cloudy', 'Windy'],
    confidenceBonus: 6,
    description: 'Grip-tuned trainers built for fast footwork and long runs.',
  },

  // Accessories
  {
    id: 'acc_none',
    name: 'No Accessory',
    slot: 'accessory',
    color: '#64748b',
    price: 0,
    style: ['casual', 'athletic'],
    weatherSuitability: ['Clear', 'Cloudy', 'Rain', 'GoldenHour', 'Windy', 'Snow'],
    confidenceBonus: 0,
    description: 'Keep it effortless and minimal.',
  },
  {
    id: 'acc_watch',
    name: 'Silver Field Watch',
    slot: 'accessory',
    color: '#cbd5e1',
    price: 90,
    style: ['formal', 'casual', 'party'],
    weatherSuitability: ['Clear', 'Cloudy', 'Rain', 'GoldenHour', 'Windy', 'Snow'],
    confidenceBonus: 5,
    description: 'Timeless detail that signals discipline and poise.',
  },
  {
    id: 'acc_scarf',
    name: 'Camel Wool Scarf',
    slot: 'accessory',
    color: '#c2976b',
    price: 45,
    style: ['rainy', 'casual', 'formal'],
    weatherSuitability: ['Rain', 'Windy', 'Snow', 'Cloudy'],
    confidenceBonus: 4,
    description: 'Warm accent for chilly walks through the park.',
  },
  {
    id: 'acc_glasses',
    name: 'Minimalist Glasses',
    slot: 'accessory',
    color: '#334155',
    price: 60,
    style: ['casual', 'formal'],
    weatherSuitability: ['Clear', 'Cloudy', 'Rain', 'GoldenHour', 'Windy', 'Snow'],
    confidenceBonus: 4,
    description: 'Sharp academic frame that radiates focus.',
  },
];

export const DEFAULT_OWNED_CLOTHING_IDS = [
  'top_white_tee',
  'top_navy_hoodie',
  'bot_dark_jeans',
  'shoe_canvas_white',
  'acc_none',
];

export function getClothingById(id: string): ClothingItem | undefined {
  return WARDROBE_CATALOG.find((item) => item.id === id);
}

export function evaluateOutfitForWeather(
  topId: string,
  shoeId: string,
  weather: WeatherType,
): { good: boolean; tip: string } {
  const top = getClothingById(topId);
  const shoe = getClothingById(shoeId);
  const topOk = top?.weatherSuitability.includes(weather) ?? true;
  const shoeOk = shoe?.weatherSuitability.includes(weather) ?? true;
  if (topOk && shoeOk) {
    return { good: true, tip: `Great fit for ${weather} weather.` };
  }
  if (weather === 'Rain' || weather === 'Snow') {
    return { good: false, tip: `Consider a hoodie, raincoat, or boots for ${weather} weather.` };
  }
  return { good: false, tip: `You might be more comfortable adjusting your outfit for ${weather}.` };
}
