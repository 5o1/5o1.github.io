---
title: "个人简历"
date: 2026-05-10
draft: false
description: "李雨阳（Yuyang Li）：上海交通大学 ScaleLab 研究实习生；上海科技大学生物医学工程硕士。"

tags: ["first"]
author: "Yuyang Li"
showToc: true
TocOpen: false
hidemeta: false
comments: false
disableHLJS: true
disableShare: false
hideSummary: false
searchHidden: true
ShowReadingTime: true
ShowBreadCrumbs: true
ShowPostNavLinks: true
ShowWordCount: true
ShowRssButtonInSectionTermList: true
UseHugoToc: true
---

我是李雨阳，2026 年 8 月起在上海交通大学[穆尧老师](https://yaomarkmu.github.io/)课题组（ScaleLab）做具身智能方向的研究实习。我于 2026 年 7 月获上海科技大学生物医学工程硕士学位，师从 [胡鹏教授](https://bme.shanghaitech.edu.cn/bme_en/2021/0205/c8252a686960/page.htm)；2023 年 7 月获大连东软信息学院计算机科学与技术学士学位。

硕士期间，我研究模型在高度异构的训练数据上应如何分配容量，并由此用混合专家模型（MoE）做 MRI 重建。在 ScaleLab，我做灵巧操作，为操作小型铰接设备的灵巧手搭建仿真资产和真机数据链路。

---

{{< cvside kind="name" >}}Yuyang Li{{< /cvside >}}
{{< cvside kind="photo" >}}life_photo.png{{< /cvside >}}
{{< cvside kind="contact" name="Email" icon="email" url="mailto:assanekowww@gmail.com" >}}{{< /cvside >}}
{{< cvside kind="contact" name="LinkedIn" icon="linkedin" url="https://www.linkedin.com/in/yuyang-li-04198939b/" >}}{{< /cvside >}}
{{< cvside kind="contact" name="GitHub" icon="github" url="https://github.com/5o1" >}}{{< /cvside >}}

## 科研发表

### 会议论文

{{< publications bib="conference.bib" defaultCover="/images/paper-placeholder.svg" >}}

### 挑战赛论文

{{< publications bib="challenge.bib" defaultCover="/images/paper-placeholder.svg" >}}

队名 *hulab-dl*，CMRxRecon2025（MICCAI 2025）：常规任务 1（多中心泛化）**第 6 名 / 10 队**，常规任务 2（多病种）**第 7 名 / 10 队**。（[最终结果](https://www.synapse.org/Synapse:syn59814210/wiki/634966)）

## 项目精选

**灵巧操作（2026 至今）**：让机器人灵巧手操作实体游戏手柄。这是对小型铰接物体的接触密集型操作，每个按键和摇杆的读数都能精确、实时地反馈手指做了什么。

* [**xbox_gamepad_physics**](https://github.com/5o1/xbox_gamepad_physics)：可物理仿真的 Xbox One S 手柄，支持 RoboTwin/SAPIEN 与 MuJoCo（Isaac Lab 预览），含 20 个可动控件、21 路输入信号和 SDF 碰撞网格。（[项目介绍](projects/xbox-gamepad-physics/)）
* [**gamepad_vla**](https://github.com/5o1/gamepad_vla)：在真实工作站（双臂 + LinkerHand G20 灵巧手）上的数据采集与控制平台，包括手套与主臂遥操作、已标定的相机孪生、仿真与实机后端，以及 LeRobot 格式导出。
* [**resnake_gym**](https://github.com/5o1/resnake_gym)：以标准化手柄报告为动作空间、显式模拟延迟与丢帧的强化学习环境，使游戏策略与灵巧手控制器共用同一接口。

**MRI 重建与混合专家模型（硕士课题）**

* [**Moero**](https://github.com/5o1/Moero)：在深度展开 VarNet 中引入混合专家，用于多对比度 MRI 重建；STACOM 2025 挑战赛论文的代码。
* [**TorchExtraContext**](https://github.com/5o1/TorchExtraContext)：让嵌套的 PyTorch 模块登记辅助损失与指标（如 MoE 路由损失），无需改动 `forward()` 的返回签名。

## 教育经历


* **2023.09 – 2026.07** | **生物医学工程硕士，上海科技大学**，师从 [胡鹏教授](https://bme.shanghaitech.edu.cn/bme_en/2021/0205/c8252a686960/page.htm)。
  * *总绩点：* 3.74/4.0 | *专业绩点：* 3.8/4.0
  * *论文题目：* 面向复杂异质数据分布的深度学习 MRI 重建方法研究。

* **2019.09 – 2023.07** | **计算机科学与技术本科，大连东软信息学院**
  * *总绩点：* 3.98/5.0 | *核心课绩点：* 4.02/5.0 | **排名：2/315（前 1%）**
  * *毕业设计：* 基于 YOLOv7 的肺结节医学图像检测算法研究。

## 工作经历

* **2026.08 – 至今** | **研究实习生**，上海交通大学[穆尧老师](https://yaomarkmu.github.io/)课题组（ScaleLab）。
* **2024 年夏季** | **高级生物医学工程创新实践课程助教**，上海科技大学。

## 技能

* **编程:** Python, C/C++, MATLAB, Cython, Pybind11.
* **深度学习:** PyTorch, PyTorch Lightning.
* **科学计算:** BART, SigPy, Pandas, NumPy, SciPy.
* **工具:** Linux, Git, Docker, LaTeX.
* **机器人与仿真:** ROS 2, MuJoCo, SAPIEN / RoboTwin, Isaac Lab, LeRobot.
* **AI 辅助工程:** Claude Code、Codex、Copilot；设计并监督多智能体编程工作流（[DraTamer](https://github.com/5o1/DraTamer)）。
* **语言:** 英语（CET-4: 478, CET-6: 421）。

## 其他经历

### 竞赛

* **2021-07** | **铜奖**，2020 ICPC 亚洲区域赛（沈阳站）。
* **2021-06** | **一等奖**，第 12 届蓝桥杯全国总决赛（C/C++ A 组）。
* **2020-12** | **辽宁省二等奖**，第 12 届全国大学生数学竞赛（非数学类）。
* **2020-11** | **一等奖**，第 11 届蓝桥杯全国总决赛（C/C++ B 组）。
* **2020-10** | **银奖**，第一届辽宁省大学生程序设计竞赛。

### 奖学金与荣誉

* **2020-09** | **三等奖学金**，东软教育。
* **2020-09** | **三好学生**。
