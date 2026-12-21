---
title: "workstation-probe: A Status Panel for Lab Machines"
date: 2026-07-22
aliases: ["/projects/workstation-probe/"]
draft: false
description: "During my master's I managed part of my lab's computing equipment, and workstation-probe is my summary of that work: a small service on each machine reports CPU, memory, GPU and disk load, and a live panel shows it inside a blog page."
summary: "During my master's I managed part of my lab's computing equipment, and workstation-probe is my summary of that work: a small service on each machine reports CPU, memory, GPU and disk load, and a live panel shows it inside a blog page."
tags: ["Go", "Hugo", "Monitoring"]
categories: ["Tooling"]
ShowToc: false
TocOpen: false
hidemeta: false
comments: false
searchHidden: false
---

During my master's studies I was responsible for managing part of my lab's computing equipment, as volunteer work. I have long had a habit of writing down my thoughts when they get tangled, after which they stop occupying my mind. [workstation-probe](https://github.com/5o1/workstation-probe) is a record of the same kind in a different form, a tool, and it is my summary of that part of my work during my master's.

It has two parts. One is a small service that runs on each machine, samples the load of the CPU, memory, GPUs and disks at regular intervals, and returns it as JSON over an HTTP interface. The other is a Hugo module that embeds a live status panel in a blog page. The figure below comes from the project's [demo site](https://5o1.github.io/workstation-probe/), where a program in the browser generates the data for a simulated workstation with 32 cores, 512 GB of memory and one 24 GB GPU.

{{< figure src="panel.png" link="panel.png" caption="The status panel on the demo site (simulated data). Each CPU core has its own cell, colored from green to red by utilization. Below it are the memory usage, the utilization, memory, power and temperature of each GPU, and the disk usage of each mount point." >}}

## The sampling service

We wrote the sampling service in Go, with a separate module each for the CPU, memory, GPUs and disks. Each module samples in the background at a fixed interval, once per second by default, and keeps recent samples in a ring buffer, a fixed-size queue that overwrites its oldest entries when full. The interface returns the latest sample directly and can also return the history over a given time range.

The machines in the lab were configured differently: some had no NVIDIA GPU, and their disks were mounted in different ways, yet the service had to return results in the same format on every one of them. GPU data are collected through NVIDIA's NVML library, and the service can also be built without linking NVML, in which case the GPU module reports itself as unavailable. The disks to monitor are listed one by one in the configuration file, and at startup the service checks that each path is a mount point. When a sample fails, it carries an error message, its numbers only mean "unknown", and the panel does not show them as real zeros.

Beyond the current load, the service provides two more kinds of information. `/health` checks how long ago each module took its last sample and returns 503 if no new sample has arrived for more than two sampling intervals, which reveals machines where sampling has stopped. The panel refreshes only every few seconds, so short spikes between two refreshes go unseen; peak mode returns the maximum of each load over a recent window and reports those spikes as well.

The install scripts register the service with systemd. With root access, it is installed as a system service with systemd's sandboxing options turned on; without root access, it is installed as a service of the current user. By default the service listens only on the local address, and it comes with a cross-origin (CORS) allowlist and per-IP rate limiting. It does no authentication and serves no HTTPS; when it needs to be reachable from outside, a reverse proxy in front of it takes care of both.

## The panel in the blog

The panel is a Hugo module. A page includes it with one line of shortcode pointing at a YAML configuration file, which gives the machine's name, the service address, the refresh interval and the modules to show. Once the page is open, the browser fetches data at the refresh interval and updates the panel; if no new data have arrived for more than 2.5 refresh intervals, the panel dims. Several panels on the same page that point at the same machine with the same refresh interval share a single request. Since the module is meant to be embedded in all kinds of Hugo sites, its shortcode, CSS class names and static file paths all start with the full project name, so they do not clash with same-named components that a theme already ships.

The demo site uses the same module, with the service address replaced by a data generator in the browser. The generator replays a 60-second loop of simulated data and needs no real sampling service.
