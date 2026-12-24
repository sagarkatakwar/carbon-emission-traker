// Demo-mode data source. Produces made-up readings in the same shape as a
// ThingSpeak feed, so script.js does not care which one it is talking to.
//   field1 soil moisture %   field2 light %   field3 light warning   field4 overwatering
//
// The warning limits below are my demo assumptions. On the real device the
// flags were calculated before upload, and that firmware is not in this repo.
const DEMO_LIGHT_LIMIT = 85;
const DEMO_OVERWATER_LIMIT = 80;
const DEMO_WATER_BELOW = 32;
const DEMO_STEP_MINUTES = 30; // simulated time between two points

function createSimulator(seed = 7) {
  // Small seeded random generator, so every page load shows the same run.
  let s = seed;
  const rand = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const noise = size => (rand() + rand() + rand() - 1.5) * size;
  const clamp = v => Math.min(100, Math.max(0, v));

  const time = new Date();
  time.setHours(6, 0, 0, 0);
  let soil = 35;
  let cloud = 0.9;
  let entryId = 0;

  function next() {
    const hour = time.getHours() + time.getMinutes() / 60;
    const sun = Math.max(0, Math.sin(Math.PI * (hour - 6) / 13));

    // Cloud cover drifts slowly; an LDR still reads a few percent at night.
    cloud = Math.min(1, Math.max(0.55, cloud + noise(0.08)));
    let light = clamp(3 + 88 * sun * cloud + noise(2));

    // Soil dries faster in strong light and jumps when someone waters it.
    soil -= 0.25 + 0.65 * sun * cloud;
    if (soil < DEMO_WATER_BELOW) soil = 68 + rand() * 20;
    let soilReading = clamp(soil + noise(1.2));

    // Occasional bad readings: a spike, or a value that never arrives.
    if (rand() < 0.015) soilReading = clamp(soilReading + (rand() < 0.5 ? -15 : 15));
    if (rand() < 0.015) light = clamp(light + 30);
    const soilLost = rand() < 0.02;
    const lightLost = rand() < 0.02;

    const feed = {
      created_at: time.toISOString(),
      entry_id: ++entryId,
      field1: soilLost ? null : soilReading.toFixed(1),
      field2: lightLost ? null : light.toFixed(1),
      field3: light > DEMO_LIGHT_LIMIT ? '1' : '0',
      field4: soil > DEMO_OVERWATER_LIMIT ? '1' : '0'
    };
    time.setMinutes(time.getMinutes() + DEMO_STEP_MINUTES);
    return feed;
  }

  const history = Array.from({ length: 20 }, next);
  let first = true;
  return {
    // Same shape as the ThingSpeak response: the last 20 entries.
    read() {
      if (!first) {
        history.push(next());
        history.shift();
      }
      first = false;
      return { feeds: history.slice() };
    }
  };
}
