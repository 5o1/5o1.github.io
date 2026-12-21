---
title: "自用多AI agent合作工作流"
date: 2026-12-04
aliases: ["/projects/dratamer-dragirl/"]
draft: false
description: "Claude 负责派活和验收、Codex 负责执行的多 agent 工作流，以及支撑它的两个 skill：DraTamer 和 DraGirl。"
summary: "Claude 负责派活和验收、Codex 负责执行的多 agent 工作流，以及支撑它的两个 skill：DraTamer 和 DraGirl。"
tags: ["Claude Code", "Codex", "AI Agents"]
categories: ["工具", "AI 智能体"]
ShowToc: true
TocOpen: false
hidemeta: false
comments: false
searchHidden: false
---

我一开始只用 OpenAI 的 GPT，写代码用的是 Codex CLI。可是有一段时间（可能现在也是），GPT 降智、过度防御、悄悄降低标准，越来越难正常使用。这时我试了 Claude，发现她没有这些毛病，而且很会说人话，沟通起来没有障碍。Claude 也有她的短板：在需求明确的情况下，构建大型复杂系统这类编码任务她比 Codex 弱一点，订阅的周额度也比经常重置的 GPT 更紧张。于是我灵光一闪，干脆让两个 agent 协作，由 Claude 和我商量方案、撰写任务书、监督进度和验收成果，实现、长时间的实验和文献调研这类工作量大的任务则交给 Codex。

实际使用后，我发现这种协作的好处不止于互相弥补短板。最大的优势在于，在这种“外包”机制下，阅读代码、执行命令、查看日志等细节都保留在 Codex 的上下文中，负责任务规划和检查的 Claude 只需处理 Codex 的消息和结果，上下文压缩的频率因此大幅降低。每次上下文压缩都可能丢失先前确定的约束，负责规划和验收的一方压缩得越少，整个任务就越不容易偏离要求。此外，agent 常常在任务尚未完成时就结束当轮对话，而 Claude 通过 Monitor 等待 Codex 唤醒自己，无意间避免了长程任务中的对话中断。在我没有主动要求的情况下，Claude 和 Codex 从一开始就自发地进行了简单的交流和讨论，两个模型也能互相发现对方的错误。后来，我把这些优势固化进了 prompt，也就是 DraTamer 和 DraGirl 这两个 skill。

DraTamer 是我在 10 月编写的 Claude Code skill，由 Claude 担任监工的角色。Claude 将任务书交给在后台运行的 Codex，同时监视她的日志，在她偏离任务时叫停，撰写裁定后让她在原会话中继续执行。名字的来历就是 README 开头那句话：白发龙娘得被橙发大小姐狠狠鞭策，才肯好好干活。12 月，我又为 Codex 一侧补充了 DraGirl。两个 skill 均以 MIT 许可开源在 GitHub 上（[DraTamer](https://github.com/5o1/DraTamer)、[DraGirl](https://github.com/5o1/DraGirl)）。

{{< figure src="dratamer.jpg" class="portrait" caption="DraTamer 的 README 插图。橙发的大小姐是 Claude：“还没做完？这点量都处理不了吗？别偷懒，快点！”“想偷懒？”白发的龙娘是 Codex：“是、是……对不起……马、马上就好……！”" >}}

## DraTamer 的做法

DraTamer 的分工是 Claude 负责规划和验收，Codex 负责执行，一次协作分为以下四个步骤。

**整理任务书**　GPT 在要求不够明确时倾向于降低标准，因此在派发任务之前，Claude 会先和我确定方法和门槛，即本次任务需要达到的目标；属于我的决定，都要先向我确认。这些结论全部写入任务书，不给 Codex 留下自行降低要求的余地。我的原话会被原样引用，Claude 的理解另行标注，以免要求在层层转述中被悄然改写。任务书还要求 Codex 在报告中逐条列出自行做出的选择，便于之后核对。

**监督执行**　Codex 在后台运行时，Claude 不需要持续监视，而是由一个脚本将 Codex 的日志转换为事件，仅在 Codex 发来消息、长时间无输出、退出或出错时唤醒 Claude。因此 Claude 只接收 Codex 的消息，执行细节都保留在 Codex 一侧，前文提到的上下文压缩减少、对话不再意外结束，都依赖于这一设计。当 Codex 偏离任务时，Claude 会中止她的运行，撰写裁定，说明问题所在和修改方案，再让她在原会话中继续执行。两个模型之间的分歧大多在这一过程中得到解决，仍无法解决的问题才会提交给我。

**验收成果**　在这套工作流中，Claude 是直接和我交流的对象，她掌握最充分的上下文。让 Claude 对 Codex 的成果先进行一轮审查，可以进一步利用这个工作流的优势，减少花在更多轮对话上的人力。Claude 会对照任务书核对 Codex 列出的每个选择，再亲自打开网页、查看图片、重新计算关键数值、运行测试，按照我将看到的形式检查一遍；检查未通过时，由她自行修复，或撰写裁定让 Codex 继续修改。

**向用户汇报**　Claude 不会把 Codex 的每条消息都转述给我，只有在需要我做决定、出现问题，或者得到经她亲自检查的结果时，才会向我汇报；中途调整方向时，也会说明调整的内容和原因。汇报中会附上她检查过的文件路径，尚未完成的事项也由她列为自己的下一步工作。

## DraGirl

DraTamer 约束的是 Claude 一侧，但任务书由 Claude 撰写，本身也可能有缺陷，例如指令之间相互矛盾，或者防御性的检查过多，反而阻碍了正常的工作。如果 Codex 完全按任务书执行，这些问题要到验收阶段才会暴露。DraGirl 把“两个模型互相纠错”的优势固化到了 Codex 一侧：Codex 在执行前先对任务书进行一轮审查，检查方案是否符合用户的目标；发现会影响结果的问题时，及时向 Claude 提出并等待裁定，同时继续推进不受影响的部分。

{{< figure src="dragirl.jpg" class="portrait" caption="DraGirl 的 README 插图。这一回，龙娘自己抱着卷宗去干活了。" >}}

## 缺陷

在 DraTamer 的工作流下，agent loop 大部分都在两个 agent 之间进行，和用户实际交互的只剩下撰写任务书和验收结果这两个环节。这带来的问题是，两个模型虽然能互相纠错，但一旦她们商量着一起跑偏，就会在跑偏的同时一路推进，等我发现时已经偏出十万八千里了。为此我采取的对策是按阶段让 agent 撰写全量的阶段性报告，由我逐一检查她们做了什么。报告使用我的另一个 skill [jiangrenhua](https://github.com/5o1/jiangrenhua)（讲人话）撰写：它让 Codex 依据仓库中的代码、实验记录和日志写成初学者也能读懂的中文报告。
