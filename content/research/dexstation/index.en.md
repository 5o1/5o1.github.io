---
title: "dexstation: A Visual Console for Dexterous-Hand Data Collection"
date: 2026-12-19
draft: false
description: "The web console of a dexterous-hand data collection station, redesigned around visualization: one main view and a set of panes added as plugins, with the simulation and real-robot modes sharing one shell."
summary: "The web console of a dexterous-hand data collection station, redesigned around visualization: one main view and a set of panes added as plugins, with the simulation and real-robot modes sharing one shell."
tags: ["Robotics", "Dexterous Manipulation", "Teleoperation", "Data Collection", "Visualization", "SAPIEN"]
categories: ["Robotics", "Tooling"]
ShowToc: true
TocOpen: false
hidemeta: false
comments: false
searchHidden: false
---

The dexterous-hand station I use is a bimanual teleoperation platform with two arms and two hands. The operator controls the robot hands with a Manus data glove and drives the robot arms with a LinkerTA motion-capture arm. Before I took over the station, it ran a web console that a senior labmate had used from May to September.

{{< figure src="old_console.png" link="old_console.png" caption="My senior labmate's console: one-click script buttons on the left, a start/stop list of processes in the middle, hardware connection checks on the right and the log at the bottom. The page is rendered from the original code with placeholder data." >}}

That console has a simple design: a large set of one-click scripts laid out as a list of buttons. A new function only needs one more button in the list, which makes the console easy to extend, but the structure no longer holds up once the tasks become complex. I needed a full-stack system covering a digital twin, trajectory planning and signal feedback, and every stage of it needed its state visualized. The old layout left no space for visualization, so a new visual tool could usually only be added as a pop-up window.

To make my own work easier, I kept the old console's code that interfaces with the real robot and, on that basis, redesigned the console around visualization. The result is dexstation, a personal project from my research internship at Shanghai Jiao Tong University. The [simulated controller]({{< relref "/research/xbox-gamepad-physics" >}}) and the [controller fixture]({{< relref "/research/gamepad-fixture" >}}) were both eventually integrated into it. I proposed the design, and we (Claude, Codex and I) implemented it. The simulation and input parts are open source on [GitHub](https://github.com/5o1/dexstation) under the MIT license; the code that involves the real robot is not open source.

The figure below shows the overall data flow of dexstation. Teleoperation input is retargeted into commands for the arms and hands, while an AI agent supplies a whole motion sequence directly. Both kinds of commands are checked against the models and collision geometry of the twin scene, and the real robot executes only commands that pass. The data produced during execution feeds the panes, the recording and the external interfaces, and the agent gets its observations through those same interfaces.

{{< figure src="dataflow_en.png" link="dataflow_en.png" caption="The overall data flow of dexstation." >}}

## The main view and the pane grid

In the original console, a new visualization usually opened in a new window. As the windows multiplied, each had to be arranged by hand, and it was hard to watch them all at once. dexstation therefore keeps every camera feed and panel on one page and arranges them itself.

The console has two layers, a shell and its modes. The shell owns the layout, the styling and the life cycle of the panes; each mode owns its own devices and data. The session configuration bar and the toolbar sit at the top of the page, and the view area fills the space below.

The view area consists of one main view and a set of panes. The main view shows the station's main camera, camera_3, and takes the largest area. All other camera feeds and information panels are panes, ordered automatically in the grid by the weight each one declares, the same mechanism Hugo uses to order pages and menus by weight. Each pane's root element fills its assigned grid cell and lays out its content against the available size, with no fixed pixel height; the shell overlays the title bar in the top-left corner.

{{< figure src="console_sim.jpg" link="console_sim.jpg" caption="The console in simulation mode, replaying a recorded controller episode. The main view is at the top left; the six cells to its right hold the five auxiliary cameras and the signal pane declared by the controller task; the bottom row holds information panes such as ARMS AND HANDS and STATUS, and a second station camera." >}}

The overall layout stays the same in real-robot mode. The main view shows the real camera, and the simulated auxiliary cameras give way to panes such as the controller signals of the real robot and the twin, and the simulation twin itself.

{{< figure src="console_real.jpg" link="console_real.jpg" caption="The console in real-robot mode. The main view at the top left shows the real camera_3; to its right are the controller signal panes of the real controller and the twin, the simulation twin and the twin parameters; the bottom row holds ARMS AND HANDS, STATUS and a second station camera. No part was enabled and the gloves were sending no data at the time, so the STATUS pane shows the left hand's glove and retargeting in red." >}}

Any pane can be enlarged to the full view area, and Esc restores the grid. In the camera-only layout, all camera feeds are arranged in 16:9 cells of equal size, and pinned information panes remain in the layout.

## Pane plugins

The original console was easy to extend, since anything new could simply be added to the list, and that quality was worth keeping. For visualization, however, every task needs to show something different, and if all of it were built into the console, each new task would mean changing the console itself. Panes are therefore added as plugins, and what a pane does is entirely up to its plugin. The shell only allocates the grid cell, overlays the title bar and manages the pane's lifecycle; the plugin decides what the pane displays and which interactions it offers.

Each plugin declares the pane's id, title and weight, and picks one of two types. A camera pane only names a camera, and the shell displays the feed. A web module pane implements two functions, `mount` and `unmount`. On mounting, the shell passes in the pane's root node and a set of interfaces for subscribing to the session state, issuing actions and speaking prompts, and the module renders its own interface inside the root node. Both workbenches and tasks can declare panes and cameras: a workbench declares the cameras mounted on the station, and a task declares the views and panels specific to that task. The controller task, for example, declares five auxiliary cameras, on the button face, the back, the two sides and the table top, plus the controller signal pane described below.

The console currently provides a simulation mode and a real-robot mode. Each mode registers the capabilities it supports with the shell, for example whether parts can be enabled and disabled individually, whether a simulation twin can run alongside, and which cameras it provides. A pane decides what to display and which operations to offer from these capabilities, so a pane implemented once can be reused in both modes. On a mode switch, the shell first confirms that every process and device of the current mode has been released, and then starts the target mode.

## Workbench and task configuration

In the original console, device and task parameters were written directly into the commands of the startup scripts, so changing the task or adjusting a device meant editing the scripts one by one. The two kinds of parameters change at different rates, however. The geometry, cameras and calibration of the workbench are shared by many tasks, while the objects, auxiliary views and recorded data vary from task to task. dexstation therefore separates them into a workbench configuration and a task configuration, and keeps the parameters of the runtime environment in a site configuration of their own.

| Configuration | Describes | Main contents |
| --- | --- | --- |
| Site | The environment the console runs in | Service ports, Python environments and data directories; the session's default workbench, task, input source and control rate; the main view's rendering settings, the snapshot resolution and delay, and overrides of the pane weights |
| Workbench | The fixed station | Geometry and poses of the table, the table frame and other fixtures; models, mounting poses and motion parameters of the arms and hands; the station cameras; calibration results for teleoperation and the real robot; joint limits and safety-check parameters; physics parameters of the simulation |
| Task | The task performed on the station | Compatible workbenches; objects and fixtures with their initial poses; the robot's initial state; auxiliary cameras, panes and action buttons; task-specific input sources and session options; the data to record and the evaluation method |

Workbench configurations support inheritance: a new workbench can name a parent and declare only what differs, for example a replaced camera or an updated calibration. When a session starts, the console checks that the task and the workbench are compatible and then composes the two configurations into one complete scene.

## Panes added so far

### Controller signals

When recording controller manipulation, it is hard to tell from the camera images alone whether a button was really triggered: the fingers cover the buttons, and the travel of the triggers and sticks cannot be read accurately from an image. We therefore added a signal pane that draws the controller's actual output on a picture of a controller in real time, with buttons, triggers and sticks all shown continuously by their travel.

The controller graphic comes from the open-source project [gamepad-overlay](https://github.com/sevaht/gamepad-overlay). We added an API that feeds controller signals into it, which makes the graphic independent of where the signals come from. Through this API, the pane can connect to the virtual controller in the simulation platform or to a physical controller plugged into the real station, whose signals are read from the operating system's input device. While recording on the real robot, the operator can confirm on the page that the controller registered each action. When the simulation twin is enabled in real-robot mode, the console also shows the twin controller's signals alongside, with the real controller highlighted in yellow and the twin in green for comparison.

{{< figure src="gamepad_signals.png" caption="The signal pane of the controller task, showing the signals read back from the simulated controller: the left stick pushed up and to the right, A pressed and the right trigger at about three quarters of its travel. The state is a constructed example." >}}

### ARMS AND HANDS

In my senior labmate's console, setting up a teleoperation link meant starting several processes separately, including the hand driver, the gloves, the motion-capture arm and the robot arms. Each process had its own group of script buttons in the list, and they had to be stopped in a prescribed order. The ARMS AND HANDS pane was designed to reduce these tedious startup scripts to buttons on a visual diagram: the operator clicks the part to enable, and the console carries out the required steps.

The pane shows the two arms and two hands as top-down silhouettes rendered from the robot's initial pose in simulation. In real-robot mode, each part of the silhouette is a button, and clicking a part enables or disables that part's synchronization with the real robot on its own. Two more kinds of buttons raise the arms to their initial position and open the hands, for each side separately.

The diagram also displays the state of each part by color: grey means disabled, yellow means enabled but not yet following, green means following commands, and red means a fault. A part shows yellow while its input is not yet ready, while it is initializing, or while its target has failed a safety check and the arm holds its last valid target (described below). The legend lists only the colors currently in use.

{{< figure src="arms_hands.png" caption="The ARMS AND HANDS pane: the left arm is following, the left hand is disabled, the right arm is not yet following and the right hand reports a fault. The state is a constructed example." >}}

### STATUS

STATUS is a typical numeric pane. Teleoperation involves the fourteen joints of two arms and the ten fingers of two hands, and their values change constantly. People do not usually check such numbers one by one, so an anomaly is easy to miss. The pane therefore turns abnormal values red and lists them at the top of the table, so that the operator notices an anomaly as soon as it occurs and can quickly find its cause.

To help locate the cause, the table shows three angles side by side for each joint: Master is the angle read from the motion-capture arm, Cmd is the command sent to the robot arm after mapping, and Sim is the angle the arm actually reaches in simulation. The three columns correspond to the input, the command and the response, so the position of the red cells points to the problem. When the input is interrupted, all three columns of that arm turn red; when a command is clamped, Cmd turns red; and when the response differs from the command by more than a threshold for a set duration, Sim turns red. The hand section shows each finger's maximum error and whether the finger has reached a joint limit.

{{< figure src="status.png" caption="The STATUS pane: the simulated angle of the right arm's J2 lags its command by about 8°, so its cell turns red and R J2 Sim appears at the top. The state is a constructed example." >}}

### Glove overlay

The quality of the retargeting is hard to judge from numbers, because a human hand and the robot hand have different joint structures and their joint angles cannot be compared directly. We therefore draw the poses of both hands in the same image and judge by eye whether the gestures match.

The glove overlay draws two kinds of graphics on the simulation image: lines and nodes for the hand skeleton tracked by the Manus glove, and rings that mark the joints and fingertips of the robot hand, with one color per finger. The skeleton is drawn at the actual size of the human hand, so it is smaller than the robot hand overall. Comparing the bend and direction of fingers of the same color shows directly where the retargeting (described below) deviates. The overlay is display-only; it does not affect control commands and is not written to the recording.

{{< figure src="glove_overlay.jpg" link="glove_overlay.jpg" caption="The glove overlay in a frame where the operator pinches the thumb and index finger. The colored lines are the hand skeleton tracked by the Manus glove, and the rings on the robot hand mark the corresponding joints and fingertips. The image is rendered offline from a glove recording, with the robot hand posed by the default retargeting method." >}}

### Simulation twin

Whether results tuned in simulation carry over to the real robot depends on how closely the two match. If an operation is performed once in simulation and once on the real robot and then compared, the two runs already differ from each other, and the source of a deviation is hard to identify. Real-robot mode therefore provides a simulation twin pane, which compares the two within a single operation.

Once the twin is enabled, teleoperation commands are sent to the real robot and to the simulation at the same time, and the real camera image and the twin image are shown side by side for direct comparison. Before the twin is enabled, the pane shows a pre-rendered still of the initial scene; when the twin is closed, the console keeps the last frame of every virtual camera.

{{< figure src="twin_compare.jpg" link="twin_compare.jpg" caption="The real camera_3 image (left), the simulation twin's rendering of the same view (middle) and the two blended (right). The twin scene does not model the orange clamps or the colors of the base plate, so the clamps appear translucent in the blend." >}}

## Retargeting the arms and hands

Teleoperation has to convert the operator's motion into joint commands for the robot, a step called retargeting. The arms and the hands differ from their input devices in different ways, so each has its own retargeting.

### Arms

The LinkerTA motion-capture arm is designed to correspond to the AR5 robot arm joint by joint, but the two have different joint ranges. The station's original mapping copied joint angles: it added a fixed offset to each joint and then clamped the result to the AR5's range. When one joint is clamped while the others keep following, the shape of the whole arm changes. An operator rolling the upper arm could see the robot turn its forearm, and when the elbow passes through straight, the same pose can be described by two joint sets that differ by 180°, so copying joint by joint swings the arm widely into its joint limits.

We therefore map the arm by pose. Let \(\hat q\) be the motion-capture arm's joint angles plus the fixed offsets, without clamping. In each control cycle, the AR5's forward kinematics at \(\hat q\) gives the hand position \(\hat p\), hand orientation \(\hat R\) and elbow position \(\hat e\) that the operator intends. The robot's joint angles \(q^*\) are then solved from

$$
q^* = \operatorname*{lex\,min}_{q \in \mathcal{Q}} \; \bigl( E_{\text{hand}}(q),\; E_{\text{elbow}}(q),\; E_{\text{joint}}(q) \bigr)
$$

$$
\begin{aligned}
E_{\text{hand}}(q) &= \frac{\lVert p(q) - \hat p \rVert^2}{s_p^2} + \frac{\lVert \log(\hat R^\top R(q)) \rVert^2}{s_R^2} \\
E_{\text{elbow}}(q) &= \lVert e(q) - \hat e \rVert \\
E_{\text{joint}}(q) &= \sum_{j=1}^{7} \left( \frac{q_j - \hat q_j}{v_j} \right)^2
\end{aligned}
$$

Here \(p(q)\), \(R(q)\) and \(e(q)\) are the robot's hand position, hand orientation and elbow position at joint angles \(q\), \(\mathcal{Q}\) is the set of joint angles within the joint ranges, \(s_p\) and \(s_R\) bring the position and orientation errors to a common scale, and \(v_j\) is the speed limit of joint \(j\). The operator \(\operatorname{lex\,min}\) minimizes the three terms in lexicographic order. The hand-pose error \(E_{\text{hand}}\) comes first; among solutions with nearly the same hand error, the solver takes the one with the smallest elbow error \(E_{\text{elbow}}\); if several still remain, it takes the one closest to the motion-capture arm's own joints, with the smallest \(E_{\text{joint}}\). The hand pose therefore always has priority, and the one extra degree of freedom of the seven-axis arm is used to make the elbow follow the operator.

While the motion-capture arm stays within the AR5's ranges, \(q = \hat q\) makes all three errors zero, so the solution equals the joint copy. When \(\hat q\) leaves the ranges, the solver picks another joint set that keeps the hand pose. If the target pose is unreachable, the arm holds its last reachable output, the ARMS AND HANDS pane shows that arm in yellow, and the reason is written to the session state and the recording.

### Hands

My senior labmate's console was used for a bottle-cap unscrewing task, so its retargeting included preset finger joint angles for gripping the cap. My task is operating a controller and has no such need, so I removed the preset grip, and the solver computes the robot hand's pose entirely from the operator's gesture.

The hand input is the hand skeleton tracked by the Manus glove, and the output is the target values of the G20 hand's 20 motors. A human hand and the G20 hand differ in size and in joint structure, so we mainly match the directions of the finger bones and add the pinch term of the DexPilot method. The robot hand's joint angles \(q\) are solved from

$$
\min_{q} \; L_{\text{dir}}(q) + \lambda L_{\text{pinch}}(q)
$$

where \(\lambda = 0.1\) weights the pinch term. The first term, \(L_{\text{dir}}\), matches the bone directions:

$$
L_{\text{dir}}(q) = \frac{1}{\sum_k w_k} \sum_{k} w_k \, \rho\bigl( \lVert d_k(q) - \hat d_k \rVert \bigr)
$$

Here \(\hat d_k\) is the unit direction of the human hand's \(k\)-th finger bone in a palm frame, \(d_k(q)\) is the unit direction of the corresponding link of the robot hand, and \(\rho\) is the Huber loss, which limits the influence of a few large errors. The weight \(w_k\) is 1/4 for the fingertip segments and 1 for the others. Unit directions carry no length, so the difference in size between the two hands does not affect the match.

Matching directions alone cannot guarantee that two fingertips touch, because small errors along the finger bones add up to a visible gap at the tips. The second term, \(L_{\text{pinch}}\), therefore constrains the relative positions between fingertips and from the wrist to each fingertip:

$$
L_{\text{pinch}}(q) = \frac{1}{\lvert \mathcal{P} \rvert} \sum_{(i,j) \in \mathcal{P}} w_{ij} \, \rho\!\left( \frac{\lVert v_{ij}(q) - \hat v_{ij} \rVert}{\ell} \right)
$$

Here \(\mathcal{P}\) is the set of constrained point pairs, \(v_{ij}(q)\) is the vector from point \(i\) to point \(j\) on the robot hand, and \(\ell\) is the length of the robot hand. The target vector \(\hat v_{ij}\) is normally the corresponding vector \(h_{ij}\) on the human hand, scaled by \(s\), the ratio of the two hand lengths. For the thumb tip and another fingertip, it also depends on whether the operator's two fingertips are closing together, written as \(z_{ij}\):

$$
\hat v_{ij} =
\begin{cases}
\varepsilon \, h_{ij} / \lVert h_{ij} \rVert, & z_{ij} = 1 \\
s \, h_{ij}, & z_{ij} = 0
\end{cases}
$$

The solver decides this in every frame from the distance between the operator's two fingertips: \(z_{ij} = 1\) below 12% of the hand length and \(z_{ij} = 0\) above 20%. Between the two thresholds it keeps the value of the previous frame, which prevents repeated switching near the boundary. When \(z_{ij} = 1\), the target distance becomes \(\varepsilon\), which is close to zero, and the weight \(w_{ij}\) rises from 1 to 200, so the optimization pulls the robot hand's two fingertips into contact.

The console's top bar offers four hand retargeting methods, which can be switched during a session. We recorded glove data for both hands with the 13-step recording protocol (its guide is described under Voice prompts) and compared the four methods frame by frame on pinching, curling, spreading, thumb opposition and smoothness. The method described above was the only one that closed the pinches, so it became the default.

## Safety checks with the digital twin

During teleoperation with my senior labmate's console, one accident happened again and again: the LinkerTA motion-capture arm hung down, and the AR5 robot arm followed it and slammed hard into the table. Since we have a set of digital twin assets that corresponds one to one to the real station, it occurred to me that the twin could be used to prevent these collisions.

The collisions happened because the original mapping only handled joint ranges. When the motion-capture arm hangs down, the corresponding robot pose lies below the table top, yet every joint angle may still be within its allowed range, so the command was sent as usual. To recognize such a command, the control program has to know where each link of the arm will be at the target pose and where the table is. The twin scene contains both: the kinematic models and collision geometry of the arms and hands, and the geometry and positions of the table top, the table frame, the column and the floor. A command can therefore be tested for collisions in the twin scene before it reaches the real robot.

### Checking teleoperation commands

Based on this, we added a check to the teleoperation chain, shared by the simulation and real-robot modes. Before a new arm target is sent, the kinematic model computes the position of every link at the target pose, and each link is tested for collision against the obstacles in the scene. The arm links are tested against the table top, the table frame, the column and the floor, and the robot hand against the table top and the table frame. The test uses the same collision geometry as the physics simulation. Touching the table is allowed, and any penetration makes the target invalid. Besides collisions, the joint angles must lie within the soft limits. Seen from the shoulder, joints 3 to 7 and the end flange must also stay within the directions spanned by the four corners of the table and below a maximum elevation.

{{< figure src="workspace_volumes.jpg" link="workspace_volumes.jpg" caption="The two arms seen from the front. The table is red, and the two shades of green are the regions that the direction check allows for the left and right arms. The directions of the table corners set the side boundaries, and the maximum elevation sets the upper one. Only the part above the table top is drawn, and the outer boundary is the maximum reach of the arm." >}}

A target that fails the check is rejected as a whole, and the arm holds its last valid target. When the motion-capture arm hangs down, the robot arm stops at the last valid target before the table and descends no further; once the motion-capture arm returns to a valid position, the robot arm resumes following.

### Preflighting automatic motions

Motions that the console executes automatically need the same protection, for example raising the arms to their initial position or running a scripted motion sequence. The full trajectory of such a motion is known in advance, so all of it can be preflighted before the real robot moves: the motion is compiled into the reference trajectory that the real arm controller will execute millisecond by millisecond, and the arm's collisions, joint angles and directions are checked at every sample.

The real arm lags behind its reference trajectory, so the preflight also predicts the actual motion of the arm's flange with dynamics parameters identified from measurements on the real arm (damping, friction, stiffness and payload). If the predicted speed leaves the allowed envelope, the preflight lengthens the motion until the envelope holds. A scripted sequence that passes the preflight receives a certificate bound to its start pose, scene configuration and motion parameters. The real robot executes only sequences with a valid certificate and recertifies each one against the actual start pose before execution.

### Comparison at run time

These checks are only as reliable as the match between the twin and the real robot, and the twin pane is used to verify that match at run time. When the twin is enabled, it starts from each part's current measured pose and then receives the same commands as the real robot, with the arm response modeled by the same identified parameters. A clear difference between the real image and the twin image points to a problem in the calibration or the model.

{{< figure src="twin_runtime.jpg" link="twin_runtime.jpg" caption="The real camera_3 image (left) and the simulation twin (right). Seen from the same viewpoint, the controller, the fixture and the table appear at the same positions in both; the two arms were outside the frame at the time." >}}

## Voice prompts

An operator who is teleoperating the robot with the gloves on can hardly keep watching the screen, so prompts shown only in the panes may not be noticed in time. The console therefore has two APIs built into the web page, one for text-to-speech (TTS) and one for text prompts. The console itself and the pane plugins share the same prompt mechanism.

- `speak(text)` synthesizes a piece of text and speaks it. The speech is generated inside the web page by the browser's speech synthesis interface (the Web Speech API); if the browser has no suitable voice, a beep is played as a substitute.
- `banner(text)` shows a line of text in the page's shared message line, and an empty value clears it.

The shell passes both APIs to a plugin when it mounts the pane, so a new task can use speech and text prompts directly without implementing them. The console queues all speech at three levels, error, warning and info, and only a higher-level message can interrupt the one being spoken; speech from plugins has the info level. When the input of one arm is lost, for example, the console announces it at the warning level, which interrupts whatever a plugin is saying.

Recording glove data takes the operator through 13 steps in order: opening the hand, making a fist, bending each finger in turn, pinching, and so on. The operator has to perform the actions continuously and in time, and cannot easily consult instructions along the way, so the console guides the whole process. The screen shows the current action and a countdown in large type, with the next action and the progress below; at the start of each step, the console also speaks the name of the action.

{{< figure src="glove_guide_en.png" caption="The glove recording guide: step 2, the fist, with 3 seconds left; the thumb curl comes next. The state is a constructed example." >}}

## Recording and snapshots

Starting a recording in a running session creates an episode. To make it obvious whether a recording is running, the main view shows a red border for its whole duration. Notes can be added at any time during the recording.

### Publishing and subscribing to topics

Different tasks need to record different data: a grasping task is concerned with the height of the object, and the controller task with the controller signals and the touch on the fingertips. If the recorder read each of these itself, every new kind of data would mean changing the recorder. We therefore use a publish-subscribe mechanism similar to that of ROS to separate producing data from recording it. A data source publishes to a named topic, the recorder subscribes by name, and neither needs to know how the other is implemented.

Task code uses topics through two functions:

```python
context.topics.publish("tabletop/cube_height_m", height_m)
unsubscribe = context.topics.subscribe("tabletop/*", callback)
```

`publish` publishes a value or an array, and every message automatically carries two timestamps, the simulation time and the system's monotonic clock, for aligning data from different sources. `subscribe` registers a callback; topic names may contain wildcards, and the return value cancels the subscription. The console publishes its own data as topics as well, including the robot's state and commands, the poses of the task objects and the task signals; in real-robot mode, these also include joint torques and the temperature and tactile readings of the robot hands.

The topics to record are declared in the task configuration:

```json
{
  "recording": {
    "mode": "extend",
    "topics": [
      {"topic": "tabletop/cube_height_m", "encoder": "jsonl"},
      {"topic": "robot/left_hand/tactile/*", "encoder": "jsonl"}
    ],
    "ros2": [
      {"topic": "/task/state", "type": "std_msgs/msg/String", "encoder": "jsonl"}
    ]
  }
}
```

With `mode` set to `extend`, the listed topics are added to the default recording; with `replace`, they take its place. `encoder` sets the format written to disk. `jsonl` and `npz` are built in, and a task can also supply its own encoder. The `ros2` entry subscribes directly to external ROS 2 topics. Camera images are too large for topics and are recorded through a separate video channel.

Apart from recording, external programs can list the current topics and their rates and read the latest data through an HTTP interface.

### Snapshots

Diagnosing a problem or calibrating the cameras often requires all images and states from the same moment, and images captured separately cannot be aligned in time. A snapshot therefore saves the complete scene at one moment, including the images of all views, the full simulation state and the intrinsics and extrinsics of the cameras. Since the operator's hands are occupied during teleoperation, a snapshot can be given a delay and is saved automatically when the countdown ends.

## Interfaces for AI agents

In the later stage of my research, an AI agent generates the motion trajectories from the camera images. They are computed and preflighted in the twin first and then verified on the real robot. A web page is designed for people, and an agent needs programmatic access to the same information and operations. On top of its HTTP interface, the console therefore has an MCP (Model Context Protocol) adapter, through which agents such as Claude can call its functions as tools. The tools fall into three groups:

- **Observation**: read the session state, the configuration, recent events and topic data, get camera images, and render simulation snapshots.
- **Simulation**: start and stop simulation sessions, preflight a motion sequence, and preview it in simulation.
- **Real robot**: read the measured joint angles of the arms, execute a motion sequence that has passed the preflight, and stop the real-robot session.

Each tool declares the modes it applies to and whether it only reads, writes to the simulation or operates hardware. The adapter only forwards requests; the console itself performs all validation and safety checks. A trajectory generated by an agent therefore follows the same rules as a sequence written by hand: the real robot executes only sequences with a valid certificate and recertifies them before execution.

## Rendering and transport

Building the console around panes has a performance cost: every additional camera pane adds another feed to render, encode and transmit, and as the panes multiply, this becomes the bottleneck. We addressed it in three places: data passing, video encoding and job scheduling.

The control process writes the latest state into shared-memory channels. Each channel has three slots; the writer fills one slot, commits it atomically and wakes the waiting readers with a futex. The render process hands the images to NVENC on the GPU for H.264 encoding, and the browser decodes them with WebCodecs.

The main view holds 60 fps. An auxiliary pane is rendered only while it has a subscriber, and closing the pane stops its rendering and encoding. GPU jobs are scheduled so that the recording and the main view meet their deadlines first, and the remaining time is allotted to the auxiliary panes.

## Looking back

### From teleoperation in simulation to a digital twin

The focus of this console shifted gradually along with my research. My early work centered on the simulation platform. The idea was to use the teleoperation devices to control the arms and hands in simulation and to collect data of them operating the simulated controller. Once I had built all the assets this required, I found that the approach did not work well. The lab's G20 hand is far from the proportions of a human hand. Teleoperating a simulation with motion-capture devices also gives the operator no feedback, and holding a real controller does not solve this, because the two hands differ in size. Teleoperation turned out to be much harder than letting an agent generate trajectories directly from the camera images.

The focus then moved to using the simulation assets as a digital twin: an agent works out the motion in the twin and then verifies it on the real robot. The features of the real-robot mode were designed around this need. The work went on for several months and gradually grew into what it is today.

### Shell and plugins

As far as possible, I built the features that serve only my own research as plugins and abstracted the parts everyone can use into the shell, so that what I made would be useful to more people than just me. This separation also decouples the code that agents produce and helps keep maintenance debt from piling up.

### Working with AI agents

This is probably the most complex system I have ever built with AI agents. In my view, they are still a long way from programming by wish, for two important reasons. The first is their endless defensive design and checking, which gradually piles up into debt as the hours go by and has to be cleaned up from time to time. The second is that they lack a view of the overall architecture: without deliberate planning, the same function gets written many times over in different places. The check that the arm joint angles lie within their allowed range, for example, had been written separately in seven places, including the teleoperation mapping, the control loop, the replay and the preflight.

So the quality of the driver still matters a lot.
