// Made by tools/build.mjs from the .rbis files next to it.
export const LENSES = [
 {
  "id": "weather-here",
  "name": "Weather here",
  "code": "// @name Weather here\n// @description Tap anywhere for the weather there now and tomorrow. Data from Open-Meteo\n// @net api.open-meteo.com\n\nfn words(code) {\n    if code == 0 { return \"clear sky\" }\n    if code <= 2 { return \"some cloud\" }\n    if code == 3 { return \"cloudy\" }\n    if code <= 48 { return \"fog\" }\n    if code <= 57 { return \"drizzle\" }\n    if code <= 67 { return \"rain\" }\n    if code <= 77 { return \"snow\" }\n    if code <= 82 { return \"showers\" }\n    if code <= 86 { return \"snow showers\" }\n    return \"thunder\"\n}\n\nmap.on(\"click\") { |p|\n    map.clear()\n    let answer = http.get(\"https://api.open-meteo.com/v1/forecast\", query: {\n        latitude: p.lat, longitude: p.lon, timezone: \"auto\", forecast_days: 2,\n        current: \"temperature_2m,weather_code,wind_speed_10m\",\n        daily: \"temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max\"\n    }).json()\n    let now = answer.current\n    let day = answer.daily\n    map.label(p, \"{now.temperature_2m}°  {words(now.weather_code)}\")\n    map.panel(\"Now {now.temperature_2m}°, {words(now.weather_code)}, wind {now.wind_speed_10m} km/h\\nTomorrow {day.temperature_2m_min[1]}° to {day.temperature_2m_max[1]}°, {words(day.weather_code[1])}, {day.precipitation_probability_max[1]}% chance of rain\\n\\nWeather data by Open-Meteo.com\")\n}\n\nmap.panel(\"Tap the map for the weather there.\")\n"
 },
 {
  "id": "walk-rings",
  "name": "Walking rings",
  "code": "// @name Walking rings\n// @description Tap anywhere to see about how far 5, 10 and 15 minutes' walk is, as the crow flies\n\nvar drawn = []\n\nmap.on(\"click\") { |p|\n    for ring in drawn { ring.remove() }\n    drawn = []\n    for minutes in [15, 10, 5] {\n        // a steady walk is about 80 metres a minute\n        drawn.push(map.circle(p, minutes * 80, color: \"#8fd6a5\", opacity: 0.12))\n        drawn.push(map.label(map.along(p, minutes * 80, 0), \"{minutes} min\"))\n    }\n}\n"
 },
 {
  "id": "pub-crawl",
  "name": "Pub crawl",
  "code": "// @name Pub crawl\n// @description Joins up the pubs on the map, nearest first. Zoom in to a few streets\n\nfn crawl() {\n    map.clear()\n    if map.zoom < 14 {\n        map.panel(\"Zoom in to see the pubs.\")\n        return\n    }\n    let left = map.find(\"pub\", \"bar\")\n    if len(left) == 0 {\n        map.panel(\"No pubs here. Sorry!\")\n        return\n    }\n\n    // start nearest the middle, then always go to the nearest one left, up to eight\n    var here = map.center\n    let walk = []\n    while len(left) > 0 and len(walk) < 8 {\n        var best = left[0]\n        for pub in left {\n            if map.distance(here, pub) < map.distance(here, best) { best = pub }\n        }\n        walk.push(best)\n        left.remove(best)\n        here = best\n    }\n\n    if len(walk) > 1 { map.line(walk, color: \"#f0a359\", width: 4, dashed: true) }\n    var n = 1\n    let names = []\n    for pub in walk {\n        map.pin(pub, \"{n}. {pub.name}\", color: \"#f0a359\")\n        names.push(\"{n}. {pub.name}\")\n        n += 1\n    }\n    map.panel(names.join(\"\\n\"))\n}\n\ncrawl()\nmap.on(\"move\") { crawl() }\n"
 },
 {
  "id": "sit-down",
  "name": "Somewhere to sit down",
  "code": "// @name Somewhere to sit down\n// @description Marks benches, shelters, picnic spots, drinking water and toilets when you're zoomed in\n\nlet kinds = {bench: \"#8fd6a5\", shelter: \"#e0d08f\", picnic_site: \"#8fd6a5\", drinking_water: \"#8fb7e0\", toilets: \"#c9a3e0\"}\n\nfn look() {\n    map.clear()\n    var found = 0\n    for kind, color in kinds {\n        for spot in map.find(kind) {\n            map.pin(spot, spot.name, color: color)\n            found += 1\n        }\n    }\n    map.panel(map.zoom < 14 ? \"Zoom in to look for benches and toilets.\" : \"{found} found here.\")\n}\n\nlook()\nmap.on(\"move\") { look() }\n"
 },
 {
  "id": "codes-on-tap",
  "name": "Codes on tap",
  "code": "// @name Codes on tap\n// @description Tap anywhere for its Plus Code, grid reference and geohash\n\nmap.on(\"click\") { |p|\n    map.clear()\n    map.pin(p, map.code(p))\n    let grid = map.code(p, \"osgrid\")\n    let lines = [\"Plus Code  {map.code(p)}\", \"Geohash  {map.code(p, \"geohash\")}\", \"Maidenhead  {map.code(p, \"maidenhead\")}\"]\n    if grid != null { lines.push(\"OS grid  {grid}\") }\n    map.panel(lines.join(\"\\n\"))\n}\n"
 },
 {
  "id": "quiet-map",
  "name": "Quiet map",
  "code": "// @name Quiet map\n// @description Just land, water and the big roads. Good for thinking, or for a picture\n\nmap.hide(\"shops\")\nmap.hide(\"paths\")\nmap.hide(\"buildings\")\nmap.hide(\"rails\")\nmap.paint(\"water\", \"#5f8fa8\")\n"
 }
];
