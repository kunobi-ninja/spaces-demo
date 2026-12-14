# Credits

The game, its drawings (painted in code on a canvas), its sounds (made in the browser) and the
made-up family on the leaderboard were made for this demo.

- Face detection: [pico.js](https://github.com/nenadmarkus/picojs) by Nenad Markus, MIT License.
  `src/pico.ts` is `pico.js` (commit 535a770) turned into a typed ES module, with the functions the game
  uses (the cascade, clustering and the detection memory, whose loop variable is now declared). The method is described in N. Markus, M. Frljak, I. S. Pandzic,
  J. Ahlberg and R. Forchheimer, "Object Detection with Pixel Intensity Comparisons Organized in
  Decision Trees", [arXiv:1305.4537](https://arxiv.org/abs/1305.4537).
- Face cascade: `assets/facefinder.bin` is `rnt/cascades/facefinder` from
  [pico](https://github.com/nenadmarkus/pico) by Nenad Markus, unchanged, as published under the
  MIT License (commit 3468810, "moved to the MIT License"). Copyright (c) 2013 Nenad Markus.

  > Permission is hereby granted, free of charge, to any person obtaining a copy of this software
  > and associated documentation files (the "Software"), to deal in the Software without
  > restriction, including without limitation the rights to use, copy, modify, merge, publish,
  > distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the
  > Software is furnished to do so, subject to the following conditions:
  >
  > The above copyright notice and this permission notice shall be included in all copies or
  > substantial portions of the Software.
  >
  > THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING
  > BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
  > NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
  > DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
  > OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
- Fonts: [Parkinsans](https://fonts.google.com/specimen/Parkinsans) and
  [Figtree](https://fonts.google.com/specimen/Figtree), both under the SIL Open Font License 1.1,
  through Fontsource.
