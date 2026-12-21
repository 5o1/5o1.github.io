---
title: "Integrated IDE：用文本编写 Integrated Dynamics 的变量卡"
date: 2026-08-20
aliases: ["/projects/integrated-ide/"]
draft: false
description: "给 Minecraft 模组 Integrated Dynamics 做的客户端小玩具：在逻辑编程器里把表达式写成几行代码，按一下快捷键，需要的变量卡就一张张自动做出来。"
summary: "给 Minecraft 模组 Integrated Dynamics 做的客户端小玩具：在逻辑编程器里把表达式写成几行代码，按一下快捷键，需要的变量卡就一张张自动做出来。"
tags: ["Minecraft", "NeoForge", "Integrated Dynamics"]
categories: ["工具", "游戏模组"]
ShowToc: false
TocOpen: false
hidemeta: false
comments: false
searchHidden: false
---

[Integrated IDE](https://github.com/5o1/Integrated-IDE) 是我们给 Minecraft 模组 Integrated Dynamics 做的一个小玩具。它在 Integrated Dynamics 的逻辑编程器里加了一个文本编辑器：玩家把表达式写成几行代码，按下 Ctrl+Enter，它就把需要的变量卡一张张做出来。它只装在客户端，服务器上不需要安装任何东西。

## 变量卡

[Integrated Dynamics](https://github.com/CyclopsMC/IntegratedDynamics) 是一个做自动化的 Minecraft 模组，它用变量卡（Variable Card）表示数值和逻辑。一张变量卡可以存一个常量，例如一个整数、一段文字或一种物品，也可以表示一次运算，运算的输入是其他变量卡。变量卡在一个叫逻辑编程器（Logic Programmer）的方块里制作：在界面里选好运算，把作为输入的卡放进对应的格子，再放入一张空白卡，取出写好的结果。

表达式每多一层嵌套，就要多做一张中间卡，每张卡都要在界面里重复一遍选运算、放卡、取卡的操作。表达式稍长一些，就需要大量重复的点击，中途放错一张卡还得回头去找。

## 用法

Integrated IDE 在逻辑编程器里增加了一个文本模式，和原来的图形界面并列，按 Esc 可以回到原来的界面。代码每行一条语句，例如：

```text
// 每行一条语句，// 之后是注释
{x} = fn("text", 42)
{y} = {x}.member(true)
fn2({y}, "$minecraft:cobblestone", {123})
```

其中 `fn`、`member` 和 `fn2` 代表 Integrated Dynamics 里的运算。函数名直接取自 Integrated Dynamics 给每个运算登记的名字，分为全局函数 `fn(...)` 和以某个值为对象调用的成员函数 `value.member(...)`，Integrated IDE 自己不维护函数表。常量可以是文字、整数、小数和布尔值；以 `$` 开头的字符串表示物品或流体，`@` 开头表示模组，`#` 开头表示标签；`{123}` 引用背包里已有的、编号为 123 的变量卡。`{x} = ...` 把一行的结果记作临时变量，后面的行可以引用它。编辑器还提供自动补全和错误提示。

## 编译和建卡

按下 Ctrl+Enter 后，代码先经过词法分析和语法分析，再按 Integrated Dynamics 的运算表检查每个函数是否存在、参数类型是否匹配，然后展开成一串建卡步骤：每次运算和每个常量各对应一张卡，排在它的输入之后。开始建卡之前，模组先检查背包里的空白卡和空格子是否足够。

随后模组像玩家一样操作逻辑编程器的界面：选运算、放入输入卡、放入空白卡、取出结果，一张接一张地做。每次操作之后，客户端都要等服务器同步回来的格子或背包状态确认了这一步，才进行下一步，不靠估计的延迟等待。模组只做玩家本来就能做的操作，所以服务器不需要安装它。做完以后，把依赖的卡和最终的卡放进同一个变量存储器（Variable Store），表达式就能正常求值。再按一次 Ctrl+Enter 时，模组会复用已经做好的卡，只重做背包里缺失的卡和依赖它们的卡。

这套流程依赖客户端和服务器之间的同步细节，只靠单元测试很难确认。我们因此写了在真实的 Minecraft 服务器里运行的集成测试，让建卡流程完整地走一遍，覆盖各种常量卡的制作和引用已有卡的情况。
