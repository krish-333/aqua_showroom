# The Bath Gallery

A React and Three.js walkthrough of a virtual Jaquar bathroom showroom. The room is an original design. Its layout does not represent a surveyed store, and the demo makes no claim about dealer accreditation.

## Run locally

Use Node.js 22.12+ or 24 and npm.

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

The Vite server runs the photo and model routes for local testing. Vercel builds the static application in `dist` and serves the two API handlers. The included product catalogue and the model packs work without a database or API key. Product photos require access to Jaquar's servers. The Vercel build also caches the most visible photos locally.

## Walkthrough

Drag to look around, tap a floor point to walk, or use the arrow keys, WASD and the mobile joystick. Select a plus marker or a fitting, drag to inspect the shape, then use the photo tab for the manufacturer image. The room stays mounted while the product drawer is open. The catalogue lists a representative card per family with an individual swatch for each finish. A shared link containing a SKU opens that particular product.

Choose **View in showroom** on a product to stage its selected finish on the centre island. The camera moves into position, and you can walk around the display. Tap the fitting or Details to reopen it. The centre control frames the item again and the cross restores the original bath display. Models use a uniform display scale and preserve their proportions. This feature requires WebGL.

Favourites and the bag are local to this browser. Visitors can export quantities, product codes and source links for a dealer quote. No customer data is submitted, no orders are placed and no payments are taken.

## Coverage on 14 December 2026

| Source | Count |
| --- | ---: |
| Distinct India bath catalogue product codes | 5,199 |
| Product codes with a Jaquar photo reference | 5,198 |
| Exact model code matches after punctuation and case normalization | 922 |
| Same product code with the finish segment removed | 2,698 |
| Illustrative 3D estimates | 1,579 |
| Distinct bundled manufacturer geometries | 951 |

The build generates [a CAD request list](https://aquashowroom.vercel.app/cad-request.csv) with the 732 families using estimates and [a full coverage report](https://aquashowroom.vercel.app/model-coverage.csv) with one row per code. The first file groups finish variants to simplify requests for manufacturer geometry. The second includes source links and the missing photo reference.

The catalogue combines the published English bath sitemap and category listings at [Jaquar India](https://www.jaquar.com/en/jaquar-products). Entries are deduplicated by product code. Product page IDs alone are insufficient because several finishes can share one ID. The photograph for SPJ-GRF-10429PM was a placeholder at source, so it opens on the finish-adjusted manufacturer model. Availability and dealer pricing are outside this snapshot.

The geometry source is [Jaquar and Company Pvt. Ltd. on 3D Warehouse](https://3dwarehouse.sketchup.com/by/jaquar). Source model pages are linked from the viewer. The catalogue uses simplified geometry with simulated finishes. A code match is not a physical measurement or certification of the mesh. The 3D estimate tab builds an approximate shape using listing information and product-family rules. Use manufacturer drawings for installation and ordering. Never use this scene for clearance measurements.

## Assets and maintenance

- The catalogue rows in `public/products.json` store a stable application ID, SKU, name, description, category, URL suffix, image filename, model key, match class, family and a reserved price field.
- A match class of 2 means a full normalized SKU match, 1 means a finish variation and 0 selects the estimate. Update all row metadata and source indexes together when importing a revised catalogue.
- `data/photos.json` and `data/models.json` restrict API requests to known manufacturer files. The public provenance table maps model keys to source IDs and names.
- `public/gallery.glb` contains the room fittings. The catalogue packs under `public/models` contain meshopt-compressed GLBs indexed by filename, byte offset and byte length in `public/geometry.json`. The viewer requests a byte range, with a local slice fallback for servers returning the full pack. Only the selected product is decoded.
- The room loads on demand with saved desktop and mobile views for web browsers without WebGL. Rendering pauses when idle and when a drawer is open. Static geometry is grouped by material. The mirror and floor use planar reflection passes.
- `npm test` decodes the local GLBs, checks dimensions and byte offsets, validates catalogue links between indexes and constructs each illustrative mesh. It does not validate the physical accuracy of the geometry or test remote photo availability.
- The name, logo, photographs and catalogue content are from Jaquar. Verify the dealer's brand and distribution permissions before commercial use. The demo does not include a dealer identity, checkout credentials or customer tracking.

The marble, walnut, plaster, indoor environment and plants come from Poly Haven's CC0 collection. Source assets are [White Marble](https://polyhaven.com/a/white_marble), [Walnut Veneer](https://polyhaven.com/a/walnut_veneer), [Plaster Grey 04](https://polyhaven.com/a/plaster_grey_04), [Modern Bathroom](https://polyhaven.com/a/modern_bathroom), [Potted Plant 01](https://polyhaven.com/a/potted_plant_01) and [Potted Plant 02](https://polyhaven.com/a/potted_plant_02).
