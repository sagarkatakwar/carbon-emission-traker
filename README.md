# Soil and light dashboard

A web page that charts soil moisture and light level from a plant sensor, and warns when the plant is overwatered or gets too much light. My team, Data Dynamos, made it for Prototype Hackathon 2.0 in April 2025.

**Demo mode: simulated data, original hardware is no longer connected.**

![Dashboard in demo mode, with one chart for soil moisture and one for light. A yellow bar at the top says the data is simulated.](docs/demo.png)

## How it works

```
soil sensor + LDR  ->  board  ->  ThingSpeak channel  ->  this page
```

The page only reads ThingSpeak. The board did the warning logic and uploaded the result:

| ThingSpeak field | Meaning |
|---|---|
| field1 | Soil moisture, % |
| field2 | Light, % |
| field3 | 1 when there is too much light |
| field4 | 1 when the soil is overwatered |

## Hardware

The firmware was never uploaded here, so I still need to fill this in.

| Part | Model | Pin |
|---|---|---|
| Board | TODO: ask Sagar | |
| Soil moisture sensor | TODO: ask Sagar | TODO: ask Sagar |
| LDR | TODO: ask Sagar | TODO: ask Sagar |

## Run it

```
python -m http.server 8000
```

Open http://localhost:8000. It starts in demo mode. The browser console shows a 404 for `config.js`, which is expected.

To use a real channel, copy `config.example.js` to `config.js`, then add your channel ID and Read API Key. Anyone who can open the page can read that key, so never put a Write key there.

## What demo mode does

`simulator.js` returns data in the same format as ThingSpeak. Soil dries slowly, faster in strong light, and jumps when it gets watered. Light follows the sun with some cloud. Now and then a reading spikes or goes missing. Each new point is 30 simulated minutes.

The demo warns above 85% light and 80% moisture. I picked those limits for the demo. They are not the ones from the real device.

## Limitations

- Not tested on hardware since the 2026 cleanup.
- The water cost assumes 1 litre per overwatering. Nothing measures it.
- The CO2 figure uses 0.298 kg per cubic metre of water. TODO: ask Sagar for the source.
- The original page used 0.298 kg per *litre* and counted overwatering as water *saved*. Both were mistakes and are fixed.

## Credits

Team Data Dynamos. TODO: ask Sagar for teammates' names and who did what.
