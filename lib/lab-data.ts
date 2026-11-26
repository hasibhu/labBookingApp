import type { Equipment, LabItem, Room } from "./types";

export const rooms: Room[] = [
  {
    id: "eeg-lab-haus-1",
    kind: "room",
    name: "EEG lab Haus 1",
    sysadmin: "Dr. Anna-Lena Tebbe",
    description:
      "A quiet, sound-attenuated suite for stationary and mobile EEG sessions. The room has a preparation area, a control desk and space for a participant plus an experimenter.",
    tags: ["EEG ready", "Sound-attenuated", "Control desk"],
    tip: "Use the preparation area for gel application and leave the sink clean. Keep the door closed during recordings.",
  },
  {
    id: "vr-motion-capture-lab",
    kind: "room",
    name: "VR/motion capture lab",
    sysadmin: "Dr. Jonas Keller",
    description:
      "A dedicated tracking space with an eight-camera motion capture rig, VR workstations and room to move. Book the room when your study needs the full capture volume.",
    tags: ["VR", "Motion capture", "Tracking volume"],
    tip: "Do not move the capture cameras. Ask the lab team before changing the calibration or tracking volume.",
  },
  {
    id: "eeg-lab-haus-5",
    kind: "room",
    name: "EEG lab Haus 5",
    sysadmin: "Dr. Nora Fischer",
    description:
      "A second EEG suite in Haus 5, set up for longer recordings. It supports both stationary and mobile EEG hardware.",
    tags: ["EEG", "Mobile EEG", "Quiet room"],
    tip: "Long sessions are welcome, but leave 15 minutes at the end for cleanup and saving data.",
  },
  {
    id: "small-room",
    kind: "room",
    name: "Small room",
    sysadmin: "Dr. Angeliki Charalampaki",
    description:
      "A compact, quiet room for pilots, interviews and short experiments. The VR PCs and Vive headsets can be used here when they are moved from the main lab.",
    tags: ["Quiet", "Flexible setup", "Pilot studies"],
    tip: "The room is not fully soundproof. Keep sessions short and let the lab team know if you move equipment in.",
  },
  {
    id: "phd-room",
    kind: "room",
    name: "PhD room",
    sysadmin: "Lab team",
    description: "A small room used for quick pilots, demos and portable equipment storage.",
    tags: ["Pilots", "Demos", "Portable"],
    tip: "Keep the room tidy and return any equipment you move out of it.",
  },
];

export const equipment: Equipment[] = [
  {
    id: "vr-pc-1",
    kind: "equipment",
    name: "VR PC 1",
    location: "VR/motion capture lab",
    description:
      "A VR-ready workstation in the motion capture lab, set up with the standard study tooling and headset connections.",
    tags: ["VR", "Workstation"],
    tip: "Log out of personal accounts and leave the workstation ready for the next person.",
  },
  {
    id: "vr-pc-2",
    kind: "equipment",
    name: "VR PC 2",
    location: "Now at: Small Room",
    description:
      "A second VR workstation, currently set up in the Small room while a study is running.",
    tags: ["VR", "Workstation", "Movable"],
    tip: "This PC is currently in the Small room. Return it to the VR lab when the study ends.",
  },
  {
    id: "motion-capture-computer",
    kind: "equipment",
    name: "Motion capture computer",
    location: "VR/motion capture lab",
    description:
      "The workstation that runs the eight-camera motion capture system and records tracking data.",
    tags: ["Motion capture", "Workstation"],
    tip: "Save recordings to the lab drive, not the desktop, before you finish.",
  },
  {
    id: "vive-pro-eye-1",
    kind: "equipment",
    name: "Vive Pro Eye 1",
    location: "VR/motion capture lab",
    description:
      "HTC Vive Pro Eye headset with built-in eye tracking, stored in the VR/motion capture lab.",
    tags: ["VR", "Eye tracking"],
    tip: "Clean the headset and controllers with the supplied wipes after use.",
  },
  {
    id: "vive-pro-eye-2",
    kind: "equipment",
    name: "Vive Pro Eye 2",
    location: "Now at: Small Room",
    description:
      "A second Vive Pro Eye headset, currently on loan to the Small room.",
    tags: ["VR", "Eye tracking", "Movable"],
    tip: "Currently in the Small room. Use the marked case when moving it.",
  },
  {
    id: "meta-quest",
    kind: "equipment",
    name: "Meta Quest",
    location: "PhD room",
    description:
      "A standalone VR headset kept in the PhD room for quick pilots and demos.",
    tags: ["VR", "Standalone"],
    tip: "Keep the controllers and charging cable together with the headset.",
  },
  {
    id: "motion-capture-system",
    kind: "equipment",
    name: "Motion capture system (8 cameras)",
    location: "VR/motion capture lab",
    description:
      "The lab's eight-camera optical tracking system. Book it together with the motion capture computer for capture sessions.",
    tags: ["Motion capture", "8 cameras"],
    tip: "Only lab staff should change camera positions. Run a short calibration check before recording.",
  },
  {
    id: "motion-tracker-glove",
    kind: "equipment",
    name: "Motion tracker glove",
    location: "VR/motion capture lab",
    description:
      "A wearable glove for hand and finger tracking inside the motion capture volume.",
    tags: ["Motion capture", "Wearable"],
    tip: "Check the glove size before the session and store it flat in its case.",
  },
  {
    id: "vive-tracker-2",
    kind: "equipment",
    name: "Vive Tracker 2.0",
    location: "VR/motion capture lab, movable",
    description:
      "A portable Vive tracker for attaching to props or body segments. It can be used outside the main lab.",
    tags: ["Tracking", "Movable"],
    tip: "Charge the tracker after use and return it to the VR lab charging station.",
  },
  {
    id: "stationary-eeg",
    kind: "equipment",
    name: "Stationary EEG",
    location: "EEG lab",
    description:
      "The lab's stationary EEG amplifier and cap set for high-density recordings in the EEG lab.",
    tags: ["EEG", "Stationary"],
    tip: "Use the provided cap sizes and clean the electrodes after each session.",
  },
  {
    id: "mobile-eeg",
    kind: "equipment",
    name: "Mobile EEG",
    location: "EEG lab, movable",
    description:
      "A portable EEG setup for recordings outside the lab. Please return all parts to the EEG lab after use.",
    tags: ["EEG", "Movable"],
    tip: "The mobile kit contains the amplifier, cap and carrying case. Check that all parts are back before returning it.",
  },
  {
    id: "polar-h10",
    kind: "equipment",
    name: "Polar H10 heart rate sensor",
    location: "Movable",
    description:
      "Chest-strap heart rate sensor for synchronising physiological data with VR or EEG recordings.",
    tags: ["Heart rate", "Wearable", "Movable"],
    tip: "Wipe the strap after use. Do not machine wash the sensor or leave it attached to the strap.",
  },
  {
    id: "vr-laptop",
    kind: "equipment",
    name: "VR LAPTOP",
    location: "PhD room",
    description:
      "VR-capable laptop kept in the PhD room for portable demos and testing.",
    tags: ["VR", "Laptop", "Portable"],
    tip: "Keep the laptop plugged in when it is stored and return the charger with it.",
  },
];

export const allItems: LabItem[] = [...rooms, ...equipment];

export function getItemById(id: string): LabItem | undefined {
  return allItems.find((item) => item.id === id);
}
