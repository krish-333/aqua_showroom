# Jaquar manufacturer assets

| Fixture | SKU | Manufacturer source | Geometry |
| --- | --- | --- | --- |
| Queens Pillar Cock | QQT-CHR-7011 | [Product page](https://global.jaquar.com/en/basin-tap-chrome) | [Jaquar OBJ ZIP](https://global.jaquar.com/DownloadAttachment/7727) |
| Ornamix Prime 3-in-1 Bath & Shower Mixer | ORP-CHR-10125PM | [Product page](https://www.jaquar.com/en/single-lever-wall-mixer-3-in-1-system-chrome-3) | [Jaquar OBJ ZIP](https://www.jaquar.com/en/DownloadAttachment/7229) |

Firecrawl identified the manufacturer listings and attachment URLs. The OBJ archives contain geometry named for the listed SKUs. The Blender converter in `scripts/convert_jaquar_obj.py` exports centred, metre-scale GLBs and simplifies high-density meshes. Use rotation `-90` for the pillar tap and `0` for the mixer.

The basin, toilet, bath, and vanity still require manufacturer meshes. Jaquar's bath and sanitaryware pages exposed 2D CAD for the candidates checked. SketchUp's classic manufacturer listings exposed a sign-in step for downloads. The shower fitting here is a mixer.

This branch is a two-fixture preview. It contains only the manufacturer product meshes listed above.
