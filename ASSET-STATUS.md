# Jaquar fixture geometry

| Fixture | SKU | Product reference | Geometry |
| --- | --- | --- | --- |
| Queens Pillar Cock | QQT-CHR-7011 | [Jaquar](https://global.jaquar.com/en/basin-tap-chrome) | [Jaquar OBJ ZIP](https://global.jaquar.com/DownloadAttachment/7727) |
| Ornamix Prime 3-in-1 Bath & Shower Mixer | ORP-CHR-10125PM | [Jaquar](https://www.jaquar.com/en/single-lever-wall-mixer-3-in-1-system-chrome-3) | [Jaquar OBJ ZIP](https://www.jaquar.com/en/DownloadAttachment/7229) |
| JDR Thin Rim Basin | JDS-WHT-25907N | [Jaquar](https://www.jaquar.com/en/jaquar-designer-range-sanitaryware/washbasin-counter-top-thin-rim?Id=12222) | [Jaquar Midlands GLB](https://www.jaquarmidlands.com/planner/models/meshopt-2026-11-19/jdr-rectangular-basin/jdr-rectangular-basin.glb) |
| Opal Wall-Hung WC | OPS-WHT-15961BIUFSMTL | [Jaquar](https://www.jaquar.com/en/opal-3/tankless-wall-hung-wc-6) | [Jaquar Midlands GLB](https://www.jaquarmidlands.com/planner/models/meshopt-2026-11-19/opal-tankless-wc/opal-tankless-wc.glb) |
| Maze Square Hand Shower | HSH-CHR-1655 | [Jaquar](https://global.jaquar.com/en/single-function-square-shape-maze-hand-shower-chrome) | [Jaquar Midlands GLB](https://www.jaquarmidlands.com/planner/models/meshopt-2026-11-19/maze-hand-shower/maze-hand-shower.glb) |
| Arc Combi Whirlpool Bath | JWP-WHT-ARC190CX | [Jaquar](https://www.jaquar.com/en/whirlpools-bathtubs/bath-tub-arc-combi-system) | [Jaquar Midlands GLB](https://www.jaquarmidlands.com/planner/models/meshopt-2026-11-19/arc-whirlpool/arc-whirlpool.glb) |

Firecrawl located the manufacturer listings and the Jaquar Midlands bathroom planner. The Blender converter in `scripts/convert_jaquar_obj.py` simplifies and exports the two direct OBJ downloads as metre-scale GLBs. Use rotation `-90` for the pillar tap and `0` for the mixer.

The four Jaquar Midlands files are the planner's published Meshopt-compressed GLBs for the corresponding SKUs. Each local file matches the SHA-256 in the planner catalogue, recorded in `lib/products.json`. The renderer preserves asset scale and adjusts placement for display.

The wall panels, plinths and counters are showroom furnishings. A complete Jaquar vanity cabinet SKU and manufacturer mesh are still unverified, so the catalogue omits a vanity product.
