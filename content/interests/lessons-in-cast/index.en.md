---
title: "Lessons in Cast Core: Letting Agents Voice a Visual Novel"
date: 2026-10-19
aliases: ["/projects/lessons-in-cast/"]
draft: false
description: "A pipeline that turns visual-novel dialogue into speech: an agent annotates how each line should be performed, in story order, and replaceable speech-synthesis backends generate the audio. The project files are now private; this post covers the public core library."
summary: "A pipeline that turns visual-novel dialogue into speech: an agent annotates how each line should be performed, in story order, and replaceable speech-synthesis backends generate the audio. The project files are now private; this post covers the public core library."
tags: ["TTS", "Agent", "Ren'Py"]
categories: ["AI Agents", "Tooling"]
ShowToc: false
TocOpen: false
hidemeta: false
comments: false
searchHidden: false
---

I am very fond of the visual novel Lessons in Love. While playing it, I wondered whether an agent could read the script, decide how each line should be performed, and pass it to a text-to-speech (TTS) model, so that the whole game could be voiced. Lessons in Cast is the project that grew from this idea, and [Lessons in Cast Core](https://github.com/5o1/Lessons-in-Cast-Core), described here, is its public core.

## The pipeline

{{< figure src="pipeline_en.png" link="pipeline_en.png" caption="The Lessons in Cast Core pipeline. The two annotation stages in orange are done by an agent, human direction and per-line corrections are merged into the annotations, and the speech backends can be replaced." >}}

The pipeline turns the dialogue of a visual novel into speech and puts it back into the game. The first step extracts the dialogue from the game; the game-engine interface is replaceable, and Ren'Py is the one implemented. The dialogue is split into batches by source file and annotated by an agent in two rounds. The first round, cleaning, decides whether each line is spoken, skipped or given only a sound effect; the second, polish, marks up how each line is performed. The annotations are validated against a strict JSON Schema and merged with human corrections. A synthesis plan is then made for every line, a speech backend generates the audio, and FFmpeg adds the effects before everything is packaged into the game.

The speech backends are replaceable as well. IndexTTS, MiniMax and GPT-SoVITS are connected so far, and the heavier models run as subprocesses in their own environments. Every stage records hashes of its inputs and reuses earlier results when they are unchanged, so editing one line only regenerates the affected parts.

## The agent directs the performance

For annotation, the core library packs several consecutive batches from the same source file into one packet and places it in an inbox. A long-running Codex thread reads the packet and writes its annotations to an outbox; the core library validates and imports them, then exports the next packet. Because the dialogue is exchanged in story order, the agent decides how to perform each line with the surrounding scene in context. Annotation can also be done through any model API compatible with OpenAI's.

Each line's annotation has several parts. The text to be spoken is divided into spans wrapped in emotion tags, each either a preset emotion or a sentence describing the delivery. The performance parameters cover speed, pitch, volume, energy, brightness and clarity. Effects are chosen from a preset list, such as a telephone voice, a monster voice, a censoring beep and a glitch-like stutter. The annotation also carries a confidence and whether the line needs human review, with a reason. This performance description does not depend on any particular backend; each backend translates it into its own parameters.

Human direction, called Kantoku after the Japanese 監督 ("director"), is written in TOML files and can target a file, a label or a scene. The scene's background, the overall direction, and each character's current state and acting notes are sent to the agent together with the dialogue; the voice profile and performance parameters for a character in a given passage can also be set directly. Per-line human corrections are merged after validation and take precedence over the agent's annotations.

## Voices

Each character's voice profile is a Python file in the workspace that decides which backend, reference audio and parameters the character is synthesized with. The core library also has an audition command that renders a few lines with different voice profiles for comparison, and a voice-design command that calls VoxCPM2: without a reference recording it creates a new voice from a text description, and with one it adjusts the delivery while keeping the voice.

Voices are the hardest part of the project. I tried several voice-design services, and all of them have considerable limitations; in particular, none of them let me ask for the kind of acting heard in Japanese anime voice work.

## Publishing only the core

Later I looked into two questions. First, using clips of voice actors' recordings as reference voices is sensitive with respect to copyright. Second, the Western Lessons in Love player community showed strong opposition to AI speech synthesis. I therefore made the project files with game-related content private and published only the core library. The core library contains no character settings, voice profiles or prompts, and nothing about any particular game; those live in a separate workspace that `lessons-in-cast init` generates from generic templates.

Lessons in Cast is still unfinished. The main pipeline is in place, but it does not yet deliver high-quality acting or varied voices that fit each character. I will come back to improve it after I have tried other speech-synthesis models.
