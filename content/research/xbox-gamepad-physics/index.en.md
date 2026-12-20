---
title: "A Physically Simulated Xbox One S Gamepad"
date: 2026-11-05
aliases: ["/projects/xbox-gamepad-physics/"]
draft: false
description: "A physically interactive Xbox One S gamepad for simulation, supporting SAPIEN, MuJoCo and Isaac Lab and outputting standard gamepad signals."
summary: "A physically interactive Xbox One S gamepad for simulation, supporting SAPIEN, MuJoCo and Isaac Lab and outputting standard gamepad signals."
tags: ["Robotics", "Simulation", "Dexterous Manipulation", "MuJoCo", "SAPIEN", "Isaac Lab"]
categories: ["Robotics", "Simulation"]
ShowToc: true
TocOpen: false
hidemeta: false
comments: false
searchHidden: false
---

I have a second-hand Xbox One S controller that I bought from someone in an online group about ten years ago. In September, while thinking about what to work on, I wanted to salvage something from years of accumulated know-how that had never amounted to anything. Then, watching embodied-AI demos where people teleoperate humanoids with a gamepad, I wondered whether it would be fun to flip it around and have a robot operate the controller.

For a robot to actually press a gamepad, there first has to be a gamepad in simulation that can be pressed the same way. Training policies and building a data-collection platform both depend on it. So as a first step, I worked with AI coding agents to build a digital twin of this Xbox One S controller. It can be pressed in SAPIEN, MuJoCo and Isaac Lab, its buttons give a "click" when pressed, it outputs signals in the same format as the real controller, and on Linux it can even pose as a system gamepad. The code and releases are open source on [GitHub](https://github.com/5o1/xbox_gamepad_physics); installation uses the wheel and resource zip from the Releases page. The code is MIT-licensed, and the gamepad model keeps its author's CC BY 4.0 license.

{{< video src="teleop_v0.3.0.mp4" poster="teleop_v0.3.0.jpg" caption="Teleoperation demo: keyboard and mouse drive two floating grippers, one holding the gamepad and the other pressing buttons and pushing the sticks. The gamepad signal read back is shown on the right." >}}

Below is a brief look at the technical steps behind the asset. A detailed technical report may follow later.

## Preprocessing the open-source mesh

The model is [BatonyRobson's Xbox One S controller](https://sketchfab.com/3d-models/xbox-one-s-controllergamepad-animated-a62cf7475b7d4ead9fbf1a86e5a2b6a4) on Sketchfab (CC BY 4.0). We picked it from several candidates because it is already split into 16 meshes by part, with the buttons, sticks and triggers as separate pieces, and the author animated the buttons, so the animation tells us which way each part moves and which point it rotates about. We scaled the whole model to meters using the overall width Microsoft publishes and converted it to the simulators' coordinate frame, keeping the model's own local dimensions for now.

{{< figure src="cover.jpg" caption="A Blender Cycles render serves as the appearance reference; the look in every simulator is tuned against it." >}}

The visual mesh is fine for rendering but not for collision. The shell is an open thin skin, and the original mesh has some intersecting triangles. Running convex decomposition on it directly either fills in the button openings and the inside of the grips, or cuts it into thousands of small pieces hugging the skin that a hand can't hold at all. So we first repaired it into a collision-only base mesh: 17 parts, each a closed solid, with decorative detail removed and only the surfaces that fingers touch kept.

{{< figure src="meshbase.jpg" caption="Collision base mesh, colored by part." >}}

Collision geometry is generated from this base mesh, using SDF by default, with CoACD convex decomposition as an option. After a sweep over CoACD parameters, the shell ended up as 121 pieces, bulging at most 2.42 mm beyond the original surface.

{{< figure src="coacd.jpg" caption="CoACD collision hulls overlaid on the gamepad; each color is one convex piece." >}}

## Compatibility across physics engines

The gamepad has to work in SAPIEN (RoboTwin), MuJoCo and Isaac Lab, so joints and signals are defined once and all three backends read the same spec. The spec has 20 joints: the buttons are prismatic joints, the D-pad is two rocking revolute joints, the triggers are revolute joints, and each stick uses two perpendicular revolute joints for tilt plus a prismatic joint for clicking it in.

The signal format follows SDL3's gamepad layout, with 6 axes and 26 button slots, of which the Xbox One S uses 21; the pair button is reported as a separate event. The state also carries a mask saying which channels the device has. The simulated and real gamepads output the same state, so a program reading a gamepad doesn't need to know which one is on the other end. It also works the other way: signals can be converted into joint positions, so dragging a control with the mouse in the browser inspector poses the gamepad to match. The teleoperation demo takes a different route, with keyboard and mouse steering the grippers to actually press the gamepad.

This state can also be handed straight to the operating system. On Linux, the simulated gamepad can register as an Xbox 360-compatible virtual controller, visible to any game or program that reads gamepads through SDL or evdev. In other words, when the robot hand presses A in simulation, the game receives an A press.

Of the three backends, SAPIEN and MuJoCo work normally for now, while Isaac is still a preview. MuJoCo 3.16.0 gets the sign wrong when computing SDFs for some meshes. An upstream PR ([#3689](https://github.com/google-deepmind/mujoco/pull/3689)) fixed it but hadn't been released yet, so we built a wheel from a fork with the patch and used that, then switched back to the official package once the fix shipped in 3.17.0. Later, to implement clicky buttons and steadier joint limits, we started maintaining forks of [SAPIEN](https://github.com/5o1/SAPIEN) and [MuJoCo](https://github.com/5o1/mujoco). The RoboTwin/SAPIEN backend can run batched on GPU physics, and MuJoCo also has a Warp-based batched backend, mainly intended for reinforcement learning.

{{< figure src="renderers.jpg" caption="The same gamepad rendered in each backend: the whole gamepad on top, ABXY close-ups below." >}}

## Automated asset build chain

Between the author's original model and the files the three simulators load sit many layers of intermediate products: the corrected shell, re-baked textures, separated static parts, the visual and collision base meshes, convex hulls, and further down the kinematics, motion contract, physical parameters and each backend's own files. Whenever an upstream layer changes, everything downstream has to be regenerated. Running scripts by hand in the right order makes it easy to miss a step or end up with old and new outputs mixed together, so the repository encodes these steps as two dependency graphs (DAGs).

The first lives on the maintainer side. It generates everything from the author's model down to the CoACD hulls; the collision base mesh and hulls described earlier are two of its stages. It needs Blender 4.5.9 and CoACD 1.0.14. Each stage's output is a read-only version directory, named by the date plus a hash computed from the generator code, tool versions, parameters and upstream versions. If none of those changed, the existing version is reused; if any did, a new version is generated, and old versions are never overwritten. `resource_versions.json` can pin the version each stage uses. Unpinned stages pick the newest version compatible with their upstream, and rolling back is just a matter of changing a version number back. In late November we corrected the mesh and normals of the original model's shell, and the downstream textures, static parts, both base meshes and the hulls all got new versions; the old ones are still in the repository.

The second runs on the user's machine through `build-resources`. The Release resource zip holds snapshots of the selected version of each stage, and the wheel carries the parameter evidence: the public sources from the next section, collected into JSON. Kinematics, the motion contract, appearance, collision, physical parameters, and the RoboTwin and MuJoCo files are all generated locally, without Blender or CoACD. After generating a node, the builder records a fingerprint: the SHA-256 of each input file, of the generator code and of the upstream outputs, plus the calibration parameters. On the next run, any node whose fingerprint changed is rebuilt along with everything downstream of it, and the rest are skipped. For example, if we change a button's peak force in the parameter evidence, kinematics and appearance are skipped, while the nodes that use those parameters and everything downstream of them are rebuilt. Nodes are generated in a temporary directory first and replace the real one only after all of them succeed, so a failure partway through never leaves a mix of old and new resources. Isaac's USD is not part of this graph; it is built separately inside Isaac's AppLauncher from the outputs of the common nodes.

{{< figure src="build_dag_en.png" link="build_dag_en.png" caption="The asset build chain (click for full size). Top left, the maintainer side generates versioned assets, and the selected versions go into the Release resource zip; bottom right, the user's machine generates each backend's resources. Edges implied by other paths are omitted." >}}

## Designing the gamepad's physical behavior

The parameters for every moving part come from public sources. The sticks follow the datasheet of an ALPS stick module. Button peak forces come from a publicly posted set of Xbox controller button-force measurements (taken on a different generation of the controller), and small buttons without measured data take values within the ranges given in switch design handbooks. The maximum stick tilt is the datasheet's 23°; with both axes pushed to their ends, the diagonal would exceed 32°, so we added a circular limit as well. The stick joints originally used friction, sized by whether the stick would drift on its own when the gamepad was shaken. We later found that this friction, combined with the stick-click preload, could jam the stick, so in the RoboTwin backend we replaced it with damping.

The buttons started out as linear springs, pushing back in proportion to how far they were pressed. Real buttons don't work like that: at a certain force, the dome or metal leaf inside suddenly collapses, the finger feels a click, and that is when the signal fires. The buttons now follow that behavior. The restoring force rises with travel to a peak, drops sharply past it, then slowly rises again, and the signal fires at a threshold on the falling segment. The curves come in four families by mechanism: silicone domes, tactile switches, stick clicks and the D-pad's metal domes. ABXY, the D-pad, both bumpers, both stick clicks, and View, Menu, Guide and pair all use this model; the triggers and stick tilt do not. All three backends use the same set of curves.

{{< figure src="snap_curves.png" caption="Restoring force against travel for the four button families, with travel normalized to full travel and force to peak force (torque for the D-pad). The blue line is the single-curve model shared by all three backends; the two dashed lines are the reference curves it fits, before the flip (not yet pressed) and after the flip (pressed)." >}}

To check that these parts can really be pressed, we pushed each control in turn with a small sphere. With the body fixed, almost every control produced a signal; the exception is the pair button, which is recessed into the shell, so the sphere hits the shell first. With the body free, pushing a trigger pushes the whole gamepad away, much like an unattended gamepad on a desk.

{{< figure src="sphere_contact.jpg" caption="With the body fixed, the sphere presses A; the bottom right shows the signal read back." >}}

Neither the shape nor the physical parameters have been checked against the real controller yet. The shape comes next: mount the real gamepad on a stand, compare photos from the lab camera against the digital twin, and correct the positions of the sticks and buttons on the front face.

{{< figure src="real_vs_twin.jpg" caption="A top-down phone photo of the real gamepad (left), the Cycles render (center), and a half-transparent overlay of the two (right). The photo was aligned to the render by translation, rotation and uniform scaling using the Xbox button, ABXY and the D-pad, which differ by less than 1 mm. The two sticks are off by 1 to 1.5 mm, and the outline around the grips doesn't line up either. The sticks stand higher than the face, and the phone's viewing angle differs from the render camera's, so this photo alone can't tell how much of the error comes from the model itself." >}}

## Wishbook

This gamepad could also go into VRChat as a prop in an avatar's hands: as a streamer presses the real controller, the gamepad in the avatar's hands presses the same button and pushes the same stick. I haven't built it yet. I'm writing it down here, and maybe one day, looking back at this, I'll find the motivation to make it.
