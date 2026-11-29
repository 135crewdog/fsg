# The NASA F-4C's sources

Every report the NASA F-4C was built from or checked against: what it is, where to find it, and what was taken from it. Links only: the reports themselves are not kept in this repo (the owner's choice, 28 November 2026). The links worked on that day.

What WAS kept is the reading of them: `aircraft/f4c/data/` holds the numbers as they were read from the scanned pages, with page numbers, how each was read and every cell still in doubt. Its own `README.md` is the fuller record; this file is the index.

## Used for the airplane's numbers

| Report | Where | What was taken from it |
|---|---|---|
| **NASA CR-2144.** Heffley, R. K., and Jewell, W. F., "Aircraft Handling Qualities Data", Systems Technology, Inc., December 1972. Section IV, the F-4C | [NASA report server, record 19730003312](https://ntrs.nasa.gov/citations/19730003312) ([PDF](https://ntrs.nasa.gov/api/citations/19730003312/downloads/19730003312.pdf), 7 MB). PDF pages 67 to 113; a printed page number is the PDF's less 6 | The F-4C's own numbers: weight, balance and inertias; its ten flight conditions; trim, lift and drag against Mach; every stability derivative; the periods and damping, augmentation off and on; the feel system, stability augmentation and control system as diagrams. Record: `data/cr2144-f4c.json` |
| **AFWAL-TR-80-3141 Part III.** Mitchell, Myers, Teper and Johnston, "Investigation of High-Angle-of-Attack Maneuver-Limiting Factors, Part III: Appendices - Aerodynamic Models", Systems Technology, Inc., December 1980. Appendix I, "F-4J Extended Angle-of-Attack Simulation Model" | DTIC ADA101648: [citation](https://apps.dtic.mil/sti/citations/ADA101648); [a copy at zaretto.com](https://zaretto.com/sites/zaretto.com/files/F-14-data/ADA101648.pdf) (4 MB). PDF pages 17 to 66; a printed page number is the PDF's less 16 | The shape of every aerodynamic term in angle of attack, from -10 to 110 degrees: its 28 tables, the equations that add them up, its constants and control travels, and its own validation against wing rock and a departure. Record: `data/afwal-f4j.json` |
| **NASA TN D-6425.** Anglin, E. L., "Static Force Tests of a Model of a Twin-Jet Fighter Airplane for Angles of Attack from -10 to 110 deg and Sideslip Angles from -40 to 40 deg", August 1971 | [NASA report server, record 19710021854](https://ntrs.nasa.gov/citations/19710021854) ([PDF](https://ntrs.nasa.gov/api/citations/19710021854/downloads/19710021854.pdf)). Figure 7, PDF pages 36 to 50 | Side force, yawing moment and rolling moment against sideslip beyond 10 degrees, where AFWAL's model says it is no longer good. Record: `data/tnd6425-f4.json` |
| **The F-4C flight manual.** T.O. 1F-4C-1, 1 October 1970 | No link: the repo does not record where its copy came from | Thrust (10,900 lb at MIL and 17,000 lb in full afterburner for each J79-GE-15); the flap settings and their times; the stall, buffet, wing rock and recovery as described in section VI; the limits of section V; the full-flap stall speed. Each figure used is quoted with its place in the manual in `tests/checkride/f4c-reference.js` |

## Read for the plan; no numbers taken directly

AFWAL-TR-80-3141's model was itself made from these NASA reports, so their findings are in the airplane by way of it.

| Report | Where | Note |
|---|---|---|
| **NASA TN D-5361.** "Analysis of Lateral-Directional Stability Characteristics of a Twin-Jet Fighter Airplane at High Angles of Attack", August 1969 | [NASA report server, record 19690022959](https://ntrs.nasa.gov/citations/19690022959) ([PDF](https://ntrs.nasa.gov/api/citations/19690022959/downloads/19690022959.pdf)) | The F-4's directional divergence at high angle of attack |
| **NASA TN D-6091.** "Dynamic Stability Derivatives of a Twin-Jet Fighter Model for Angles of Attack from -10 deg to 110 deg", January 1971 | [NASA report server, record 19710005159](https://ntrs.nasa.gov/citations/19710005159) ([PDF](https://ntrs.nasa.gov/api/citations/19710005159/downloads/19710005159.pdf)) | Roll and yaw damping. A known doubt, left unchanged: its yaw damping holds to 60 degrees where AFWAL's falls to zero at 45 (`docs/milestones/3.md`) |
| **NASA TN D-7721.** "Wind-Tunnel Investigation to Determine the Low Speed Yawing Stability Derivatives of a Twin Jet Fighter Model at High Angles of Attack", August 1974 | [NASA report server, record 19740023393](https://ntrs.nasa.gov/citations/19740023393) ([PDF](https://ntrs.nasa.gov/api/citations/19740023393/downloads/19740023393.pdf)) | High-angle-of-attack yaw derivatives |

## Named as sources, with less on record

- **The UIUC F-4 model** (Scott and Selig). Read for the plan: one flight condition of constants, from Roskam's textbook (`docs/milestones/3.md`). No numbers taken. No link recorded.
- **AFFDL-TR-73-125** and related reports on the F-4E's stall, departure and spin. Listed among the project's sources; milestone 3's plan does not record it as read, and no numbers came from it.
- **The performance manual, T.O. 1F-4C-1-1.** Looked for and not found. It would settle the half-flap takeoff figures (`docs/milestones/3.md`, "Open at the close").

## Precedents (how others built the same kind of airplane)

- Richard Harrison's FlightGear F-14 and F-15, JSBSim fighters built from the same kind of reports: <https://zaretto.com/f-14>.
- The Zaretto F-4X (a JSBSim F-4S made from AFWAL-TR-80-3141): a precedent, not a source. No number here is copied from it.

## What is gone

The working files of the chats that read these reports (the page images, both raw readings, the full 340 KB transcription with every plotted point measured) were never committed and no longer exist. `data/README.md` says what each record leaves out.
