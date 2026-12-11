---
layout: post
title: "Effects That Look Like a Game"
date: 2026-12-11
image: /assets/images/posters/laser-beam.jpg
---

Ask an AI for a laser and you usually get a glowing cylinder. That is what Aristotle's AI made too.

Alpha 17 changes it. Ask for a fireball, a laser or an explosion and the AI builds it the way a game would: animated textures, shaders, particles and a moving light.

Here is the laser. I sent one message: build a test arena, then a beam the caster fires at my cursor that stops at the first thing it hits. Eight minutes later it had this.

<figure>
  <video src="{{ '/assets/video/laser.mp4' | relative_url }}" poster="{{ '/assets/images/posters/laser-beam.jpg' | relative_url }}" autoplay loop muted playsinline style="width:100%;height:auto;display:block;border-radius:8px"></video>
  <figcaption>The beam holds on a capsule, sweeps across the floor and cuts out. Sparks and a scorch mark stay behind.</figcaption>
</figure>

The AI does not call it done when the code runs. It records the effect in slow motion from the game camera, looks at the frames, says what is wrong and fixes it, then records again. This is the sheet it made for the laser:

<figure>
  <img src="{{ '/assets/images/posters/laser-review.jpg' | relative_url }}" alt="Twelve frames of a blue beam hitting a red capsule, then cooling, with a line of timing text at the bottom" loading="lazy">
  <figcaption>The AI's own review sheet.</figcaption>
</figure>

The line at the bottom is its own measurement: 0.4 ms of GPU time at the worst moment, at 720p on a 3080. A 60 FPS game has 16.7 ms for the whole frame.

The spark where the beam lands is a texture the AI drew itself, a 4x4 loop of plasma, in about a minute. That needs a ChatGPT plan. On other sign-ins it uses the textures that ship with Aristotle.

Effects have no sound yet.

It is in [alpha 17](/download).

-Matt
