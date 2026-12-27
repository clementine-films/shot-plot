# scan-read.js

`scan-read.mjs` is the source of `scan-read.js`, which runs in a Web Worker and is loaded the first time a room scan is opened.
It reads USDZ, USD, GLB, glTF and zipped scans, turns labeled walls, openings and objects into plain numbers, makes a photo scan
lighter (up to 400,000 triangles on a computer, 125,000 on a phone) and lines it up with the walls. Nothing it reads leaves the device.

To rebuild it: `npm i three@0.188 meshoptimizer esbuild`, then `sh build.sh`.
`vendor/draco` is copied from three (`examples/jsm/libs/draco/gltf`) and is only loaded for a scan packed with Draco.
