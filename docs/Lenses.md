# Lenses

A lens is a small RBIScript script that changes what the map shows. Open **Lenses** on the first screen, press **Write one**, and press **Run** to see it work.

```
// @name Codes on tap
// @description Tap anywhere for its Plus Code

map.on("click") { |p|
    map.clear()
    map.pin(p, map.code(p))
}
```

The lines at the top give its name and what it does. Use `var` for anything that changes later: `let` is for things that stay as they are.

## A place

Anywhere a lens needs a place, give it a table with `lat` and `lon`, or a list: `[55.86, -4.25]`.

## Looking at the map

| | |
|---|---|
| `map.center` | The middle of the map |
| `map.zoom` | How close it is: 5 is a country, 14 is a neighbourhood, 17 is a street |
| `map.box` | The edges: `south`, `west`, `north`, `east` |
| `map.dark` | True in a dark look |
| `map.find("pub", "bar")` | Places of those kinds on the map now, each with `lat`, `lon`, `name` and `kind`. Zoom in to 14 or more |
| `map.distance(a, b)` | Metres between two places |
| `map.along(p, 500, 90)` | The place 500 metres from `p`, going east (0 is north) |
| `map.code(p, "osgrid")` | A code for a place: `plus`, `osgrid`, `maidenhead`, `geohash` or `plain` |

Kinds follow OpenStreetMap: `cafe`, `restaurant`, `fast_food`, `supermarket`, `bench`, `toilets`, `drinking_water`, `library`, `museum`, `playground`, `bus_stop` and many more.

## Drawing

| | |
|---|---|
| `map.pin(p, "Tea", color: "#8fd6a5")` | A pin. Tapping it shows the words |
| `map.label(p, "5 min")` | Words on the map |
| `map.line([a, b, c], width: 4, dashed: true)` | A line |
| `map.area([a, b, c], opacity: 0.2)` | A filled shape |
| `map.circle(p, 400)` | A circle, 400 metres from the middle to the edge |
| `map.clear()` | Takes away everything this lens did |

Each drawing can be kept and taken away again: `let x = map.pin(p)`, then `x.remove()`. `x.on(:click) { |p| ... }` runs when a pin is tapped.

## Changing the map

`map.hide("shops")` hides part of the map, and `map.paint("water", "#5f8fa8")` recolours it. The parts are `land`, `water`, `woods`, `parks`, `buildings`, `motorways`, `roads`, `paths`, `rails`, `borders`, `shops` and `names`.

`map.go(p, zoom: 15)` moves the map. `map.panel("...")` shows a note beside it, and `map.toast("...")` a short message.

## When something happens

`map.on("click") { |p| ... }` runs when someone taps the map. `map.on("move") { ... }` runs when the map stops moving.

## Asking another site

Name the site at the top, and it can be asked:

```
// @net api.open-meteo.com

let answer = http.get("https://api.open-meteo.com/v1/forecast", query: {latitude: 55.86, longitude: -4.25, current: "temperature_2m"}).json()
map.toast("{answer.current.temperature_2m}°")
```

The site has to allow web apps to read it, and it must be `https`.

## Remembering things

`store.set("visits", 3)` and `store.get("visits", 0)` keep something for next time, on this device.

## What a lens can't do

It can't see your saved places, your searches or where you are. It can see where the map is and where you tap. It can't reach the page, and it can't talk to a site it hasn't named. Read a lens from someone else before you run it: if it names a site, that site could be told where you tap.
