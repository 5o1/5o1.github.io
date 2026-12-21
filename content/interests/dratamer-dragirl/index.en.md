---
title: "My Multi-Agent AI Workflow"
date: 2026-12-04
aliases: ["/projects/dratamer-dragirl/"]
draft: false
description: "A multi-agent workflow in which Claude assigns and accepts the work and Codex carries it out, and the two skills behind it, DraTamer and DraGirl."
summary: "A multi-agent workflow in which Claude assigns and accepts the work and Codex carries it out, and the two skills behind it, DraTamer and DraGirl."
tags: ["Claude Code", "Codex", "AI Agents"]
categories: ["Tooling", "AI Agents"]
ShowToc: true
TocOpen: false
hidemeta: false
comments: false
searchHidden: false
---

At first I used only OpenAI's GPT, with the Codex CLI for coding. For a while, though (and possibly still), GPT got dumber, overly defensive and quietly lowered its standards, until it was hard to use at all. That is when I tried Claude, and found none of those problems; she also talks like a person, so communicating with her was never an issue. Claude has her own weak spots: when the requirements are clear, she is a little weaker than Codex at coding large, complex systems, and her weekly subscription quota is tighter than GPT's, which resets more often. So it struck me to have the two agents work together. Claude talks plans through with me, writes the briefs, keeps an eye on progress and accepts the results, while the heavy work, such as implementation, long experiments and literature searches, goes to Codex.

Once I actually used it this way, I found the benefits went beyond covering each other's weak spots. The biggest one is that under this kind of outsourcing, the details of reading code, running commands and digging through logs stay in Codex's context, while Claude, who takes on all the planning and checking, only reads Codex's messages and results, so her context needs compacting far less often. Every compaction can lose some of the constraints settled earlier, and when the side that plans and accepts the work compacts less, the whole job is less likely to drift. Agents also often end a turn before the task is finished, and Claude, waiting on Monitor for Codex to wake her up, avoided those interruptions in long tasks without anyone planning it. Without my asking, Claude and Codex started having short exchanges and discussions from the very beginning, and each model turned out to catch the other's mistakes. Later I fixed these benefits into prompts, which became the two skills DraTamer and DraGirl.

DraTamer is the Claude Code skill I made in October, and it puts Claude in charge. Claude hands a brief to Codex running in the background, watches her log, stops her when she goes off track, and resumes the same session with a written ruling. The name comes from the first line of the README: the white-haired dragon girl has to be whipped hard by the orange-haired young lady before she'll get to work. In December I added DraGirl for the Codex side. Both skills are open source on GitHub under the MIT license ([DraTamer](https://github.com/5o1/DraTamer), [DraGirl](https://github.com/5o1/DraGirl)).

{{< figure src="dratamer.jpg" class="portrait" caption="The DraTamer README illustration. The orange-haired young lady is Claude: “Still not done? Can’t you handle even this much? Stop slacking and hurry up!” “Planning to slack off?” The white-haired dragon girl is Codex: “Y-yes…! I’m s-sorry…! A-almost done…!”" >}}

## How DraTamer works

DraTamer splits the roles so that Claude plans and accepts the work while Codex carries it out, and each job goes through four steps.

**Writing the brief.** GPT tends to lower its standards when the requirements leave room for it, so before dispatching anything, Claude settles the method and the gates with me, the gates being the goals the task has to reach, and confirms with me first any decision that is mine to make. All of this goes into the brief, leaving Codex no room to lower the bar on her own. My words are quoted as I said them, with Claude's reading marked separately, so the requirements are not quietly rewritten as they are passed along. The brief also asks Codex to list in her report every choice she made on her own, so that each one can be checked later.

**Supervising the run.** While Codex runs in the background, Claude doesn't watch her constantly. A script turns Codex's log into events and wakes Claude only when Codex posts a message, goes quiet for a long time, exits or hits an error. Claude thus sees only Codex's messages while the details of execution stay on Codex's side, and the reduced context compaction and the turns that no longer end unexpectedly, mentioned above, both rest on this design. When Codex goes off track, Claude stops her run, writes a ruling that states the problem and the corrected plan, and lets her continue in the same session. Most disagreements between the two models are resolved in this process, and only problems that remain unresolved are brought to me.

**Accepting the result.** In this workflow, Claude is the one I talk to directly and the one holding the fullest context. Having Claude review Codex's results first makes further use of what the workflow is good at, and saves the human effort that more rounds of conversation would take. Claude checks each choice Codex listed against the brief, then opens the page, looks at the images, recomputes key numbers and runs the tests herself, checking the work the way I will see it. If a check fails, Claude fixes the problem herself or writes a ruling for Codex to revise the work.

**Reporting back.** Claude does not relay every message from Codex. She reports to me only when there is a decision for me to make, a problem, or a result she has checked herself, and when she changes course midway she explains what changed and why. Her reports point to the files she checked, and she lists anything still unfinished as her own next step.

## DraGirl

DraTamer constrains the Claude side, but the brief is written by Claude and can have flaws of its own, such as instructions that contradict each other, or so many defensive checks that they get in the way of valid work. If Codex follows the brief to the letter, such problems only surface at acceptance. DraGirl carries the advantage of two models correcting each other over to the Codex side: before executing, Codex reviews the brief and checks whether the plan serves the user's goal; when she finds a problem that would affect the result, she raises it with Claude promptly and waits for a ruling, while continuing with the parts that are not affected.

{{< figure src="dragirl.jpg" class="portrait" caption="The DraGirl README illustration. This time the dragon girl carries the files off to work on her own." >}}

## Disadvantage

Under the DraTamer workflow, most of the agent loop runs between the two agents, and the only parts that involve the user directly are writing the brief and accepting the result. The problem this creates is that although the two models can correct each other, once they talk each other into the same wrong direction, they keep pushing ahead as they drift, and by the time I notice, they are miles off course. My countermeasure is to have the agents write a full report at the end of each stage, and to check one by one what they have done. The reports are written with another skill of mine, [jiangrenhua](https://github.com/5o1/jiangrenhua) (Chinese for "speak human"), which has Codex turn the code, experiment records and logs in the repository into a Chinese report that a newcomer can follow.
