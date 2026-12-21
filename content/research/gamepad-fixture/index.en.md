---
title: "A Fixture for an Xbox Controller"
date: 2026-12-02
draft: false
description: "A 3D-printed fixture that holds an Xbox One S controller in front of dexterous robot hands. I proposed each design feature, Claude and Codex wrote it as parametric CAD, and I adjusted the details in Fusion."
summary: "A 3D-printed fixture that holds an Xbox One S controller in front of dexterous robot hands. I proposed each design feature, Claude and Codex wrote it as parametric CAD, and I adjusted the details in Fusion."
tags: ["CAD", "3D Printing", "Fusion", "build123d", "Robotics", "AI Agents"]
categories: ["Robotics", "Hardware"]
ShowToc: true
TocOpen: false
hidemeta: false
comments: false
searchHidden: false
---

After the [simulated controller]({{< relref "/research/xbox-gamepad-physics" >}}) was done, the next question was how the robot would operate the real controller. A VLA policy could grasp the controller and operate it directly, but my survey of the field taught me that embodied AI is far harder than I had thought before starting: just holding on to a controller steadily is already a hard problem at the research frontier. After thinking it over, I decided to start with a simpler problem. The pose of the controller is fixed, and the robot only operates a controller held at its base.

For that, I judged that the first thing to settle was making the position of the controller's front panel agree between the real setup and the simulation. This is the main goal of the project, because the front panel is where the controls are concentrated, and the rest of the structure was planned after it. The design drawings give the position of the front panel, so the simulation platform can place the front panel by the drawings and use it to calibrate the simulation against the real setup. This fixture is the design that came out of that reasoning. The CAD sources, the STL files for printing, the drawings for machining the aluminum plate and the assembly instructions are open source on [GitHub](https://github.com/5o1/gamepad_fixture); the packaged files are on the Releases page, and the original work is MIT-licensed.

I studied computer science and have no training in mechanical design. This fixture is my second CAD design. The first rebuilt a broken dovetail joint on the lab's Wanus data glove, and the third rebuilt a broken connector on a LinkerTA motion-capture arm; for both I measured the damaged part and reconstructed it in Fusion. The controller fixture is the only one designed from scratch. I proposed every design feature. Claude and Codex wrote each one as parametric CAD code in build123d and generated the STEP and STL files. I adjusted in Fusion the details that the agents found hard to understand or change, such as fillets and local mating faces, and I took the measurements of the real parts.

{{< figure class="portrait" src="photo_front.jpg" caption="The assembled fixture holding the controller, seen from the camera side." >}}

## Overall structure

The fixture is shaped like a lectern. At the bottom is a 240 × 130 × 10 mm aluminum plate held down by clamps at the table edge. A column stands on the plate, and the pivot at its top turns the cradle to set the angle at which the controller faces the camera. The cradle works like the clamp on a phone tripod: the lower jaw holds the bottom edge of the controller, and the upper jaw sits on a slider that runs along two Ø6 steel rods and is pushed down onto the top edge by springs. The controller's front panel rests against lips on both jaws, which fix where the front panel is and which way it points. Two stop screws hold the back. All contact faces are covered with silicone pads.

There are nine printed parts, all in black PLA. The fixture sits in front of the camera of a VLA policy, and colored parts might distract the policy, so the real parts and the simulation model are both black. The CAD figures below color each part differently so the parts can be told apart.

{{< figure src="photo_side_back.jpg" link="photo_side_back.jpg" caption="Side and back views. The side view shows the tilted cradle and the angle scale on the outside of the lug; the back view shows the two steel rods and the springs that push the upper jaw down." >}}

The sections below go through the main design features.

## A pair of toothed discs for the angle

The cradle turns about a horizontal axis and has to lock reliably at a set of angles. In the first version, Claude proposed a pair of face-toothed discs, known as a Hirth coupling. Each disc has a ring of radial teeth on one face. When the two discs are pressed together, the teeth mesh and lock the angle. To change the angle, you loosen the knob, let the discs separate, turn to the new position and press them together again. The fixed disc is held by three M3 screws on the lug at the top of the column. The moving disc is mounted on the cradle's hub and turns with the cradle. Each disc has 36 teeth, so one tooth is 10°. The axle is an M8 bolt tightened by a star knob on the outside. A sliding metal sleeve lets the hub move along the axle, so the teeth can disengage.

{{< figure src="hirth_en.png" link="hirth_en.png" caption="Exploded view of the discs. The fixed disc is moved to the left to show the teeth of the moving disc." >}}

At first I doubted that printed teeth would be accurate and strong enough, and I asked whether standard metal parts could replace them. With standard parts the whole pivot would have to be modeled again, so I decided to keep the printed discs and see how far 3D printing could go.

## A column with height steps, like a school desk

The first column was a single post with a fixed height. I changed it to the stepped height adjustment of a school desk. An inner post grows out of the base, with a gusset plate on each side. A rectangular sleeve slides over the post, and the lugs that carry the discs are at the top of the sleeve. An M6 bolt passes through the gusset plates, the sleeve and the inner post and locks them together. The inner post and the gusset plates each have a single hole, while the sleeve has three holes 15 mm apart. Raising the sleeve by 15 mm or 30 mm brings another of its holes in line with the bolt, which gives three heights.

{{< figure src="column_en.png" link="column_en.png" caption="Section of the column in the plane of the bolt. This is the lowest step, with the bolt through the top hole of the sleeve." >}}

With the sleeve over it, the inner post is thinner than the original one-piece column, which weakens its root. I tapered the root of the inner post on all four sides, so that it joins the base in a trapezoid, and beveled the lower end of the sleeve to match. In the lowest step, the end of the sleeve rests on these tapers.

## The cradle printed in two parts

The cradle is the part that holds the controller. It includes the lower jaw, the back wall, the holes for the steel rods and the hub that sits on the pivot. The rod holes run in the direction the jaw slides, and the bore of the hub runs along the pivot axis, so the two are perpendicular. In FDM printing, a vertical hole comes out round, while the top of a horizontal hole sags and loses accuracy. In one part with two perpendicular sets of holes, at most one set can be printed vertically. The printing was done by a print service, which chooses the orientation itself, and the first cradle came back printed standing up.

So I proposed splitting the cradle in two. The cut runs in along the bottom face of the lower jaw and forms an L-shaped joint. The cradle frame prints with the bottom of the lower jaw on the bed, so its rod holes are vertical. The hub prints separately with its disc face down, so its bore is vertical. Each part has one obvious large flat face that naturally goes on the bed, and that face sets the direction of the holes.

{{< figure src="split_en.png" link="split_en.png" caption="Exploded view of the cradle frame, the hub, the two joint screws and the steel rods. Each screw lies on the axis of a rod." >}}

The two parts are glued together and locked by two M3 × 10 screws, and the screws reuse the existing rod holes. The rod holes in the frame are blind at the bottom. Each screw head sits at the bottom of a rod hole, and the screw passes through the floor of the hole down into the hub, where it threads into a nut. Once the rods are in, each rod rests on a screw head and covers it, so the screws need no holes of their own. We moved the two rods inward from ±10 mm to ±8.25 mm so that about two thirds of each nut lies inside the hub. The rest of the nut and part of the screw shank are exposed on the sides of the hub, and the two half-exposed screws clamp the joint from both sides.

{{< figure src="split_sec_en.png" link="split_sec_en.png" caption="Section along the axis of one rod: the rod, the screw head at the bottom of the hole and the nut in the hub." >}}

## Relief blocks held only by friction

The upper jaw presses on the top edge of the controller, which is where the Xbox controller has its Pair button, so the earlier upper jaw had a fixed relief slot at the Pair button. To let the fixture hold other controllers too, such as a Switch controller, I proposed making the relief movable. A channel runs across the contact face of the upper jaw, and two small blocks sit in it. Pushing the blocks to one side leaves a gap for the button, and a different controller only needs the blocks moved.

The earlier design locked the blocks with screws, with through holes in the slider for them. I removed both the screws and the holes. The blocks and the channel are printed at their nominal drawing sizes, and once pressed into the channel the blocks are held by friction against its walls. At assembly the blocks are sanded until they move only with a firm push.

{{< figure src="slider_en.png" link="slider_en.png" caption="The contact face of the upper jaw, seen from the controller side. The two blocks are pushed to the right, and the empty part of the channel on the left (yellow) faces the Pair button of the Xbox controller." >}}

Each block is only 9.5 × 14 × 3 mm, about 0.4 cm³. When ordering, the print service flagged them as too small to print and billed each at its minimum of 5 cm³, and parts this small are also easy to lose. My solution borrowed from Bandai Gunpla kits: the two blocks print on one runner, joined to an outer frame by small gates, and are broken off at assembly, with the gate nubs sanded flat.

{{< figure src="runner_en.png" link="runner_en.png" caption="The runner for the two blocks, printed as a single part. Each gate is only 2 × 1 × 1 mm and is drawn in yellow." >}}

## Two stop screws

The lips locate the front panel, and the back also has to be held, or the controller can pitch up or down between the jaws. The earlier back support was a flat plate placed by fitting it to the reference mesh of the controller. This had two problems. The battery cover of the real controller is about 2 mm thicker than the mesh. Most controllers also have a slanted back, and their thicknesses differ, so a flat back support cannot hold a slanted back, and the controller sits crooked on it.

Claude's proposals for this were quite complex. The lower support used two push screws, two guide screws, springs, towers and a jam nut. The upper support used a self-locking wedge driven by a captive M3 × 50 screw, plus guide screws, springs and a U-shaped pad. Several of my own intermediate ideas, such as a screw pushing up a glued-on block, or pads of different thicknesses to set the position, still needed extra parts. The final design uses just two screws, and the screws themselves are the stops.

- There are only two points of support, because two points already fix the main line along which the back of the controller is supported.
- The lower stop is driven upward from the bottom of the lower jaw, along the direction of the guide rods. Its nut is glued into a pocket in the floor, and the tip of the screw meets the curved surface where the bottom of the controller starts to turn toward the back, 20 mm from the front lip. The controller is thicker at the top than at the bottom, so the lower point of support is farther from the back wall and needs a longer reach. A screw driven from the front would stick far out of the back wall, and the controller pressing on it would put a large moment on the wall and twist it. A screw driven from below avoids this. A nylon cap can go on the tip so the screw does not scratch the controller.
- The upper stop is close to the back of the controller and needs only a short reach. An M3 × 10 screw goes from the front into the back wall, its nut slides into a slot from the top, and the screw head bears directly on the back of the controller. Turning the screw in or out replaces swapping pads of different thicknesses.

{{< figure src="stops_en.png" link="stops_en.png" caption="Section of the cradle in its center plane. The dashed line is a section of the controller's reference mesh (by BatonyRobson, CC BY 4.0), drawn with its front panel against both lips. The mesh is thinner than the real controller and its bottom is inaccurate, so the figure shows a gap between the upper stop and the dashed line, and the lower stop reaches into it. On the real controller, both screws are turned until they just touch it." >}}

With the real fixture assembled, the two screws work exactly as I had imagined.

## How the agents and I divided the work

The agents were good at turning design features into code and checking the result. Claude discussed each design with me and had Codex implement it through [my multi-agent workflow]({{< relref "/interests/dratamer-dragirl" >}}). They wrote the parametric model in build123d and generated the STEP and STL files, dimensioned drawings, the bill of materials and the assembly instructions. They checked that parts did not interfere with each other, that each print fit the printer, and how each part should be oriented for printing. They also converted the fixture into collision bodies for SAPIEN and MuJoCo and checked in simulation whether the dexterous hands would hit the fixture while pressing buttons. Manufacturing changes, such as switching the base to an aluminum plate and then tapping its threads directly, were also theirs to make in the code and the drawings.

I had to step in on four kinds of problems. The first was design choices that the agents slipped in on assumption and then applied inconsistently. Some screw holes had clearance and others had none; some horizontal holes were teardrop-shaped and others were round. A teardrop hole has a pointed top, so the top of a horizontal hole does not sag in printing. Such places need a full review of every part by an agent once the design is roughly complete.

The second came from the agents' weak spatial imagination. The image understanding of GPT and Claude has improved over the past months, yet they are very reluctant to use it and prefer to tune by numbers. Once I reminded them to look at the renders, much of what was hard to grasp from the numbers became clear at once.

The third was connections and strength. A design described only in code, without explicit rules, always leaves some places that should be joined or blended unconnected, and some features are built for their own function alone and end up weak. The first printed cradle was dropped on the floor by accident and broke at once at a weak spot. Code checks can scan for such problems in batch, but the agents easily keep adding checks until they are caught in endless defensive gating, and pushing back against that took me a great deal of effort.

{{< figure src="first_print_broken.jpg" link="first_print_broken.jpg" caption="The cradle from the first print, when the cradle and the hub were still one printed part. It was dropped on the floor by accident and broke at once at a weak spot." >}}

The fourth was the agents' fondness for complex designs. They sometimes have trouble seeing what design is simple and sufficient, as with the stop structure above. That is when a human has to switch on a fiendish brain and find a way to simplify.

Local geometric details such as fillets and mating faces are awkward to describe in code, and the agents often got them wrong. I edited those directly in Fusion and handed the edited STEP back, and from then on my edited model was the reference for further changes. On November 3, looking at the first version in Fusion, I still had to ask how to rotate the view. By November 5, I could take over part of the editing.

## How much work it took

I counted the work on the fixture from the commit history and the session logs. The design commits are spread over two repositories: the controller-control project at first, and the separate gamepad_fixture repository from November 7. On 7 days the design changed and the changes were committed. On 4 more days we only discussed the design, and the changes were committed together later: November 6 for the column, and November 26 to 28 for the item-by-item revision of the cradle. The remaining days were light: on October 29 I proposed the first idea, and on the others the colors and documentation changed, or the pad thicknesses actually used at assembly were recorded.

{{< figure class="portrait" src="workload_en.png" link="workload_en.png" caption="Calendar of the work on the fixture, compiled from the commit history and the session logs; work after midnight counts toward the previous day. Dark cells are the heavy days, 11 in total." >}}

That makes about 11 days of substantial work, spread over the five weeks from October 29 to December 2, during which I was also working on the simulation platform and on data collection. A student trained in mechanical design would need about 5 days to design this by hand from scratch. With no background in mechanical design, I took roughly twice as many days with the agents' help and ended with a complete package that could go straight to printing and machining.

## Looking back

Assembly turned up one problem. The rod holes at the lower end of the cradle frame were modeled with zero clearance for a light press fit, and one rod would not go in. A rod first passes through the hole at the upper end and then has to line up with the lower hole 79 mm away, and a small error in the insertion angle adds up by the time it reaches the lower hole. I think the clearance of the holes should increase from top to bottom, and a reprint would follow that idea. This rod carries no load, so for now the part that would not go in stays outside the hole.
