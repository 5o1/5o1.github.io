---
title: "Summerfall Courtyard"
date: 2026-10-14
aliases: ["/projects/summerfall-courtyard/"]
draft: false
description: "A quick test of Opus's art and music: a generative pixel courtyard drawn pixel by pixel in code, with a score synthesized live in Web Audio."
summary: "A quick test of Opus's art and music: a generative pixel courtyard drawn pixel by pixel in code, with a score synthesized live in Web Audio."
tags: ["Claude", "Pixel Art", "Generative Music", "Web Audio", "WebGL"]
categories: ["Generative Art", "AI Agents"]
ShowToc: true
TocOpen: false
hidemeta: false
comments: false
searchHidden: false
---

I gave the art and music of Opus, the model everyone has been talking about lately, a quick test. The subject is a courtyard at the end of summer: afternoon, sunset, dusk, night, a late-night rain and dawn, one day every 15 minutes, looping forever. A persimmon tree sheds leaves in the wind, dragonflies and swallows pass through, fireflies come out at night, and a tabby cat sleeps on the wall and runs for the eaves when it rains. Opus made every art and music decision, and Codex wrote most of the code from her specs. The whole piece is a single HTML file of about 180 KB that uses no libraries, images or audio files: every pixel is drawn by code, and every sound is synthesized live with Web Audio. You can [watch it online](https://funclogic.me/summerfall-courtyard/) (click the scene to turn on the sound), and the source is on [GitHub](https://github.com/5o1/summerfall-courtyard).

{{< figure src="times.jpg" caption="Four moments of the day: afternoon, sunset, night and the late-night rain." >}}

## Pixel art

The scene's native resolution is 320×180. Everything is drawn into a buffer of palette indices, and only the last step of each frame turns the indices into colors through the current palette. The palette has 48 colors, and the same indices have a color in each of six keyframes: afternoon, late afternoon, sunset, dusk, night and dawn. The passing of time is a smooth blend between neighboring keyframes, so the lighting of the whole scene always changes together, following the color-cycling idea of Mark Ferrari's classic pixel art. Lanterns, lit windows and fireflies use indices that match their surfaces in daytime and turn warm and bright at night, which makes lighting the lamps a simple palette change.

To keep the look of pixel art, every canvas API that anti-aliases or blends colors, such as `arc`, `lineTo`, gradients, alpha and scaled drawing, is banned. All shapes come from hand-written routines: horizontal spans, rectangles, Bresenham lines, integer ellipses and sprite blits. Sprites are written in the source as character grids, all motion is rounded to whole pixels, and sprite animation runs at 6–12 fps like hand-drawn frames. `__scene.frameStats()` counts the real pixels on the canvas and checks every frame for pixels outside the current palette.

The 320×180 frame is finally uploaded to WebGL as a texture and redrawn at screen resolution by a fragment shader, and both alternative display styles, cross-stitch and glazed tile, live in this layer. Cross-stitch turns each pixel into an X-shaped stitch with thread sheen over a linen ground, with a small random offset per stitch so that it looks hand-sewn; glazed tile turns each pixel into a small glazed ceramic tile. The light shafts through the canopy, the haze on the horizon, the fog after the rain, the glow and the grain live in this layer as well. These soft, translucent effects were first done with ordered dithering inside the 320×180 grid, but at that size large areas of sparse dithering always show a screen-door pattern, which led to a rule: the pixel layer holds only crisp pixel elements, and anything soft or translucent belongs to the display layer.

{{< figure src="styles.jpg" link="styles.jpg" caption="The same spot in the three display styles: pixel, cross-stitch and glazed tile (click for the full-size image)." >}}

All motion in the scene shares one global wind field, `wind(t)`, made of slow sine breezes plus seeded gust events. Leaves, bamboo, falling leaves, the wind chime, the steam from the teapot, the foreground grass and the wind sound all read their strength from it, and gusts are broadcast on an event bus so that the audio can ring the chime. The cat walks with an 8-frame lateral-sequence gait and trots with a 6-frame diagonal gait. Its body movement comes from a per-frame table that keeps every paw on the ground fixed in world space, so the cat never moonwalks; all 72 cat sprites are generated from a procedural side-view pose.

Opus reviews the visuals through screenshots, so all randomness comes from a seeded PRNG (mulberry32) and `Math.random()` is never called. Any moment can be reproduced exactly with `?seed=…&t=…&pause`, which lets Opus compare screenshots pixel by pixel and check animation sequences frame by frame.

## Original music

The score is generated live by the program and can play indefinitely without repeating itself. It is in D gong pentatonic (D, E, F♯, A, B) and moves toward B yu at night. The score itself consists of a few short themes written as scale degrees and onset times: theme B is theme A augmented to twice its length, with two short neighbor-note ornaments, and the night theme C is sparser, with whole bars of rest between its notes. These motifs are arranged in A A′ B A″ phrases and varied only within controlled limits: shifting within the scale, displacing the rhythm, adding or removing ornaments and changing the final note. Each part of the day has its own introduction, development and close, and together the 15 minutes form a suite with its own rise and fall.

All the instruments are synthesized. The guzheng uses Karplus–Strong synthesis: a seeded noise excitation passes through a fourth-order Butterworth low-pass filter before entering the feedback loop of a delay line, and the characteristic pitch bend of a pressed guzheng note is modeled as well. At night the guqin takes over, with harmonics and slides to neighboring notes. The xiao and xun flutes have breath noise and a deepening vibrato, and there are also a soft pad, a bass, and temple bells at dusk and dawn. The ambience follows the picture: cicadas in the afternoon, crickets at night, wind that follows the wind on screen, chimes on gusts, birdsong at dawn and layered rain. The mix uses a convolution reverb whose impulse response is generated from decaying noise, followed by a limiter.

Opus cannot hear the sound directly, so the audio engine takes its `AudioContext` as a parameter, and the same scheduler can either play live in the browser or render offline in an `OfflineAudioContext`. Offline rendering exports WAV files, spectrograms and loudness data, and Opus reviews the score through the spectrograms and the peak and RMS loudness, checking the loudness of each part of the day, the level difference between music and ambience, and how much the melody repeats.

{{< video src="night_rain.mp4" poster="night_rain.jpg" caption="One minute late at night (turn the sound on): clouds gather, the cat comes down from the wall to shelter under the eave, and then the rain begins." >}}
