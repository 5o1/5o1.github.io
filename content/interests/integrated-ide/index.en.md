---
title: "Integrated IDE: Writing Integrated Dynamics Variable Cards as Text"
date: 2026-08-20
aliases: ["/projects/integrated-ide/"]
draft: false
description: "A client-side toy for the Minecraft mod Integrated Dynamics: write an expression as a few lines of code in the Logic Programmer, press a shortcut, and the Variable Cards it needs are built one after another."
summary: "A client-side toy for the Minecraft mod Integrated Dynamics: write an expression as a few lines of code in the Logic Programmer, press a shortcut, and the Variable Cards it needs are built one after another."
tags: ["Minecraft", "NeoForge", "Integrated Dynamics"]
categories: ["Tooling", "Game Mods"]
ShowToc: false
TocOpen: false
hidemeta: false
comments: false
searchHidden: false
---

[Integrated IDE](https://github.com/5o1/Integrated-IDE) is a small toy we made for the Minecraft mod Integrated Dynamics. It adds a text editor to the Logic Programmer of Integrated Dynamics: the player writes an expression as a few lines of code, presses Ctrl+Enter, and the mod builds the Variable Cards it needs one after another. It is installed on the client only, and the server needs nothing.

## Variable Cards

[Integrated Dynamics](https://github.com/CyclopsMC/IntegratedDynamics) is a Minecraft mod for automation that represents values and logic with Variable Cards. A Variable Card can hold a constant, such as an integer, a piece of text or an item, or it can stand for an operation whose inputs are other Variable Cards. Cards are made in a block called the Logic Programmer: the player picks an operation in its interface, puts the input cards into the matching slots, inserts a blank card, and takes out the written result.

Every additional level of nesting in an expression needs one more intermediate card, and every card repeats the same routine of picking the operation, placing cards and taking the result. A slightly longer expression therefore takes a great many repetitive clicks, and a card placed in the wrong slot halfway through has to be tracked down afterwards.

## Usage

Integrated IDE adds a text mode to the Logic Programmer next to the original graphical interface; Esc returns to the original interface. The code has one statement per line, for example:

```text
// one statement per line; everything after // is a comment
{x} = fn("text", 42)
{y} = {x}.member(true)
fn2({y}, "$minecraft:cobblestone", {123})
```

Here `fn`, `member` and `fn2` stand for operations in Integrated Dynamics. The function names come directly from the names Integrated Dynamics registers for each operation, split into global functions `fn(...)` and member functions called on a value, `value.member(...)`; Integrated IDE keeps no function table of its own. Constants can be text, integers, decimals and booleans. A string starting with `$` denotes an item or a fluid, `@` a mod and `#` a tag, and `{123}` refers to the Variable Card with ID 123 that is already in the inventory. `{x} = ...` stores the result of a line as a temporary variable that later lines can use. The editor also offers completion and error messages.

## Compiling and building cards

When Ctrl+Enter is pressed, the code goes through lexing and parsing and is then checked against the operation table of Integrated Dynamics, to make sure every function exists and every argument has the right type. It is then expanded into a sequence of card-building steps, with one card for each operation and each constant, ordered after its inputs. Before building starts, the mod checks that the inventory has enough blank cards and empty slots.

The mod then operates the Logic Programmer interface the way a player would, picking the operation, placing the input cards, inserting a blank card and taking out the result, one card after another. After each action, the client waits until the slot or inventory state synchronized back from the server confirms that step before taking the next one, without relying on estimated delays. The mod only performs actions a player could perform anyway, so the server does not need to have it installed. Once the cards are built, the dependency cards and the final card go into the same Variable Store, and the expression evaluates normally. Pressing Ctrl+Enter again reuses the cards that are already built and only rebuilds the cards missing from the inventory and the cards that depend on them.

This process depends on the details of synchronization between client and server, which unit tests alone can hardly confirm. We therefore wrote integration tests that run inside a real Minecraft server and take the card-building process through from start to finish, covering the creation of the various kinds of constant cards and references to existing cards.
