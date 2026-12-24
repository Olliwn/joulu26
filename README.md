# Ylläs · Santa’s Sleigh

Drive Santa’s sleigh through Äkäslompolo or fly above the seven fells of Ylläs with four reindeer. Every ride starts at **Jounin Kauppa**. A rotating day and night cycle brings out the northern lights over the snowy landscape.

## Play

At the shop, browse the rounds with **←** and **→**, then press **Enter** or select **Start round**. Follow the gold arrow to each destination in order and press **E** when the delivery prompt appears. For the **Seven Fells Challenge**, select **Fly the fells** and pass over the marked summits in order. Each summit registers automatically.

Look for a gold star on each of the first five legs. When you finish, choose **Scenic return** to steer back to Jounin Kauppa or **Instant return to shop** to pick another round immediately. The browser saves your best times and sound preference when local storage is available.

| Round | Stops | Highlights |
| --- | ---: | --- |
| Village Christmas | 5 | Kaulavaara, Helukka and Navettagalleria |
| Forest Express | 5 | Kellokas, Kesänkijärvi and forest huts |
| Across the Fell | 6 | Ylläs North, Ylläs South and Ylläsjärvi |
| Northern Lights | 5 | Kutujärvi, Kotamaja and Karhukota |
| Wilderness Christmas | 5 | Pyhäjärven tupa, Aakenustupa and Villenkämppä |
| Seven Fells Challenge | 7 | Every summit from Kuertunturi to Yllästunturi |

Choose **Free roam** to explore without deliveries. Open the map and click or tap anywhere inside the mapped area to set a waypoint. Open it again to move or clear the waypoint.

### Controls

| Action | Keyboard and mouse |
| --- | --- |
| Drive forward or reverse | W / S or ↑ / ↓ |
| Turn left or right | A / D or ← / → |
| Climb or descend | Hold Space / C |
| Boost | Hold Shift while driving forward |
| Deliver | E |
| Look around | Drag the scene |
| Open or close the map | M |
| Toggle music and sound | N |
| Pause or resume | Esc or P |

Release Space to hold your height above the terrain. Hold C to land. On the ground, the arrow follows nearby roads and ski trails where possible. Ski trails raise the sleigh’s top speed by 20% and help it follow bends. In flight, the arrow points directly toward the next stop. The summit challenge also uses direct guidance.

On a phone or tablet, steer with the left thumbstick and use **Fly**, **Land**, **Boost** and **Deliver** on the right. Drag the scene to look around. Tap the map, sound or pause icon for the other controls.

### Trail map

North is up. The gold arrow shows your heading. Numbered markers show the delivery order, a check marks each completed stop and a gold line traces your route. Drag or use the arrow keys to pan. Pinch, scroll or use **+** and **−** to zoom. The arrow button or **Home** recentres the sleigh. The four-corner button shows the entire area.

The scale bar uses real-world distances. The direction arrow and waypoint readout use miniature distances. The playable region covers about 16 × 30 km of Finnish Lapland at 1:7.5 scale. The map uses real elevation measurements and mapped roads, lakes, ski trails and landmarks. The game simplifies the geography and adds fictional scenery and routes. Use an up-to-date local map for outdoor travel.

## Run locally or offline

Use a current browser with WebGL 2, import maps and gzip decompression streams. The game includes its models, music, fonts, map data and JavaScript dependencies. It needs no API keys or live map service.

To work on the game, run this command in the project root and open [localhost:8181](http://127.0.0.1:8181/).

```sh
python3 -m http.server 8181 --bind 127.0.0.1
```

Run `node --test tests/routes.mjs` with Node 22.12 or newer to check terrain, lane clearance, navigation, flights and returns.

To make the two release files, run the following command with Python 3. The packer uses only the standard library.

```sh
python3 tools/pack.py
```

- **`exports/Yllas.html`** opens directly in a browser and works offline.
- **`exports/github-pages.zip`** contains the static site with `index.html` at its root.

## GitHub Pages

[Play Ylläs](https://olliwn.github.io/joulu26/yllas/) or [visit the original Korvatunturi game](https://olliwn.github.io/joulu26/).

Development happens on the `yllas` branch. GitHub Pages serves the root of `main`. To update the preview, extract the contents of `exports/github-pages.zip` into the `yllas/` directory on `main`, preserving relative paths. Commit and push just that directory. The root game stays in place.

## Refresh the geographic data

The generated modules in `data/` are included in this branch. Rebuild them only when you want to change the source data. The optional pipeline downloads a Finland-wide OpenStreetMap extract and elevation tiles. Allow several gigabytes for the cache and temporary files.

From the project root on macOS or Linux, run the following commands with Python 3.12.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r tools/requirements.txt
.venv/bin/python tools/extract.py .yllas-cache
.venv/bin/python tools/elevation.py .yllas-cache
.venv/bin/python tools/features.py .yllas-cache
```

- `extract.py` downloads the Geofabrik Finland extract and selects nearby OpenStreetMap features. It reuses an existing `finland.osm.pbf` in the cache. Use a fresh cache directory for a newer snapshot.
- `elevation.py` generates `terrain.js` on a 15 m grid and `horizon.js` on a 240 m grid. The terrain grid is rotated 32° in ETRS-TM35FIN coordinates.
- `features.py` creates `features.js` with the route network, places, water mask, buildings and delivery rounds. Review the selected OpenStreetMap feature IDs if a newer snapshot changes a landmark.

Check the rounds and map after any refresh, update the snapshot date in [CREDITS.txt](CREDITS.txt) and repack both editions.

## Credits

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL 1.0. Local relief uses the National Land Survey of Finland’s 2019 elevation model under CC BY 4.0. The horizon uses Copernicus DEM GLO-90. See [CREDITS.txt](CREDITS.txt) for the full attribution, source links and modifications.

[Three.js](vendor/three-LICENSE.txt) is bundled under the MIT License. [Fraunces](fonts/fraunces-LICENSE.txt) and [Nunito](fonts/nunito-LICENSE.txt) use the SIL Open Font License 1.1.
