---
title: "mayoiga: Mapping Home Service Ports to Campus"
date: 2026-08-03
aliases: ["/projects/mayoiga/"]
draft: false
description: "Maps TCP ports on a remote machine one by one to local ports, for reaching a home NAS, a Minecraft server and network services built by agents from campus, without setting up a virtual LAN."
summary: "Maps TCP ports on a remote machine one by one to local ports, for reaching a home NAS, a Minecraft server and network services built by agents from campus, without setting up a virtual LAN."
tags: ["Go", "Networking", "Xray"]
categories: ["Tooling", "Networking"]
ShowToc: false
TocOpen: false
hidemeta: false
comments: false
searchHidden: false
---

Quite a few services run on my machines at home: a NAS, a Minecraft server, and various network services that I had agents set up. Using them from campus means bringing ports from home into the campus network. [mayoiga](https://github.com/5o1/mayoiga) is the tool we wrote for this. It maps a TCP port on a remote machine to a local port, and programs on the campus computer connect to that local port as if the service ran on the same machine.

## Mapping ports only

There are two common kinds of tools for bringing home services outside. One is tunneling through a reverse proxy, as frp does. During my master's I used frp for this, and because I had not handled its security properly, a shared machine of my research group was used by someone else to mine cryptocurrency. frp itself can be configured securely, but that requires every setting to be right, and a single oversight can leave a service exposed directly on the Internet.

The other kind is a virtual LAN, built with tools such as Tailscale or ZeroTier. They create a virtual network interface on every device and put the devices into one virtual network, where they reach each other by IP address. This is convenient, but by default the devices in the network can reach all of each other's ports, and the virtual interface and its routes may conflict with other networking software already on the computer.

mayoiga handles only ports that have been configured explicitly. A node at home publishes a service, for example the NAS web port under the name `nas`; a node on campus pulls that service and listens on `127.0.0.1:9000`. A browser on the campus computer opens this local address and reaches the NAS at home. mayoiga creates no virtual interface, changes no system routes, and does not expose the service directly to the Internet; ports not listed in the configuration cannot be reached at all.

## Nodes and connection paths

{{< figure src="topology_en.png" link="topology_en.png" caption="A minimal deployment: a relay at home publishes the NAS, and a client on campus pulls it to local port 9000. The coordinator only handles authentication and discovery; application data travel encrypted directly between the two nodes." >}}

mayoiga nodes take one of four roles. The coordinator authenticates the nodes and tells them which services are available; application data never pass through it. A client can publish and pull services. A relay is a client that can be reached directly from outside, and it bridges the two ends when both sit behind restrictive NATs and cannot connect directly. A subnode is a machine with access to its local network only and no direct Internet access; all of its mayoiga communication goes through one designated relay in the same segment.

Every node belongs to a segment, such as "home" or "campus". Nodes in the same segment prefer a direct connection over the local network, and connections across segments go through relays in the target segment. The publishing side needs no public address and no open port in advance: when a connection is requested, it opens a reverse connection to the relay itself and joins it to the local service. Each new TCP connection chooses its path separately; when a relay cannot be reached, the connection switches to the next relay before any application data are sent.

When a new node joins, it shows a one-time device code on screen, and the node can join the network only after an administrator approves that code on the coordinator.

## Security

After that lesson with frp, we designed mayoiga to leave as little room for misconfiguration as possible. Every hop uses TLS 1.3 with the peer's certificate pinned, so a man in the middle presenting a different certificate is rejected. Services authenticate with the VLESS protocol from Xray-core. Each node generates its own Ed25519 key locally, and the coordinator only receives the public key; later requests carry a signature, a timestamp and a nonce to prevent replay. A relay only connects to services registered with the coordinator and cannot be used to reach arbitrary addresses on its local network.

mayoiga makes no attempt to disguise its traffic as another protocol and is not meant for getting around network policies. The project documentation states that deploying it on managed networks such as a campus network requires authorization first.

## Deployment

mayoiga is a single Go executable that embeds selected components of Xray-core. It comes with an interactive setup wizard in Chinese and English, and nodes run as systemd services of the current user without root access. When the configuration changes, the new configuration is checked first and then replaces the old one as a whole, stopping the old node before starting the new one; if the new configuration is invalid, the running node stays as it is.
