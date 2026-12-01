// The screenshot scenes behind ?shot=start|play|harvest|end. Each one
// builds its state with the world's own rules (till, plant, water, sell)
// from a fixed seed, so the frame is what a real game looks like at that
// moment and the same seed always gives the same frame.
import { newWorld, useTool, SCREEN_TITLE, SCREEN_PLAY, SCREEN_DAYEND, SCREEN_SEASONEND } from './world.js';

function tillAll(world) {
  for (let i = 0; i < world.plots.length; i++) { world.tool = 'hoe'; useTool(world, i); }
}

function plantAt(world, i, crop, growth, water) {
  const plot = world.plots[i];
  plot.tilled = true; plot.crop = crop; plot.growth = growth; plot.water = water; plot.dryDays = 0; plot.withered = false;
}

function waterAt(world, i, amount) {
  world.plots[i].water = amount;
}

/**
 * Set `world` to the named scene and return the screen to draw.
 * start: fresh garden, title screen. play: day 4, mixed growth stages.
 * harvest: day 6, mature crops ready, basket full. end: season change.
 */
export function stageShot(name, world) {
  const fresh = newWorld(world.seed);
  Object.assign(world, fresh);
  if (name === 'play') {
    tillAll(world);
    // Beds at several stages of growth, several crops at once.
    plantAt(world, 0, 'lettuce', 2, 80); plantAt(world, 1, 'lettuce', 1, 70); plantAt(world, 2, 'carrot', 1, 60);
    plantAt(world, 3, 'tomato', 2, 80); plantAt(world, 4, 'tomato', 3, 90); plantAt(world, 5, 'sunflower', 2, 50);
    plantAt(world, 6, 'carrot', 3, 85); plantAt(world, 7, 'lettuce', 0, 40); plantAt(world, 8, 'tomato', 1, 65);
    plantAt(world, 9, 'sunflower', 4, 75); plantAt(world, 10, 'carrot', 2, 55); plantAt(world, 11, 'lettuce', 2, 80);
    plantAt(world, 12, 'tomato', 4, 90); plantAt(world, 13, 'sunflower', 1, 45); plantAt(world, 14, 'carrot', 0, 30);
    plantAt(world, 15, 'lettuce', 1, 70);
    world.day = 4;
    world.coins = 86;
    world.seeds = { lettuce: 3, carrot: 2, tomato: 4, sunflower: 1 };
    world.harvest = { lettuce: 2, carrot: 1, tomato: 0, sunflower: 0 };
    world.tool = 'water'; world.selectedCrop = 'tomato';
    world.mouseX = 560; world.mouseY = 300;
    world.weather = 'sunny'; world.forecast = 'rain';
    world.message = 'Hari ke-4 Musim Semi — tomat dan bunga matahari tumbuh subur. Siram yang masih kering!';
    world.screen = SCREEN_PLAY;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'harvest') {
    tillAll(world);
    plantAt(world, 0, 'tomato', 4, 80); plantAt(world, 1, 'tomato', 4, 85); plantAt(world, 2, 'sunflower', 5, 70);
    plantAt(world, 3, 'carrot', 3, 80); plantAt(world, 4, 'carrot', 3, 75); plantAt(world, 5, 'lettuce', 2, 90);
    plantAt(world, 6, 'sunflower', 5, 65); plantAt(world, 7, 'tomato', 3, 80); plantAt(world, 8, 'lettuce', 2, 85);
    plantAt(world, 9, 'carrot', 2, 60); plantAt(world, 10, 'tomato', 4, 88); plantAt(world, 11, 'sunflower', 3, 55);
    world.day = 6;
    world.coins = 124;
    world.seeds = { lettuce: 2, carrot: 4, tomato: 1, sunflower: 2 };
    world.harvest = { lettuce: 3, carrot: 2, tomato: 4, sunflower: 1 };
    world.tool = 'harvest'; world.selectedCrop = 'tomato';
    world.weather = 'cloudy'; world.forecast = 'sunny';
    world.message = 'Panen raya! Tomat dan bunga matahari sudah matang — klik untuk memanen, lalu Jual Panen.';
    world.screen = SCREEN_PLAY;
    return { screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    tillAll(world);
    plantAt(world, 0, 'sunflower', 1, 60); plantAt(world, 1, 'tomato', 2, 70); plantAt(world, 2, 'carrot', 1, 50);
    plantAt(world, 3, 'lettuce', 0, 40); plantAt(world, 4, 'sunflower', 0, 55);
    world.day = 7;
    world.coins = 148;
    world.seeds = { lettuce: 2, carrot: 2, tomato: 2, sunflower: 3 };
    world.daySummary = { day: 7, season: 'Musim Semi', weather: 'Cerah', grown: 9, withered: 0, harvested: 6, earned: 42, nextWeather: 'Hujan' };
    world.seasonSummary = { coins: 148, goal: 200, season: 'Musim Panas' };
    world.weather = 'sunny'; world.forecast = 'rain';
    world.screen = SCREEN_SEASONEND;
    return { screen: SCREEN_SEASONEND };
  }
  // start (default): fresh garden, title screen, a few tilled plots.
  world.tool = 'hoe';
  useTool(world, 0); useTool(world, 1); useTool(world, 2); useTool(world, 6);
  world.tool = 'seed'; world.selectedCrop = 'lettuce';
  useTool(world, 0); useTool(world, 1);
  world.tool = 'water';
  waterAt(world, 0, 80); waterAt(world, 1, 70);
  world.weather = 'sunny'; world.forecast = 'cloudy';
  world.screen = SCREEN_TITLE;
  return { screen: SCREEN_TITLE };
}
