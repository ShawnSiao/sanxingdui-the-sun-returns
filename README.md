# Sanxingdui · The Sun Returns

[**Watch the film and explore the city**](https://shawnsiao.github.io/sanxingdui-the-sun-returns/) · [中文漫游](https://shawnsiao.github.io/sanxingdui-the-sun-returns/?lang=zh) · [Production prompt · EN / 中文](prompts/) · [Archaeology and film notes](Project.md)

What could a bronze mask see before it stood behind glass?

A first-time visitor follows nine white birds along the river in ancient Shu, in what is now Sichuan, China. When the drums start, the crowd steps back. By dusk, the visitor has found the nine birds again.

[![A procession moves through an avenue of woven banners in the imagined city of Sanxingdui.](docs/procession.jpg)](https://shawnsiao.github.io/sanxingdui-the-sun-returns/)

The 128-second film and the interactive city share the same 3D scene. Press **Explore** during the film to take control of the camera at that moment. There are 40 viewpoints across ten locations, with field notes in English and Chinese.

## Try a closer look

| Jump into the scene | What to try |
| --- | --- |
| [The bronze figure's hands](https://shawnsiao.github.io/sanxingdui-the-sun-returns/?view=hands) | Choose **Inspect hands**, then switch between **Ivory tusk** and **Empty hands**. Turn to the side. Do the two openings line up? |
| [The mask](https://shawnsiao.github.io/sanxingdui-the-sun-returns/?view=mask) | Move the slider to compare a freshly cast surface with a weathered patina. |
| [The tree](https://shawnsiao.github.io/sanxingdui-the-sun-returns/?view=birds) | Count the birds from the branches. Return to the river to see where the story began. |
| [Dusk](https://shawnsiao.github.io/sanxingdui-the-sun-returns/?view=fire) | Choose **Light the city** and watch the fires spread across the plain. |

For free flight, drag to look around, use **WASD** to move and **Q / E** to change height. On the riverbank, watch the egrets take flight. In the foundry, choose **Clay mould** to replay the work.

This is an independent, speculative reconstruction built with Codex and Three.js. It compresses distances and brings finds from different periods into one day. The positions of the objects, the ceremony and the connection between the living birds and the bronze birds are storytelling choices. The [object timeline](Project.md) and [credits](CREDITS.md) identify the evidence and conjectures.

## Run it locally

Use Node.js 24 with npm. All the maps, font glyphs and mixed audio for the web build are included.

```sh
npm ci
npm test
npm run pages
```

Open `dist/Sanxingdui.html` in a desktop browser with WebGL 2 and graphics acceleration. The standalone film works offline. External references need a connection. The standalone HTML is about 34 MB. The hosted version shows a preview while seven data files load in parallel. Shared links reuse the same assets. The [Pages workflow](.github/workflows/pages.yml) runs the tests and publishes `_site/` on pushes to `main`. Use `npm run build` for the standalone file alone.

The English narrator is an AI performance of a fictional visitor. Captions are on by default. **Export** renders the film in a compatible browser using WebCodecs. You can include the dialogue and object labels separately, or turn both off. Codec and resolution support depend on the device.

## Inside the project

- [Production prompt](prompts/) in [English](prompts/README.md#english) and [Chinese](prompts/README.md#中文) covers the timed shots, narration, 3D scene, interactions, export and acceptance tests.
- [World](world.js), [camera](flight.js) and [player](main.js) connect the scenes. [Field notes](places.js) and [bronze captions](bronzes.json) give the objects their context.
- [Tests](tests/) sample the caption timeline, camera framing, river crossings, crowd positions and contacts between bodies and tools. They check selected paths and moments.
- [Production scripts](production/) document the separate audio and video finishing process. They require Python, NumPy, SciPy, FFmpeg and additional raw takes, audio stems and rendered footage. Those inputs and the edited demonstration video are excluded. The web build uses the finished mixes and does not require these scripts.

To cut a wordless eight-second preview, export a 1080p MP4 with both text options off and save it as `work/clean-hd.mp4`. The commands below use the included mix of music and ambient sound. If you have the original `field.wav`, use it directly and skip the audio conversion.

```sh
ffmpeg -i media/field.mp3 -ar 48000 -ac 2 work/field.wav
python production/edition.py teaser work output
```

See [credits and usage terms](CREDITS.md) for materials, sound and library acknowledgements.
