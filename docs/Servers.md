# Servers and privacy

Thistle Maps has no server of its own, no account and no counting. Your places, tracks, recent places, offline areas and lenses are kept by your browser, on your device. **Settings, Delete everything** clears them all.

Some things can't be done on your device, so it asks free public services. Like any website, they see your internet address and what was asked.

| When you | It asks | And sends |
|---|---|---|
| Move the map | [OpenFreeMap](https://openfreemap.org) | Which squares of map to draw |
| Search, drop a pin, or look for cafés | [Photon](https://photon.komoot.io), by komoot | Your words, and about where the map is (to within 100 metres or so). For a pin, the exact spot |
| Ask for directions, hills on a way, or how far you can get | [Valhalla](https://valhalla1.openstreetmap.de), by FOSSGIS | The places on your route |
| Switch on hills | [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/), on Amazon | Which squares of land to shade |
| Use a lens that names a site | That site | Whatever the lens says |

Where you are is only used when you press the location button, choose **Where you are**, or press **Go**. It goes nowhere unless you ask for directions from there.

A shared link keeps the place after the `#`, which browsers don't send to the website.

## Being fair to them

These are shared by everybody and mostly run on donations. Thistle Maps asks one thing at a time, waits a second between directions, and keeps to OpenFreeMap's limits for offline areas: 3,000 pieces and 50 MB at once, four at a time, only when you ask.

## Using your own

**Settings, Use other servers** takes the address of your own copy of any of them:

- Map: an OpenFreeMap-style server with `/planet`, `/fonts` and `/sprites/ofm_f384`
- Search: Photon
- Directions: Valhalla
- Hills: Terrarium tiles at `/{z}/{x}/{y}.png`
