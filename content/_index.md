---
title: "Curriculum Vitae"
date: 2026-05-10
draft: false
description: "Yuyang Li (李雨阳): research intern at ScaleLab, Shanghai Jiao Tong University; M.S. in Biomedical Engineering, ShanghaiTech University."

# weight: 1
# aliases: ["/first"]
tags: ["first"]
author: "Yuyang Li"
# author: ["Me", "You"] # multiple authors
showToc: true
TocOpen: false
hidemeta: false
comments: false
disableHLJS: true # to disable highlightjs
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

I am Yuyang Li (李雨阳 in Chinese), a research intern in [Prof. Yao Mu](https://yaomarkmu.github.io/)'s group (ScaleLab) at Shanghai Jiao Tong University, working on embodied intelligence. I received my M.S. in Biomedical Engineering from ShanghaiTech University in Jul. 2026, supervised by [Prof. Peng Hu](https://bme.shanghaitech.edu.cn/bme_en/2021/0205/c8252a686960/page.htm), and my B.E. in Computer Science from Dalian Neusoft University of Information in Jul. 2023.

My M.S. research studied how a model should allocate its capacity across heterogeneous training data, which led me to Mixture-of-Experts for MRI reconstruction. At ScaleLab I work on dexterous manipulation, building simulation assets and real-robot data pipelines for a hand that operates small articulated devices.

{{< cvside kind="name" >}}Yuyang Li{{< /cvside >}}
{{< cvside kind="photo" >}}life_photo.png{{< /cvside >}}
{{< cvside kind="contact" name="Email" icon="email" url="mailto:assanekowww@gmail.com" >}}{{< /cvside >}}
{{< cvside kind="contact" name="LinkedIn" icon="linkedin" url="https://www.linkedin.com/in/yuyang-li-04198939b/" >}}{{< /cvside >}}
{{< cvside kind="contact" name="GitHub" icon="github" url="https://github.com/5o1" >}}{{< /cvside >}}

---



## Research Publications

### Conference Proceedings

{{< publications bib="conference.bib" defaultCover="/images/paper-placeholder.svg" >}}

### Challenge Paper

{{< publications bib="challenge.bib" defaultCover="/images/paper-placeholder.svg" >}}

Team *hulab-dl*, CMRxRecon2025 (MICCAI 2025): **6th of 10** in Regular Task 1 (multi-center generalization) and **7th of 10** in Regular Task 2 (multi-disease). ([final results](https://www.synapse.org/Synapse:syn59814210/wiki/634966))

## Selected Projects

**Dexterous manipulation (2026 – present)** — A robot hand operating a physical gamepad: contact-rich manipulation of a small articulated device, where every button and stick reading gives exact, real-time feedback on what the fingers did.

* [**xbox_gamepad_physics**](https://github.com/5o1/xbox_gamepad_physics) — A physically simulated Xbox One S gamepad for RoboTwin/SAPIEN and MuJoCo (Isaac Lab preview): 20 actuated controls, 21 input channels, and SDF collision meshes. ([write-up](projects/xbox-gamepad-physics/))
* [**gamepad_vla**](https://github.com/5o1/gamepad_vla) — Data collection and control on a real workcell (dual arms with LinkerHand G20 hands): glove and master-arm teleoperation, a calibrated camera twin, simulated and real backends, and LeRobot export.
* [**resnake_gym**](https://github.com/5o1/resnake_gym) — An RL environment whose action space is a standardized gamepad report with explicit latency and frame drops, so that a game policy and a hand controller share one interface.

**MRI reconstruction & Mixture-of-Experts (M.S. research)**

* [**Moero**](https://github.com/5o1/Moero) — Mixture-of-Experts inside a deep unrolled VarNet for multi-contrast MRI reconstruction; code for our STACOM 2025 challenge paper.
* [**TorchExtraContext**](https://github.com/5o1/TorchExtraContext) — Lets nested PyTorch modules register auxiliary losses and metrics (e.g. MoE routing losses) without changing `forward()` signatures.

## Education

* **2023.09 – 2026.07** | **M.S. in Biomedical Engineering, ShanghaiTech University**, Advisor: [Prof. Peng Hu](https://bme.shanghaitech.edu.cn/bme_en/2021/0205/c8252a686960/page.htm).
  * *Overall GPA:* 3.74/4.0 | *Major GPA:* 3.8/4.0
  * *Thesis title:* Research on Deep Learning-Based MRI Reconstruction Methods for Complex Heterogeneous Data Distributions.

* **2019.09 – 2023.07** | **B.Eng. in Computer Science and Technology, Dalian Neusoft University of Information**
  * *Overall GPA:* 3.98/5.0 | *Core GPA:* 4.02/5.0 | **Rank: 2/315 (Top 1%)**
  * *Thesis title:* A Study of YOLOv7-Based Detection Algorithms for Medical Images of Lung Nodules.

## Work Experiences

* **2026.08 – Present** | **Research Intern**, [Prof. Yao Mu](https://yaomarkmu.github.io/)'s group (ScaleLab), Shanghai Jiao Tong University.
* **Summer 2024** | **Teaching Assistant of Advanced Biomedical Engineering Innovation Practice**, ShanghaiTech University.

## Skills

* **Programming:** Python, C/C++, MATLAB, Cython, Pybind11.
* **Deep Learning:** PyTorch, PyTorch Lightning.
* **Sci-Computing:** BART, SigPy, Pandas, NumPy, SciPy.
* **Tools:** Linux, Git, Docker, LaTeX.
* **Robotics & simulation:** ROS 2, MuJoCo, SAPIEN / RoboTwin, Isaac Lab, LeRobot.
* **AI-assisted engineering:** Claude Code, Codex, Copilot; designing and supervising multi-agent coding workflows ([DraTamer](https://github.com/5o1/DraTamer)).
* **Languages:** Mandarin Chinese (Native), English (CET-4: 478, CET-6: 421).

## Miscellaneous Experience

### Competitions

* **2021-07** | **Bronze Medal**, The 2020 ICPC Asia Shenyang Regional Contest.
* **2021-06** | **First Prize**, The 12th Blue Bridge Cup National Finals (C/C++ Group A).
* **2020-12** | **Second Prize (Liaoning Province)**, The 12th National University Mathematics Competition (Non-Mathematics).
* **2020-11** | **First Prize**, The 11th Blue Bridge Cup National Finals (C/C++ Group B).
* **2020-10** | **Silver Prize**, The 1st Liaoning University Student Programming Competition.

### Scholarships & Honors

* **2020-09** | **Third-Class Scholarship**, Neusoft Education.
* **2020-09** | **Triple-A Outstanding Student**.
