# joulu26

## Korvatunturi · Santa’s Sleigh

Drive or fly a team of four reindeer across a miniature 3D Lapland. The elves load presents at the toy factory in Korvatunturi. Every trip starts in the village. Follow the lanterns and the gold arrow to Rovaniemi, Sodankylä and Kemijärvi for three, four and five deliveries respectively. The distances and town layouts are fictional.

## Play

Open the standalone `exports/Korvatunturi.html` in a current WebGL 2 browser, or run the editable version from this folder with `python3 -m http.server 8181 --bind 127.0.0.1` and visit [localhost](http://127.0.0.1:8181/).

| Action | Desktop controls |
| --- | --- |
| Accelerate and reverse | W and S or ↑ and ↓ |
| Steer | A and D or ← and → |
| Climb and descend | Hold Space or C |
| Boost | Hold Shift while accelerating |
| Deliver | Press E when the green prompt appears |
| Look around | Drag the view with the mouse |
| Pause and access restart | Esc or P |
| Toggle music and sound | M |

Release Space to hold altitude above the snow. Hold C to land. For the first trip you can follow the road straight out of the village. For later trips, climb above the roofs before turning toward the arrow. Within 20 metres of a marked house, you can deliver at any altitude. Try collecting all five gold stars on each route. They form an arc above the lanterns. Finish times and sound preference are stored in your browser when local storage is available.

The sky cycles through night, dawn, day and sunset every 210 seconds of active play. The renderer targets 60 fps and adjusts resolution under load. Performance depends on your device. Landscape orientation works best with the basic touchscreen controls.

## Publish on GitHub Pages

1. Put the contents of `exports/github-pages.zip` in the root of a GitHub repository, with `index.html` at the top level. You can also use this source tree directly.
2. In **Settings → Pages**, choose **Deploy from a branch**, select the branch containing the game and **/(root)**, then save.
3. Open the URL GitHub displays after it deploys.

Everything uses relative URLs. Project pages under a repository subpath work without a build step, external scripts, a backend or API keys.

## Development

- Edit the ES modules in `src/`, the HUD in `index.html` and `style.css`, or the icon in `gift.svg`.
- Run `node --test tests/routes.mjs` with Node 22.12 or newer to exercise the simulation and delivery layouts.
- Run `python3 tools/pack.py` to regenerate the GitHub Pages ZIP and the offline single-file edition. Both use only files in this tree. The generated exports are ignored by Git.

The models, sky shaders and procedural music are original. Three.js r179 is bundled under the [MIT license](vendor/three-LICENSE.txt). [Fraunces](fonts/fraunces-LICENSE.txt) and [Nunito](fonts/nunito-LICENSE.txt) are bundled under the SIL Open Font License.
