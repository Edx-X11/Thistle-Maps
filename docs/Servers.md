# Servers and privacy

Thistle Maps has no server of its own, no account and no counting. Your places, tracks, recent places, home and work, offline areas and lenses are kept by your browser, on your device. **Settings, Delete everything** clears them all.

Some things can't be done on your device, so it asks free public services. Like any website, they see your internet address and what was asked.

| When you | It asks | And sends |
|---|---|---|
| Move the map | [OpenFreeMap](https://openfreemap.org) | Which squares of map to draw |
| Look for a kind of place, or open a place | [Overpass](https://overpass.private.coffee), run by Private.coffee, or [dresel.systems](https://ovp.dresel.systems) when that's busy | The kind, and the edges of the map to within 100 metres or so. For a place, its OpenStreetMap number |
| Switch on live buses and trains, open a stop, or ask for a bus or train | [Transitous](https://transitous.org) | The edges of the map, the stop, or the two ends of your trip |
| Open a place, or look for a kind of place | [Mangrove](https://mangrove.reviews), for reviews | The place's name and spot, or the area |
| Publish a review | Mangrove | Your stars, words, the name you typed if any, and a key made on your device so your reviews can be told apart. Everyone can see it, and Thistle Maps can't take it back |
| Open a place with a Wikipedia page | Wikipedia, and sometimes Wikidata | Which page |
| Move the map, with the weather in the corner | [Open-Meteo](https://open-meteo.com/) | The middle of the map, to within a kilometre or so. Settings turns it off |
| Press See how busy it is | Google, in a new tab | The place's name and address |
| Switch on satellite | [EOX](https://maps.eox.at), and the mapping office of the country you're looking at | Which squares to show |
| Open street photos | [Panoramax](https://panoramax.fr) | The spot you picked |
| Press Google Street View | Google, in a new tab | The spot you picked |
| Search or drop a pin | [Photon](https://photon.komoot.io), by komoot | Your words, and about where the map is (to within 100 metres or so). For a pin, the exact spot |
| Ask for directions, hills on a way, or how far you can get | [Valhalla](https://valhalla1.openstreetmap.de), by FOSSGIS | The places on your route |
| Switch on hills | [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/), on Amazon | Which squares of land to shade |
| Press **Look on OpenTable** | [OpenTable](https://www.opentable.com), in your browser | The place's name and spot, the time, and how many of you |
| Use a lens that names a site | That site | Whatever the lens says |

Where you are is only used when you've allowed it in your browser: to start the map there, when you press the location button, search for something near me, choose **Where you are**, or press **Go**. It goes nowhere unless you ask for directions from there.

A shared link keeps the place after the `#`, which browsers don't send to the website.

## Being fair to them

These are shared by everybody and mostly run on donations. Thistle Maps asks one thing at a time, waits a second between directions, and keeps to OpenFreeMap's limits for offline areas: 3,000 pieces and 50 MB at once, four at a time, only when you ask.

## Using your own

**Settings, Use other servers** takes the address of your own copy of any of them:

- Map: an OpenFreeMap-style server with `/planet`, `/fonts` and `/sprites/ofm_f384`
- Search: Photon
- Directions: Valhalla
- Kinds of place: Overpass
- Street photos: Panoramax
- Buses and trains: MOTIS
- Reviews: Mangrove
- Weather: Open-Meteo
- Satellite: any address with `{z}`, `{x}` and `{y}` in it, with your own key if it needs one
- Hills: Terrarium tiles at `/{z}/{x}/{y}.png`
