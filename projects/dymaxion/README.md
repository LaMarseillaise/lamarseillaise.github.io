# A world, unfolded

An interactive Gray–Fuller / AirOcean map at `/projects/dymaxion/`. Andur proposed
moving an edge or vertex of a regular icosahedron over the globe. The implementation
and checks were developed with AI assistance. All vertices move together: there
is no independent vertex deformation or irregular-face mode.

## Interaction and models

Load `explorer.mjs` and add `<dymaxion-explorer></dymaxion-explorer>`. Each instance
owns its orientation, viewpoint, endpoints and Shadow DOM. Land data is fetched
once per module from the same origin. No remote service, account, geolocation,
storage, build step or UI framework is required at runtime. Serve the directory
over HTTP; ES modules and the coastline fetch are not intended for `file:` URLs.

- Drag a vertex or any point on a gold edge to apply a shortest rigid rotation.
  Grabbing an edge preserves the grabbed point, avoiding a jump to its midpoint.
- Numeric controls place a vertex or edge midpoint exactly; twist rotates around
  that anchor. Moving a point leaves one rotational degree of freedom.
- Dragging the background changes only the camera. Reset restores the mesh's
  reference Fuller orientation and preserves camera and distance endpoints.
- Latitude/longitude forms provide keyboard alternatives to every drag and pick.
  Small globe handles have larger invisible edge hit regions; the numeric controls
  remain the accessible alternative at narrow sizes.
- Select A/B to pick endpoints on either view; blank spaces in the net are rejected.
  A spherical great-circle route is clipped at face cuts. Antipodes use one
  deterministic half great circle from the infinitely many shortest routes.
- Distances use the haversine formula with R = 6371.0088 km and, separately,
  GeographicLib's WGS84 inverse geodesic. The red line represents only the sphere.
  Ellipsoidal distance is not terrain distance. Neither number changes when the
  frame rotates. Input latitude is ±90°, longitude ±180°.

`model.mjs` contains pure vector/quaternion operations and the regular topology.
The quaternion maps canonical icosahedral vertices to Earth coordinates; its
inverse rotates geography into the projection's frame. Euler conversion handles
the polar singularity without dividing by a nearly zero cosine. Faces, cuts and
projection are not reconstructed independently: the bundled D3 AirOcean geometry
provides the established layout, including subdivided panels within some faces.

This is the Gray–Fuller transformation, **not** the gnomonic projection of a sphere
onto an icosahedron. It is neither conformal nor equal-area. The page explains the
remaining distortion, disconnected cuts, variable north directions and simplified
Earth/coastline models, and links the underlying sources.

## Bundled code and data

- `vendor/versions.json`: exact dependency versions, bundler version and SHA-256
  of the runtime bundle. `vendor/LICENSES.txt`: complete third-party licenses.
- `vendor/geometry-entry.mjs.txt`: readable bundle entry, exporting D3 geographic
  operations and the GeographicLib WGS84 distance wrapper.
- `land-source.json`: pinned Natural Earth source, original hash and processing.
  The public-domain 1:110m polygons have properties/bboxes stripped and complete
  rings reversed where necessary for D3's small-polygon winding. Coordinates
  remain unchanged. No map tiles or external requests are used.
- `../../assets/images/projects/dymaxion.svg`: static preview generated from these
  same data and the reference projection, not a separately sourced image.

To rebuild the vendor bundle, install the versions in `versions.json` into a
temporary directory, copy `geometry-entry.mjs.txt` there as `geometry-entry.mjs`,
then run esbuild with `--bundle --format=esm --minify --legal-comments=inline`.
Check the resulting hash and renew the version/license manifest if dependencies
change. Dependencies are pinned deliberately; no npm install runs on page load.

## Verification

From the repository root:

```sh
node projects/dymaxion/check.mjs
python3 scripts/check-site.py
```

`check.mjs` checks 12/30/20 topology, five neighbors per vertex, equal edge lengths,
equal spherical face areas, quaternion/D3 rotation agreement including pole
singularities, anchor placement/twist invariants, haversine versus D3's independent
angular-distance implementation, known WGS84 equatorial/meridional/antipodal
distances, invalid input, land winding, and projection round trips and finite
land paths across multiple orientations. On December 17, 2026, all 5,137 numerical
comparisons and the additional assertions passed.

Isolated Chromium interaction checks on December 17 covered numeric and keyboard
controls; real pointer dragging of vertices, edges and viewpoint; reset; distance
invariance; antipodes; point picking and blank-net rejection; invalid latitude;
320/375/768/1440px layouts without horizontal overflow; 200% text; forced colors
and reduced motion; JavaScript-disabled fallback; and no browser errors.
Axe-core 4.11.0 reported zero WCAG 2 A/AA, WCAG 2.1 AA and best-practice
violations in the loaded page. Component isolation, reconnect preservation and
coastline-load failure were also exercised. These checks do not constitute a screen-reader or every-browser certification.

The interaction script is retained as `check-browser.cjs`. Install Playwright
outside the repository, serve the site locally, and set `PLAYWRIGHT_MODULE` to
its module path if it is not on the Node resolution path. Optional `BASE_URL`
(default `http://127.0.0.1:8772`) and `ARTIFACT_DIR` configure the run.

The explanatory text stays readable without JavaScript. Coastline load failure
reports the failure while leaving geometry and distance controls working.

## Scope for a later iteration

The unfolding/cuts remain fixed while the frame rotates. Choosing a different
face-adjacency tree, animated folding, distortion heatmaps, and saved/shareable
orientations are separate additions. Moving a regular frame cannot independently
place arbitrary pairs of vertices: their separation must remain unchanged.
