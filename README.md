<p align="center"><img src="web/icons/icon-192.png" alt="Thistle Maps icon" width="96"></p>

<h1 align="center">Thistle Maps</h1>

<p align="center">A free map with no account, no adverts and nobody following you.<br>Part of the <a href="https://github.com/Edx-X11/Thistle">Thistle</a> family, themed with <a href="https://github.com/Edx-X11/E_DX-Rose">E_DX Rose</a>.</p>

<p align="center"><a href="https://edx-x11.github.io/Thistle-Maps/"><b>Open Thistle Maps</b></a> · <a href="docs/Lenses.md">Write a lens</a> · <a href="docs/Servers.md">Servers and privacy</a></p>

<p align="center"><img src="docs/directions.png" alt="Walking directions across Glasgow" width="800"></p>

## What it does

- **Any kind of place, all on the map**: press Restaurants, Pharmacies or Cocktail bars, or type one of about 75 kinds ("sushi", "vet", "bookshop near me"). Nearest first, with opening hours and an Open now button.
- **Home, Work and shortcuts of your own**: one press for directions, or type "take me home". They stay on your device.
- **Reviews anyone can read and write**, with no account, from [Mangrove](https://mangrove.reviews), an open collection shared with other apps. Stars show in lists too.
- **About a place**: opening hours, phone, website, and the first lines of its Wikipedia page.
- **The weather in the corner**, with the next day and week a press away. It's the same forecast as [EDX Live Weather](https://github.com/Edx-X11/E_DX-s-weather-script).
- **Satellite**, with sharp aerial photos where a country shares its own: Austria, Belgium, Czechia, Estonia, Finland, France, most of Germany, Luxembourg, the Netherlands, Poland, mainland Portugal, Slovenia, Spain, Switzerland and the United States, and the cities of Bologna, Gothenburg and Stockholm.
- **Live buses, trains, trams and ferries** moving on the map, departures with delays at every stop. Tap one to see its whole route, its next stop and every stop after, or follow it along. There are also directions by public transport, wherever [Transitous](https://transitous.org) has the timetables.
- **Street photos** from [Panoramax](https://panoramax.fr), and one press to Google Street View when there aren't any.
- **Search** for places and addresses, or paste coordinates, a Plus Code, an OS grid reference, or a link from Google Maps, Apple Maps or OpenStreetMap.
- **Directions** on foot, by bike or by car, with stops on the way, a hill profile, and spoken turns as you go.
- **How far you can get** in 10 minutes to an hour from anywhere.
- **Your places** in lists with notes. They stay on your device, and go in and out as GPX, KML or GeoJSON.
- **Maps to take offline**, up to about the size of a city at a time.
- **Measure** a walk or a field.
- **Fares** where the operator publishes them, like in Paris. Where nobody does, a link to check, never a guess.
- **Book a table or a room**: the place's own booking page if it has one, its phone number, or OpenTable with your time and numbers filled in. Then put it in your calendar.
- **Thirty-three looks**, from Rose night to a classic map, a road atlas, high contrast, four Nordic ones and a few from code editors. You can mix your own, or have one by day and another by night. Hills and buildings in 3D if you like.
- **Colour vision help**: say whether red and green, blue and yellow, or all colours are hard to tell apart, and every look moves the ones that matter apart. Buses, trams and trains get a letter, and good and bad news get a mark.
- **Lenses**: small [RBIScript](https://github.com/Edx-X11/RBIScript) scripts that change what the map shows. Six are included, like the weather where you tap and a pub crawl. [Write your own](docs/Lenses.md).

<p align="center"><img src="docs/night.png" alt="Rose night, one of the thirty-three looks" width="800"></p>

<a id="get-it"></a>
## Get it

**[Open it in your browser](https://edx-x11.github.io/Thistle-Maps/)**, or [download the app](https://github.com/Edx-X11/Thistle-Maps/releases/latest):

| | |
|---|---|
| Android | `.apk`, or open the website in Chrome, then Menu, Add to Home screen |
| iPhone and iPad | Open the website in Safari, then Share, Add to Home Screen. There's an unsigned `.ipa` if you can sign apps yourself |
| macOS, Apple silicon and Intel | `.dmg` |
| Windows 10 and 11 | `setup.exe`, or a `.zip` that needs no installing |
| Linux | `.deb`, `.rpm`, Arch package, `.AppImage` or `.tar.gz`, for x64 and ARM |
| FreeBSD | `.tar.gz` |

They're the same map. The website always has the newest version; the apps start faster and open `geo:` links.

## What it doesn't do

There's no live traffic. How busy a place is comes from Google's own tracking, so that opens in Google Maps. Open reviews are young: many places don't have one yet. Free satellite pictures show fields and big buildings; they're only sharp close up in the countries listed above. The UK, Ireland, Italy outside two areas, Denmark, Norway and most of Sweden don't share theirs in a way an app like this can use. Opening hours are there when someone has added them to OpenStreetMap. Map data comes from OpenStreetMap, which is superb in some places and thin in others. If something's wrong, you can [fix it there](https://www.openstreetmap.org/fixthemap) for everyone.

Don't rely on it alone in the hills: take a paper map and a compass.

## Working on it

There's nothing to install or build. Serve the `web` folder and open it:

```
python3 -m http.server -d web 8000
```

After changing anything in `web`, run `node tools/build.mjs`, which packs the lenses and the offline file list. The tests are `node tests/codes.mjs` and `node tests/browser.mjs` (needs Playwright).

| Folder | What's in it |
|---|---|
| `web/js` | The app. `style.js` draws the map, `services.js` asks the servers, `lens.js` runs lenses, `codes.js` does the place codes |
| `web/lenses` | The lenses that come with it |
| `web/rbis` | RBIScript for browsers, shared with Thistle |
| `web/vendor` | [MapLibre GL JS](https://maplibre.org/), fetched by a workflow |
| `tests/real` | Real answers from the services, so tests run without them |

## Thanks

Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors. Map tiles by [OpenFreeMap](https://openfreemap.org), in the [OpenMapTiles](https://openmaptiles.org/) layout. Search by [Photon](https://photon.komoot.io). Directions by [Valhalla](https://valhalla.github.io/valhalla/), run by [FOSSGIS](https://www.fossgis.de/). Kinds of place and opening hours by [Overpass](https://wiki.openstreetmap.org/wiki/Overpass_API), run by [Private.coffee](https://private.coffee) and [dresel.systems](https://ovp.dresel.systems). Public transport by [Transitous](https://transitous.org/sources/), free for open-source, non-commercial apps. Reviews by [Mangrove](https://mangrove.reviews), CC BY 4.0. Weather by [Open-Meteo](https://open-meteo.com/), CC BY 4.0, free for non-commercial use. Satellite by [EOX](https://cloudless.eox.at), which is free for non-commercial use. Hills from [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/). Please [support OpenFreeMap](https://openfreemap.org) and [OpenStreetMap](https://supporting.openstreetmap.org/) if you can.

MIT licence, except `web/js/aerial.js`, which is adapted from the [Editor Layer Index](https://github.com/osmlab/editor-layer-index) and is [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). MapLibre GL JS has [its own](web/vendor/maplibre-LICENSE.txt).
