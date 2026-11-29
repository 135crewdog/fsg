# Milestone 3, feel round 1: the owner's flight of 0.0.24, what was found, and what he decided

28 November 2026. The first feel round on the simple F-4C (`docs/milestones/3-replan.md`, "Feel rounds, as the owner flies"). The plan and its lines are in that file; it is the record and is not edited here.

Evidence labels as in `CLAUDE.md`. The investigation was flown headless in Node on `fsg` at `353cce9` (version 0.0.24) and on Wings' own code at `6d689b7`, by throwaway scripts that are not in the repo; nothing was changed in the app or the aircraft to get it. **Supported** unless marked. What was then built is at the end.

## What the owner saw (version 0.0.24, on his iPhone)

- "Takeoff seemed good." "Loop was good." "Low and fast was fun."
- "Closed pattern was difficult to fly, but doable. Definitely never made it down to 150 on final."
- "The roll response seems twitchy. Don't get me wrong, the roll rate feels good and the way I imagine a 3rd gen fighter would feel. But trying to keep wings level is a constant balancing act. In turns, I expect control force to change as I bleed energy in a turn. But trying to maintain a constant AOB turn is almost impossible."

## The causes

### Roll: "a constant balancing act"

**The simple F-4C rolls as Wings does.** Every roll number is within about 15% of Wings', and a little calmer if anything. Nothing went wrong in bringing Wings' roll across.

**Against the data-built jet he flew in 0.0.22, three things differ:**
- **A small tilt does about seven times as much.** One degree of tilt past the dead zone is 3.3 degrees a second of roll at 250 knots and 5.9 at 400. On the data-built jet it is 0.5 and 0.8, because of its softer stick middle.
- **A bank does not stay.** With the roll tilt level, a 30 degree bank eases out at about half a degree a second. Holding it takes 0.1 to 0.3 degrees of tilt past the edge of the 1.5 degree dead zone, where the next degree is worth 3 to 6 degrees a second. The data-built jet's bank stays put.
- **It coasts.** Let go from 10 degrees of tilt and it rolls on another 10 degrees. The data-built jet rolls on 1 to 2.

**A pilot model shows the same picture.** With a 0.3 s reaction and a hand unsteady by 1 degree, it rocks through 3 to 4 degrees either side about eleven times in 30 s on the simple jet and on Wings. On the data-built jet it does not rock. (The model is now `tests/checkride/tilt-pilot.js`, with its rules in its header.)

**The phone adds a link between pull and roll** (arithmetic on `src/input/tilt.js`):
- A sideways lean of the phone reads as more roll the flatter the phone is held, and more again when pulled back. Turned like a steering wheel, it reads true.
- Held 45 degrees back, a 1.4 degree lean reads 2.0 degrees. Pulled back another 10.6 degrees, it reads 2.5.
- So for a hand that leans the phone, changing the pull in a turn changes the roll.
- The owner (below) holds his "leaned back, turned like a wheel", so this is the smaller part for him.

**Not the cause:**
- **The copilot's feet and the yaw numbers.** With the feet on there is no wobble at any speed: the slip dies in one or two swings, as on Wings. Feet off, both wobble alike (2.9 s period at 250 knots, each swing 62% of the last). A stiffer, steadier nose changed nothing.
- **Adverse yaw.** 0.3 degrees of slip in a small roll.
- **Pulling.** A pull in a 30 degree bank rolls it 2 degrees in 5 s; Wings 7.
- **Speed bleed.** The bank eases out at the same half degree a second at 2, 4 and 6 g.
- **The roll task spoiling the pitch task through the airplane.** The path error goes from 0.61 to 0.65 degrees.
- **A little extra delay.** A pilot 0.30 s late against 0.33 s: 1.5 degrees against 1.6.
- **The camera and the HUD's bank scale.** Both are Wings' own (read, not flown).

### The pattern: "never made it down to 150"

- **150 is not a speed this jet goes to.** With gear and full flaps the phone level holds 200 knots at any power; power only changes the climb or descent. With flaps 1/2 it holds 246.
- **150 takes 10.6 degrees of back tilt, held all the way down.** Wings takes 8.0. Ease it 2 degrees and it is 8 knots fast in 10 s, with the path 2.7 degrees steeper.
- **Power does not slow it on final.** The thrust a 3 degree final needs is 8,770 lb at 150 knots and 8,880 at 200, 1% apart. Wings' are 11% apart. From 200 knots on final at the power 150 takes, it is still at 193 after a minute. Idle does slow it: 16 s to 150.

**Not the cause:**
- **Pitch twitch.** One more degree of tilt on final is 0.8 degrees of angle of attack and 1.4 knots in 5 s. That is calmer than Wings (1.1 degrees and 1.6 knots), and 0.0.22 was 9 degrees and 14 knots.
- **Drag.** Level at idle, 250 to 150 takes 23 s; Wings 25 s.
- **The boards' pitch.** They add 0.4 degrees of tilt.

## What was measured

### Roll (250 / 400 knots)

| | Simple F-4C (0.0.24) | Wings | Data-built (0.0.22) |
|---|---|---|---|
| Roll for 1 degree of tilt past the dead zone, degrees a second (at 180 knots: 1.9, 2.0, 0.3) | 3.3 / 5.9 | 3.7 / 6.8 | 0.5 / 0.8 |
| 5 degrees of tilt for half a second: bank 2 s later | 6.0 / 10.4 | 6.7 / 11.9 | 0.9 / 1.4 |
| Roll rate at 10 degrees of tilt and at full tilt, degrees a second | 28, 91 / 51, 170 | 31, 104 / 58, 191 | 8, 73 / 22, 193 |
| Time to reach the rate (63%); time to stop, s | 0.32, 0.79 / 0.25, 0.56 | 0.28, 0.67 / 0.22, 0.52 | 0.39, 0.42 / 0.43, 0.32 |
| Coast after letting go from 10 degrees of tilt, degrees | 10.0 / 10.6 | 10.7 / 11.1 | 0.7 / 1.7 |
| Hands off from 30 degrees of bank: after 10 s | 25.2 / 25.9 | 27.0 / 26.3 | 29.4 / 30.4 |
| Hands off, wings level, 20 s | stays (0.1) | stays | stays |
| Slip in a full-tilt roll, feet on / off, 250 knots | 3.8 / 6.9 | 4.1 / 7.4 | not flown |
| Pilot model, wings level, 400 knots | 1.5 degrees rms, 4 left to 3 right, 11 swings | 1.6, 11 | 0.3, 1 |
| Pilot model, hold 45 degrees of bank | 1.2, 11 swings / 1.9, 12 | 1.3, 10 / 1.9, 12 | 0.6, 0 / 0.7, 0 |

The data-built jet departed in the 6 g set-up and the 60 degree bank set-up at 250 knots, so it was not measured there.

### Pattern (gear and full flaps)

| | Simple F-4C (0.0.24) | Wings |
|---|---|---|
| Phone level holds | 200 knots (flaps 1/2: 246) | 200 |
| Back tilt on a 3 degree final at 150 / 170 / 200 | 10.6 / 6.3 / 0 degrees | 8.0 / 4.6 / 0 |
| Back tilt at 150 with flaps 1/2 (level) | 14.1 degrees, angle of attack 15 of a 21.7 degree stall | no 1/2 setting |
| Thrust on a 3 degree final at 130 / 150 / 170 / 200, lb | 9,770 / 8,770 / 8,440 / 8,880 | 7,690 / 7,060 / 7,050 / 7,850 |
| Level, 250 to 150: idle; idle with boards | 23 s; 17.5 s | 25 s; 17.7 s |
| The same at the power a 3 degree final takes; with boards | 107 s; 38 s | 81 s; 33 s |
| The same at the power level flight at 150 takes | stops at 199 knots | stops at 182 |
| On final from 200 at 150's power, after 60 s | 193 knots | 182 |
| One degree more back tilt, after 5 s | 1.4 knots slower, 0.8 degrees more angle of attack, path 0.8 shallower | 1.6, 1.1, 1.2 |
| Tilt eased 2 degrees, after 10 s | 8 knots faster, path 2.7 degrees steeper | 10.5, 4.0 |
| Pilot model on final, path error | 0.49 degrees | 0.82 |

## What was tried, as measurements only

### Roll

Full-tilt roll rate is unchanged except where shown.

| Change | 1 degree of tilt, degrees a second (250 / 400) | 10 degrees of tilt | Wings level at 400 | Hold 45 degrees at 250 | Cost |
|---|---|---|---|---|---|
| As it was | 3.3 / 5.9 | 28 / 51 | 1.5 degrees, 11 swings | 1.2, 11 | |
| Softer middle in roll, a third | 2.2 / 3.9 | 20 / 35 | 0.9, 9 | 0.9, 11 | |
| Softer middle, a half | 1.7 / 3.0 | 15 / 27 | 0.7, 7 | 0.7, 10 | A 45 degrees a second roll at 400 knots takes 14 degrees of tilt, not 9 |
| Softer middle, two thirds (the data-built jet's) | 1.1 / 2.0 | 11 / 20 | 0.4, 5 | 0.6, 6 | The same roll takes 16 degrees; runway steering softer in the middle too |
| Dead zone 0.5 degrees | same | | 2.5, 15 | 1.5, 11 | Worse |
| Dead zone 3 degrees | same | | 1.1, 7 | 1.2, 10 | A wider band of nothing, then the same edge |
| Bank stays (the roll-back from sideslip a quarter) | 3.9 / 6.4 | 33 / 55 | 1.7, 10 | 1.4, 9 | Full tilt 107 / 177 / 179 (Wings 102 / 180 / 183); the sloppy stall banks to 79 degrees, not 54 |
| Bank stays (no roll-back at all) | | | | | The sloppy stall ends not upright, 7,700 ft lost: it would fail a checkride line |
| Roll stops sooner (the rate kept) | 3.6 / 6.1 | 31 / 53 | 1.6, 9 | 1.2, 11 | Coasts 7 degrees, not 10; no steadier |
| Stiffer, steadier nose | same | | 1.6, 10 | 1.2, 12 | Nothing gained; the bank eases out faster |
| Two thirds and bank stays | 1.3 / 2.1 | 13 / 21 | 0.5, 6 | 0.5, 2 | Both of the above |

With "bank stays", a 30 degree bank reads 30.6 / 29.4 after 10 s hands off.

### Pattern

A trim that follows the flaps, in a scratch copy of the control run.

| | As it was | Full flaps on-speed, 1/2 half of it | Full on-speed, 1/2 as before | Full holds 170 |
|---|---|---|---|---|
| Phone level: full / 1/2 flaps | 200 / 246 | 150 / 197 | 150 / 246 | 170 / 216 |
| Back tilt on final at 150 | 10.6 degrees | 0 | 0 | 6.2 |
| Pilot model on final, path error | 0.49 degrees | 0.25 | 0.25 | 0.49 |
| Takeoff, eased to 10 degrees | off at 178 knots, nose 10 | same | same | same |
| After liftoff, phone level, flaps left at 1/2: nose 13 s later | 17 degrees | 39 | 17 | 28 |
| Full flaps put down at 250 knots, tilt held: 12 s later | 650 ft higher, 1.5 g | 1,025 ft, 1.9 g | 840 ft, 2.0 g | 870 ft, 1.7 g |
| To hold 200 knots with full flaps | phone level | 10.6 degrees forward | 10.6 forward | 6.4 forward |
| Go-around, tilt held, flaps to 1/2: 12 s later | nose 42 degrees, 780 ft higher | nose 24, 370 ft higher | nose falls to 1, 170 ft lower | nose 33, 580 ft higher |

In every column the landing stall is 121 knots and it recovers in under a second.

**A lighter stick when slow, as Wings had, was not flown.** Wings' own numbers show what it would give: 8.0 degrees instead of 10.6, with each degree of tilt worth about 1.4 times as much. It needs Wings' extra bite on the runway, which is a change to the shared physics.

## What the owner decided (28 November 2026), in his words where he gave them

- **The roll:** "Yes, like 0.0.22." The two-thirds softer middle, on roll only. The pitch stick stays a straight line. (This replaces, for roll, his answer 3 of the re-plan: "Wings' straight line".)
- **A bank that stays:** "decide after the softer roll." Not in this round.
- **The flaps and the trim:** "Full: 150. 1/2: about 200." With gear and full flaps the phone level holds on-speed, about 150 knots; with flaps 1/2 about 200; clean stays 350. (This replaces his answer 1 of the re-plan, "Flaps and trim: like Wings", and the plan's line "Gear and flaps down: it settles between 180 and 220 knots".)
- **How he holds the phone:** "leaned back, turned like a wheel."
- **His flaps on final in 0.0.24:** not answered yet.
- **The picker** did not ask for motion access again after a switch (the re-plan's PR 2 question).

## Still open

- Whether a bank should stay where it is left. It still eases out at about half a degree a second; "bank stays" above is what was measured.
- Whether his flaps on final were at Full or at 1/2.
- The lighter stick when slow was not flown.
- Whether Wings itself feels the same in roll to him: headless the two roll alike.

## What was built

### (a) A softer middle to the roll. Version 0.0.26

The roll stick of the simple F-4C goes through the softer middle FSG already had (`gentle` in `src/input/pilot.js`: half tilt sends a quarter, full tilt sends all); the pitch stick is sent as it is held. An airplane's settings now say how each half of the stick is sent (`stick: { pitch: 'straight', roll: 'gentle' }` in `src/sim/aircraft/f4c-simple.js`); the data-built F-4C and JSBSim's Cessna are unchanged, softer on both. The airplane itself is not changed. On the ground the tilt is the pedals, so the steering has the softer middle too.

The lines, written before it was built (`tests/simple-f4c-feel.test.js`), and what was measured:

| Line | 0.0.24 | 0.0.26 | |
|---|---|---|---|
| Full tilt still sends the full roll stick: the roll rate at 250, 400 and 600 knots within 2% of 93, 166, 173 degrees a second | 92.9, 166.1, 172.6 | 92.9, 166.1, 172.6 | Met |
| One more degree of tilt past the dead zone gives a third of what it did, within 15%: 1.1 at 250 knots and 2.0 at 400 | 3.34, 5.91 | 1.11, 1.97 (0.333 of it) | Met |
| The pitch stick sent is the stick held, to the last digit, at every tilt | | at each of 801 tilts | Met |
| The test pilot, wings level for 30 s at 400 knots: the bank's rms error half of 0.0.24's or less | 1.48 degrees | 0.44 (0.30 of it) | Met |
| The test pilot, a 45 degree banked level turn for 30 s at 250 knots: the same | 1.23 degrees | 0.56 (0.46 of it) | Met |
| Every line of PR 3 and PR 4 still passes as written | | they do | Met |

Reported, no pass or fail:

| | 0.0.24 | 0.0.26 |
|---|---|---|
| The tilt a 45 degrees a second roll takes at 400 knots | 9.0 degrees | 16.2 |
| Coast after letting go from 10 degrees of tilt, 250 / 400 knots | 10.0 / 10.6 degrees, from 27 and 51 degrees a second | 4.1 / 4.1, from 11 and 20 |
| Hands off from a 30 degree bank, after 10 s, 250 / 400 knots | 25.2 / 25.9 degrees | the same: the airplane is the same |
| On the roll at 100 knots, a 10 degree tilt for 3 s: the nose comes round (the line: 1 to 10 degrees) | 4.36 degrees, 14.7 ft off the centreline | 1.72, 5.8 ft |
| The same tilt from 10, 30, 60 and 140 knots | 49.9, 29.6, 10.3, 3.3 degrees | 19.8, 11.8, 4.1, 1.3 |
| Full tilt for 3 s from 100 knots | 14.4 degrees | 14.4 |
| A liftoff with a 10 degree tilt held from the nosewheel's lifting: the nose round and off the centreline as the wheels leave | 1.54 degrees, 2.6 ft | 0.61, 1.2 ft |
| The ailerons reach what that tilt asks after the wheels leave (the line: 0.25 to 0.5 s, with no step) | 0.333 s, 8.95 degrees | 0.333 s, 3.51 degrees |
| The taxi circle, full tilt (the line: 84 ft or less) | 27.0 ft | 27.0 |
| Hands off to the liftoff (the line: within 10 ft) | 0.26 ft | 0.26 |

A 10 degree tilt held 0.298 of the roll stick in both; 0.0.24 sent that, and 0.0.26 sends 0.117 of it. The circuit's test pilot gives the stick as it is sent, so its flight is the same.

### (b) The trim follows the flaps. Version 0.0.27

Each flap setting has a trim speed, the airplane's own. With gear and full flaps the phone level holds about 150 knots; with flaps 1/2 about 200; clean, 350 as before.

**How it is built.** In the shared control run, not in the air's forces:
- The airplane's file declares two more numbers beside its clean trim speed: the speed the phone level holds with the flaps half down (203.3 knots) and fully down (153.7), each gliding at idle. With power on, the thrust carries a little of the weight and it holds a few knots less, so the two were set by flying: level flight at 200 knots on 1/2 flaps takes no tilt, and a 3 degree final at 150 with gear and full flaps takes no back tilt. The landing one is set on purpose a hair to the slow side (153.9 needed 0.1% of the stick back on that final; 153.7 needs 0.1% forward), so that the final never needs back tilt.
- `aircraft/simple/aero.xml` works out the trim speed for where the flaps are now (straight lines between the three as they travel) and the angle of attack that holds it with the lift the flaps give.
- `aircraft/simple/controls.xml` adds, to the stick, the share of back stick that holds the nose at that angle: 17% at 1/2 and 37% at Full on the F-4C, nothing with the flaps up. It is added before the speed curve and before the stops, so full back tilt is the same stabilator whatever the flaps, and forward tilt takes it out again.
- The copilot writes nothing for it and still holds its pitch trim at zero. Clean, a flight is the same to the last digit.

**A line of the plan is replaced by the owner's word,** not failed: PR 3's "Gear and flaps down: it settles between 180 and 220 knots" (met as written, 197 to 202, through 0.0.26). The rest of that line stands. The owner's answer 1 of the re-plan, "Flaps and trim: like Wings", is replaced with it. `tests/simple-f4c.test.js` keeps the record.

The lines, written before it was built (`tests/simple-f4c-feel.test.js`), and what was measured:

| Line | 0.0.24 | 0.0.27 | |
|---|---|---|---|
| Gear down and flaps Full, phone level: it settles between 135 and 165 knots | 197 to 202 | 147.2 to 150.6 | Met |
| Gear down and flaps 1/2: between 180 and 220 | 245 to 246 | 196.2 to 204.0 | Met |
| Clean: PR 3's line unchanged (within 35 knots of 350 for a minute) | 346.7 to 350.0 | the same flight, to the last digit | Met |
| On a 3 degree final at 150 knots with gear and full flaps, the back tilt needed is 2 degrees or less either side of phone level | 10.6 degrees back | no back tilt; the stick needed is 0.116% forward, which reads as 2.03 degrees of forward tilt | **Not met as written,** by 0.03 of a degree. Replaced by the owner's word, below |
| The owner's line (28 November 2026): on a 3 degree final with gear and full flaps, the phone left level holds 150 knots within 5 | | 149.9 knots | Met |
| The takeoff as Wings' pilot flies it: liftoff within 1 knot and 0.5 degree of 177.9 knots and 10.3 degrees; PR 3's rotation line as written | 177.9, 10.3; nosewheel off at 148.3 | 177.9, 10.3; 148.3 | Met |
| Both stalls with gear and full flaps within 10% of 125 knots | 121.3 descending, 124.0 held level | 121.3, 124.0 | Met |
| Flying again within 5 s of letting go, upright | 0.71 s | 0.88 s, upright | Met |
| PR 4's circuit line as written; its tape replays in native JSBSim | | it does | Met |
| Every other line of PR 3 and PR 4 as written | | they do | Met |

**The line that could not be met as written.** The tilt has a 2 degree dead zone, so any stick at all, however small, reads as more than 2 degrees of tilt: "2 degrees or less either side of phone level" asked for a stick of exactly nothing. Hands that hold exactly 150 knots always hold some last digit of stick. The airplane's number was set so that digit falls forward (no back tilt is needed at all), and it is 0.116% of the stick, which reads as 2.03 degrees of forward tilt: 0.03 past the line. It is kept on record as not met. The owner's new line, in his answer of 28 November 2026 to "what should the line be": the phone left level holds 150 knots within 5 on that final. It holds 149.9.

**The cost, plainly.** Full flaps put down at 250 knots with the tilt left alone zoom it about 1,800 ft and stall it at about 70 knots before it settles at 150. In 0.0.24 the same thing slowed it to 128 knots, not stalled. In steps it still balloons if the tilt is not eased forward: flaps to 1/2 at 250 knots, 1,670 ft higher and a slowest 124 knots; then 1/2 to Full at 200 knots, 870 ft higher and a slowest 119. The trim for 150 knots, asked for at 250, is a hard pull.

Reported, no pass or fail:

| | 0.0.24 | 0.0.27 |
|---|---|---|
| After liftoff, the phone let go level 3 s on, flaps left at 1/2: the nose 13 s after the liftoff | 17 degrees up, 321 knots | 36 degrees up, 280 knots |
| The tilt that holds 250 knots on 1/2 flaps, gear up | 2.7 degrees forward | 6.5 forward |
| The tilt that holds 200 knots with gear and full flaps | phone level | 10.7 degrees forward |
| The tilt that holds 250 knots with gear and full flaps | 11.8 degrees forward | 20.4 forward |
| Full flaps put down at 250 knots, the tilt held: 12 s later | 650 ft higher, 1.5 g | 930 ft higher, 1.9 g |
| The same, over the minute after | slowest 128 knots, not stalled | 1,800 ft higher, slowest 70 knots, stalled |
| Flaps to 1/2 at 250 knots, the tilt held: over the minute after | 1,120 ft higher, slowest 170 knots | 1,670 ft higher, slowest 124 |
| Flaps from 1/2 to Full at 200 knots, the tilt held: over the minute after | 500 ft higher, slowest 154 knots | 870 ft higher, slowest 119 |
| A go-around from final at 150 (full afterburner, gear up, flaps Full to 1/2), the tilt held: 12 s later | nose 42 degrees up, 780 ft higher | nose 22 up, 280 ft higher |
| The same: the lowest it gets | 27 ft below where it began | 45 ft below |
| The same final with the phone left level and the power left alone | settles at 200 | 149.9 knots, 2.8 degrees down |
| The test pilot on final (0.3 s late, a hand unsteady by 1 degree): the path's angle off | 0.49 degrees rms | 0.19 |
| At 100 knots on the roll, a 10 degree tilt for 3 s (PR 4's line: 1 to 10 degrees) | 4.36 degrees (1.72 in 0.0.26) | 1.42 |
| Takeoff as Wings' pilot flies it: 5 s after the liftoff | 1,580 ft/min, nose 9 degrees up | 2,190 ft/min, nose 11 up |

**What a pilot should know of it.**
- **Bring the flaps down in steps,** and ease the tilt forward as they travel: the cost above. Full flaps at 250 knots with the tilt left where it was pitch the nose 42 degrees up in 12 s.
- **After takeoff, hold forward tilt or raise the flaps.** With flaps 1/2 the nose now rises above about 200 knots: 36 degrees up 13 s after the liftoff if the phone is let go level.
- **The steering on the roll has less to spare.** With flaps 1/2 the stabilator sits 3.5 degrees nose up on the roll, which takes weight off the nosewheel. PR 4's line still passes, at 1.42 degrees against its 1; it was 4.36 before this round.


## The owner's flight of 0.0.27 (28 November 2026), in his words

He flew the simple F-4C with all three changes of this round (the bank scale, the softer roll, the trim that follows the flaps), and answered each thing he was asked to try:

1. Parked, the view dragged round, the bank pointer staying on its 0 tick: "Looks good."
2. The takeoff, with forward tilt after it until the flaps are up: "Good."
3. Wings level and a steady bank: "Good."
4. The pattern, the flaps down in steps with forward tilt: "Good."
5. Final near phone level at 150 knots, power setting the glidepath: "Good."

"All your other stuff to watch for was good." That closes, as he flew them:
- **A bank that eases out by itself** (about half a degree a second): it does not bother him. It stays as it is, as in Wings. "Bank stays" was not built.
- **The balloon when the flaps come down:** it does not bother him. The proposal (flaps that will not come down above about 230 knots, as the real F-4's) was not picked and is not built.
- **Getting down to 150 and holding it on final:** he can.
- **The takeoff, the loop, low and fast:** nothing got worse.

**On the roll,** which now takes more tilt for a brisk roll: "The roll was not super brisk. *However,* I think that might be okay. Think about it next to the future planned F-35. I need the F-35 to obviously outperform the F-4. This is probably one of those areas. So maybe it's fine. If I tune it, maybe I should tune it to its 'headline' numbers and relative to the other aircraft in the game. I don't want the F-4 to fly like a KC-135, but I also don't want it to fly like an F-35."

So the roll is left as it is. Where it stands (Supported): full tilt still gives the full roll rate, 93, 166 and 173 degrees a second at 250, 400 and 600 knots, against the 180 at 400 knots that is its headline number (Wings' card). What is slower is the middle of the tilt, by his choice. Each airplane's roll rate is a number in its own file, so an F-35 gets its own.

**His rule for tuning, for the airplanes to come:** an airplane is tuned to its headline numbers, and relative to the other aircraft in the game.

Also from him, on 0.0.23's picker: after switching airplanes "it did not ask me for motion access again. I still had motion access from tapping allow previously." (Verified: his phone.)

Not answered, and no longer needed: whether his flaps were at Full or 1/2 on final in 0.0.24.
