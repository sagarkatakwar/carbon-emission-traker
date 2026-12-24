# Soil and light dashboard

A web page that charts soil moisture and light level from a plant sensor, and warns when the plant is overwatered or gets too much light. It was a team project for Prototype Hackathon 2.0 in April 2025.

**[Open the live demo](https://sagarkatakwar.github.io/soil-light-monitor/)** or see [my other projects](https://sagarkatakwar.github.io).

> Demo mode: simulated data, original hardware is no longer connected.

![Pipeline: a soil probe and a light sensor feed an ESP32, which sends four fields to ThingSpeak. The web page turns them into two charts, a warning and a water estimate. Demo mode replaces the hardware.](docs/pipeline.svg)

*Figure 1. From the plant to the page. The top left part is the original hardware, which is no longer connected. Demo mode sends simulated data down the same path.*

![Dashboard in demo mode, with one chart for soil moisture and one for light. A yellow bar at the top says the data is simulated.](docs/demo.png)

## Results

I have no accuracy numbers for the sensors. The firmware is gone and the hardware is no longer connected, so I can't measure them now. What you can check is the page itself, which runs the same code on simulated and real readings.

## How it works

The ESP32 read both sensors, did the warning logic and uploaded the result to ThingSpeak. The page only reads it back:

| ThingSpeak field | Meaning |
|---|---|
| field1 | Soil moisture, % |
| field2 | Light, % |
| field3 | 1 when there is too much light |
| field4 | 1 when the soil is overwatered |

The hardware was an ESP32 board, an LDR for light, and an [FC-28](https://makerbazar.in/products/soil-moisture-sensor), a resistive two-probe soil sensor with an LM393 comparator board.

In demo mode, `src/simulator.js` returns data in the same format as ThingSpeak. Soil dries slowly, faster in strong light, and jumps when it gets watered. Light follows the sun with some cloud. Now and then a reading spikes or goes missing. Each new point is 30 simulated minutes.

## What went wrong first

The original page multiplied by 0.298 kg of CO2 per *litre* of water. The number is per cubic metre, so the result was a thousand times too high. It also counted overwatering as water *saved*. Both are fixed.

## Run it

```
python -m http.server 8000
```

Open http://localhost:8000. It starts in demo mode. The browser console shows a 404 for `configs/config.js`, which is expected.

To use a real channel, copy `configs/config.example.js` to `configs/config.js`, then add your channel ID and Read API Key. Anyone who can open the page can read that key, so never put a Write key there.

## Files

| File | What it does |
|---|---|
| `src/script.js` | Reads the data, then draws the charts, warnings and water estimate |
| `src/simulator.js` | Makes the demo data |
| `configs/config.example.js` | Settings for a real ThingSpeak channel |
| `docs/pipeline.py` | Draws Figure 1 |

## Limits

- I no longer have the firmware, the pin numbers or a photo of the device. This repo is only the web page, and it has not been tested on hardware since the 2026 cleanup.
- The demo warns above 85% light and 80% moisture. I picked those limits for the demo. They are not the ones from the real device.
- The FC-28 passes current through bare metal probes, so they corrode in wet soil. I would use a capacitive sensor next time.
- The water cost assumes 1 litre per overwatering. Nothing measures it.
- I no longer have the source for the CO2 number. It is inside the 0.149 to 0.344 range of the UK government factors for [water supply](https://www.climatiq.io/data/emission-factor/60a84a02-89eb-473c-94bf-3dde9b6b5364), but those are not for India.

## Credits and license

There is no license yet, so please ask me before reusing the code.
