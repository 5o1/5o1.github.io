---
title: "Teleoperating a Panthera Arm with a Laptop Webcam"
date: 2026-09-02
aliases: ["/projects/panthera-webcam-teleop/"]
draft: false
description: "A toy from when I first got into robotics: a laptop webcam estimates the pose of my right arm, and a Panthera-HT arm follows the wrist left-right and up-down."
summary: "A toy from when I first got into robotics: a laptop webcam estimates the pose of my right arm, and a Panthera-HT arm follows the wrist left-right and up-down."
tags: ["Robotics", "Teleoperation", "MediaPipe", "ROS 2"]
categories: ["Robotics"]
ShowToc: false
TocOpen: false
hidemeta: false
comments: false
searchHidden: false
---

When I first got into robotics, I built a small toy: the built-in webcam of my laptop estimates the pose of my right arm, and a Panthera-HT six-axis arm follows my wrist left-right and up-down. The whole setup uses a single ordinary RGB camera, with no depth camera and no motion capture. I did not record a video at the time, so this is a short introduction based on the code and the experiment logs. The code is in the [Panthera-experiments](https://github.com/5o1/Panthera-experiments/tree/a0a2aa54398cc15e6b17bca0c36e9d01e46d0c61/ros2_ws/src/panthera_vision_teleop) repository.

{{< figure src="cover.jpg" link="cover.jpg" caption="The workbench with the Panthera-HT arm (center, toward the back). The photo was taken after the teleoperation experiment; the yellow part on the table belongs to a later peg-in-slot task." >}}

## From the camera to the arm

The camera frames go to MediaPipe's [Pose Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/pose_landmarker), which estimates 33 body keypoints from a single image; the program uses only the right shoulder, elbow and wrist. The vision part runs in its own Python environment and sends the observation of each frame to ROS 2 over a WebSocket. On the ROS 2 side, a node first checks the format and time order of the messages, then converts the displacement of the right wrist relative to the right shoulder into a target position for the end effector, and finally hands the target to HighTorque's official [ROS 2 driver](https://github.com/HighTorque-Robotics/Panthera-HT_ROS2).

The conversion starts from the moment teleoperation is enabled. When the enable key is pressed, the program records both the position of the right wrist relative to the shoulder and the position of the end effector, and from then on follows only the operator's movement relative to this starting point, so the operator does not have to stand in a fixed spot. Left-right movement in the image maps to the Y direction of the end effector and up-down movement to the Z direction, with scale factors of 0.25 and 0.12: moving the wrist 10 cm sideways moves the end effector 2.5 cm in Y. Changes below 2 mm are ignored, and the target may move at most 5 cm from the starting point in Y and 4 cm in Z. The target position also passes through an exponential moving average and limits on velocity and acceleration, which reduce jumps between consecutive frames.

The camera delivers more than ten frames per second, but the official driver waits for the arm to finish one command before it handles the next. If every frame were queued, the arm would keep executing a backlog of old targets after the operator stopped moving. The program therefore uses only the latest frame: the WebSocket side drops old messages it has not had time to process, and at most one command is executing at any time. When the right arm cannot be seen clearly, the connection drops, no new target arrives within 0.5 s, or the arm reports a fault, the program stops sending commands and stays disabled. It does not resume by itself when data return; the operator has to enable it again, which sets a new starting point from the pose at that moment.

## What worked and what did not

We first recorded about 6 minutes of movements with only the camera connected and no arm, to check the signal in each direction. The vision part sent 18.35 frames per second on average, of which 14.82 reliably identified the right shoulder, elbow and wrist, and both left-right and up-down movements gave clear signals. The forward-backward signal was unusable. A monocular camera can only infer distance from a single image, and while the operator stood still, the estimated forward-backward distance of the wrist kept fluctuating by about 65% of the signal produced by deliberate forward-backward movement. The orientation of the end effector would require the plane of the arm, defined by the shoulder, elbow and wrist; when the arm is straight, the three points are nearly collinear and the plane is undefined. When the gripper was controlled by the distance between thumb and index finger, a naturally relaxed hand was also classified as a pinch. On the real arm, therefore, only Y and Z were enabled, and forward-backward motion, orientation and the gripper stayed off.

The experiment on the real arm lasted about 167 seconds and went through five phases: the right wrist held still, three left-right swings, three up-down swings, three small circles in the vertical plane, and finally stopping and holding still. The figure below shows the complete record of this run.

{{< figure src="yz_run_en.png" link="yz_run_en.png" caption="Record of the run on the real arm (click to enlarge). Top: the movement of the operator's right wrist relative to the shoulder. Middle and bottom: the target position, the measured position and the commands actually sent for the end effector in Y and Z, relative to the starting point. The shaded areas are the five phases; from 47 s to 81 s the operator was waiting between two phases, and that span is cut out of the figure." >}}

The arm moved in the same directions as the operator. No commands were sent during the still and the stop-and-hold phases, and after the operator stopped, the arm did not keep chasing old targets. The weak point was the speed of following: the whole run sent only 66 commands, fewer than one per second on average, the measured position lagged clearly behind the target, and the circles came out much smaller than the target. The cause is the official driver interface, which waits for each move to finish. We later wrote a continuous control backend that solves inverse kinematics 50 times per second to replace this interface, but did not run the full pipeline with the camera on the real arm again.
