# Speed cards

Every airplane's speeds in one public place, a speed card for each (the owner, 19 December 2026, #161: "I'd definitely like to keep other important speeds for each airplane in a public place. Vrotate, Vapproach, etc."). New in milestone 6.5 (`docs/milestones/6.5.md`, pull request 5).

**Precise by default.** Every number is written as its file has it, not rounded (the owner, the same day: "If you don't have a clear determination or guidance, err on the side of precision. If we just draft all the 'cards' with precise numbers, I can direct them the way I want them as we go"). He says, number by number, which a pilot flies by and how each is written.

**How to read a card.** Each row is one number: what it is, its value, where it lives, and where it came from.
- **Where it lives** is a file and the number's name in it: an aircraft file (`aircraft/`), an airplane's settings (`src/sim/aircraft/`) or a checkride book (`tests/checkride/`). A test (`tests/speeds.test.js`) reads each file and fails if the card's number is not exactly the file's. Change a number in a file and its card changes in the same pull request.
- **Worked out** is a number worked out from the file's own (corner speed, by the shared physics' rule): written to a tenth of a knot, and the test works it out too.
- **Flown** is a number a test flies and reports: the version it was flown on and the test that flies it. Fly the test again for today's figure. The test checks the test file is there.
- **Not in a file** is the owner's word, with its date. The airplane's file holds the number that makes the airplane fly it.
- A blank value is not known yet, and is listed at the foot of the page.

**Starts in the air** (milestone 8.5, `src/sim/starts.js`). A flight started in cruise is at the card's cruise start speed; one started on final is at the approach speed with gear and full flaps, the last of the owner's Simple Trim speeds (the F-35A's, his approach speed), which is also the Airplane tab's.

**Simple Trim and the file's numbers.** On an analog airplane the phone held level holds the owner's speed for each flap setting. The file's number beside it is a little different, because the thrust, along the nose, carries a little of the weight: each is set by flying it so that the airplane holds the owner's speed.

**Advanced Trim.** The copilot starts every flight in takeoff trim, Simple Trim's at the takeoff flap setting. By himself he never trims nose-up to slower than the slowest trim for the flaps, which is the approach speed for that setting.

Speeds are in knots, calibrated unless a row says true; g is the load factor.

## F-4C Phantom II

| What | Value | Where it lives | Where it came from |
|---|---|---|---|
| Simple Trim, clean: the owner's speed | 350 kt | `tests/checkride/f4c-book.js` `WINGS_NEUTRAL_SPEED.value` | 135crewdog/wings, commit 6d689b7: Wings' card (`neutral_speed_kt`), the owner's figure |
| Cruise start: the owner's speed | 350 kt | `src/sim/aircraft/f4c.js` `starts.cruiseKt` | The owner, 25 December 2026 (#160): a flight started in cruise flies the clean speed the phone level holds, at 10,000 ft |
| Simple Trim, clean: the file's number | 350 kt | `aircraft/f4c/f4c.xml` `simple/trim-speed-kt` | The owner's speed, as it is |
| Simple Trim, 1/2 flaps: the owner's speed | 200 kt | Not in a file | The owner, 28 November 2026: "1/2: about 200" |
| Simple Trim, 1/2 flaps: the file's number | 203.3 kt | `aircraft/f4c/f4c.xml` `simple/trim-speed-half-flaps-kt` | Set by flying it: level flight at 200 knots takes no tilt (`f4c.xml`) |
| Simple Trim, gear and full flaps: the owner's speed | 150 kt | Not in a file | The owner, 28 November 2026: "Full: 150" |
| Simple Trim, gear and full flaps: the file's number | 153.7 kt | `aircraft/f4c/f4c.xml` `simple/trim-speed-landing-kt` | Set by flying it: a 3° final at 150 knots takes no back tilt (`tests/f4c-feel.test.js`) |
| Simple Trim, clean, any afterburner lit | 450 kt | `aircraft/f4c/f4c.xml` `fcs/afterburner-trim-speed-kt` | The owner, 7 and 8 December 2026 (#75, #103): "That's any AB" |
| Advanced Trim, takeoff trim (1/2 flaps) | 203.3 kt | `aircraft/f4c/f4c.xml` `simple/trim-speed-half-flaps-kt` | Simple Trim's at the takeoff setting (the owner, 8 December 2026: "set trim for takeoff"); the settings name it (`f4c.js`, `assists.copilotTrim.takeoff`) |
| Advanced Trim, slowest trim, clean: the approach speed | 174 kt | `aircraft/f4c/f4c.xml` `copilot/slowest-trim-kt` | 1.2 times the clean stall, 145 knots (the owner, 19 December 2026, #161: "Precision is good. Not whole numbers.") |
| Advanced Trim, slowest trim, 1/2 flaps: the approach speed | 156.7 kt | `aircraft/f4c/f4c.xml` `copilot/slowest-trim-half-flaps-kt` | 1.2 times the 1/2 flap stall as flown, 130.62 knots (#161) |
| Advanced Trim, slowest trim, full flaps: the approach speed | 150 kt | `aircraft/f4c/f4c.xml` `copilot/slowest-trim-landing-kt` | 1.2 times the landing stall, 125 knots (#161) |
| Stall, clean | 145 kt | `aircraft/f4c/f4c.xml` `simple/stall-clean-kt` | Wings' card (`stall_clean_kt`) |
| Stall, gear down and 1/2 flaps | 130.62 kt | flown, 0.0.63, `tests/approach-speeds.test.js` | Flown at idle, slowing a knot a second by the nose, at 6,000 ft, in both builds |
| Stall, gear and full flaps | 125 kt | `aircraft/f4c/f4c.xml` `simple/stall-landing-kt` | Wings' card (`stall_landing_kt`); T.O. 1F-4C-1, figure 6-1: 122 to 126 at 38,000 lb |
| Rotation: the owner's speed | 150 kt | `tests/checkride/f4c-book.js` `ROTATION_SPEED.value` | 135crewdog/wings, commit 6d689b7: the owner's figure, Wings' card (`rotate_kt`) |
| Nosewheel lifts | 148.4 kt | flown, 0.0.63, `tests/f4c.test.js` | Flown: 1/2 flaps, full afterburner, full back tilt from 80 knots |
| Liftoff | 177.9 kt | flown, 0.0.63, `tests/f4c.test.js` | Flown: the same takeoff, the nose then held 10° up; 1,765 ft of runway |
| Corner speed | 422.7 kt | worked out, `aircraft/simple/aero.xml` `simple/corner-speed-kt` | The clean stall times the square root of the g limit |
| G limit: full back tilt above corner speed | 8.5 g | `aircraft/f4c/f4c.xml` `simple/g-limit` | T.O. 1F-4C-1, figure 5-1: 8.5 g clean, subsonic, at 37,500 lb |
| Push limit, negative: full forward tilt when fast | 3 g | `aircraft/f4c/f4c.xml` `simple/g-limit-push` | Wings (`card.js`, `gDown`: 0.35 of the g limit) |
| Over-g reported above | 8.5 g | `src/sim/aircraft/f4c.js` `limits.g` | T.O. 1F-4C-1, figure 5-1 |
| Limit speed, reported, sea level to 30,000 ft | 750 kt | `src/sim/aircraft/f4c.js` `limits.knots` | T.O. 1F-4C-1, figure 5-5, the engine airspeed limits |
| Limit speed, reported, above 30,000 ft | 710 kt | `src/sim/aircraft/f4c.js` `limits.high.knots` | T.O. 1F-4C-1, figure 5-5 |
| Gear limit speed, reported | 250 kt | `src/sim/aircraft/f4c.js` `limits.gear.knots` | T.O. 1F-4C-1, figure 5-6, "LANDING GEAR EXTENDED" |
| Flap limit speed, reported | 250 kt | `src/sim/aircraft/f4c.js` `limits.flaps.knots` | T.O. 1F-4C-1, figure 5-6, "WING FLAPS FULLY OR PARTIALLY EXTENDED" |
| Top speed at sea level, full afterburner | 765.5 kt | flown, 0.0.63, `tests/f4c.test.js` | Flown level at 500 ft over the sea, beside the flight manual's 750 knot limit |
| Top speed at 40,000 ft, full afterburner | Mach 2.242 | flown, 0.0.63, `tests/f4c.test.js` | Flown level, beside Wings' Mach 2.2 |

## P-51D Mustang

| What | Value | Where it lives | Where it came from |
|---|---|---|---|
| Simple Trim, clean: the owner's speed | 220 kt | `tests/checkride/p51d-book.js` `TRIM_SPEEDS.value[0]` | docs/milestones/5.md: the owner, 9 December 2026 |
| Cruise start: the owner's speed | 220 kt | `src/sim/aircraft/p51d.js` `starts.cruiseKt` | The owner, 25 December 2026 (#160): a flight started in cruise flies the clean speed the phone level holds, at 10,000 ft |
| Simple Trim, clean: the file's number | 220 kt | `aircraft/p51d/p51d.xml` `simple/trim-speed-kt` | The owner's speed, as it is |
| Simple Trim, 1/2 flaps: the owner's speed | 140 kt | `tests/checkride/p51d-book.js` `TRIM_SPEEDS.value[1]` | docs/milestones/5.md: the owner, 9 December 2026 |
| Simple Trim, 1/2 flaps: the file's number | 141.0 kt | `aircraft/p51d/p51d.xml` `simple/trim-speed-half-flaps-kt` | Set by flying it: level flight at 140 knots takes no tilt (`tests/p51d.test.js`) |
| Simple Trim, gear and full flaps: the owner's speed | 105 kt | `tests/checkride/p51d-book.js` `TRIM_SPEEDS.value[2]` | docs/milestones/5.md: the owner, 9 December 2026 |
| Simple Trim, gear and full flaps: the file's number | 105.9 kt | `aircraft/p51d/p51d.xml` `simple/trim-speed-landing-kt` | Set by flying it: a 3° final at 105 knots takes no tilt (`tests/p51d.test.js`) |
| Advanced Trim, takeoff trim (1/2 flaps) | 141.0 kt | `aircraft/p51d/p51d.xml` `simple/trim-speed-half-flaps-kt` | Simple Trim's at the takeoff setting; the settings name it (`p51d.js`, `assists.copilotTrim.takeoff`) |
| Advanced Trim, slowest trim, clean: the approach speed | 105.6 kt | `aircraft/p51d/p51d.xml` `copilot/slowest-trim-kt` | 1.2 times the clean stall, 88 knots (the owner, 19 December 2026, #161) |
| Advanced Trim, slowest trim, 1/2 flaps: the approach speed | 100.9 kt | `aircraft/p51d/p51d.xml` `copilot/slowest-trim-half-flaps-kt` | 1.2 times the 1/2 flap stall as flown, 84.11 knots (#161) |
| Advanced Trim, slowest trim, full flaps: the approach speed | 98.4 kt | `aircraft/p51d/p51d.xml` `copilot/slowest-trim-landing-kt` | 1.2 times the landing stall, 82 knots (#161); the handbook's pattern is 120 mph, 104 knots, over the edge of the field |
| Stall, clean | 88 kt | `aircraft/p51d/p51d.xml` `simple/stall-clean-kt` | The plan (`docs/milestones/5.md`); T.O. 1F-51D-1, figure 6-1: 101 mph (87.8 knots) at 9,000 lb, power off |
| Stall, gear down and 1/2 flaps | 84.11 kt | flown, 0.0.63, `tests/approach-speeds.test.js` | Flown at idle, slowing a knot a second by the nose, at 12,000 ft, in both builds |
| Stall, gear and full flaps | 82 kt | `aircraft/p51d/p51d.xml` `simple/stall-landing-kt` | The plan; T.O. 1F-51D-1, figure 6-1: 94 mph (81.7 knots) at 9,000 lb, gear down and flaps 45° |
| Rotation: the owner's speed |  | — | Not known yet |
| Tail comes up | 80.6 kt | flown, 0.0.63, `tests/p51d-ground.test.js` | Flown: 1/2 flaps, full throttle, the phone level |
| Liftoff | 138.4 kt | flown, 0.0.63, `tests/p51d-ground.test.js` | Flown: the same takeoff, the phone never touched |
| Takeoff speed: off with a third of back tilt from 90 knots | 96.1 kt | flown, 0.0.68, `tests/p51d-ground.test.js` | Flown: 1/2 flaps, full throttle; the Airplane tab's 96 (the owner, 23 December 2026: "The approximate speed at which the plane lifts off") |
| Corner speed | 248.9 kt | worked out, `aircraft/simple/aero.xml` `simple/corner-speed-kt` | The clean stall times the square root of the g limit |
| G limit: full back tilt above corner speed | 8 g | `aircraft/p51d/p51d.xml` `simple/g-limit` | T.O. 1F-51D-1, section V: "a maximum positive load factor of 8 G", at 8,000 lb |
| Push limit, negative: full forward tilt when fast | 4 g | `aircraft/p51d/p51d.xml` `simple/g-limit-push` | T.O. 1F-51D-1, section V: "a maximum negative load factor of 4 G" |
| Over-g reported above | 8 g | `src/sim/aircraft/p51d.js` `limits.g` | T.O. 1F-51D-1, section V |
| Limit speed, reported | 440 kt | `src/sim/aircraft/p51d.js` `limits.knots` | T.O. 1F-51D-1, section V: "the maximum permissible airspeed (505 mph) up to 9000 feet", 439 knots |
| Gear limit speed |  | — | Not known yet |
| Flap limit speed |  | — | Not known yet |
| Top speed at sea level, full throttle | 318.7 kt | flown, 0.0.63, `tests/p51d.test.js` | Flown level at 500 ft over the sea |
| Top speed at sea level: the plan's figure | 325 kt | `tests/checkride/p51d-book.js` `TOP_SPEED_LOW.value` | docs/milestones/5.md, section 3 (Reasoned: no source that opened gives one) |
| Top speed at 25,000 ft, full throttle | 382.1 kt true | flown, 0.0.63, `tests/p51d.test.js` | Flown level |
| Top speed at 25,000 ft: the plan's figure | 380 kt true | `tests/checkride/p51d-book.js` `TOP_SPEED_HIGH.value` | docs/milestones/5.md, section 3: Loftin, NASA SP-468, 437 mph at 25,000 ft |

## KC-135R Stratotanker

| What | Value | Where it lives | Where it came from |
|---|---|---|---|
| Simple Trim, clean: the owner's speed | 275 kt | `tests/checkride/kc135r-book.js` `TRIM_SPEEDS.value[0]` | docs/milestones/6.md: the owner, 14 December 2026: "Maybe 275?" |
| Cruise start: the owner's speed | 275 kt | `src/sim/aircraft/kc135r.js` `starts.cruiseKt` | The owner, 25 December 2026 (#160): a flight started in cruise flies the clean speed the phone level holds, at 10,000 ft |
| Simple Trim, clean: the file's number | 280 kt | `aircraft/kc135r/kc135r.xml` `simple/trim-speed-kt` | Set by flying it: the speed the phone level holds with no thrust; level flight holds 275 (`kc135r.xml`) |
| Simple Trim, flaps 20: the owner's speed | 180 kt | `tests/checkride/kc135r-book.js` `TRIM_SPEEDS.value[1]` | docs/milestones/6.md: the owner, 14 December 2026: "Downwind is usually flown around 180" |
| Simple Trim, flaps 20: the file's number | 186.1 kt | `aircraft/kc135r/kc135r.xml` `simple/trim-speed-flaps-20-kt` | Set by flying it: level at 180 knots, the gear up (`tests/kc135r.test.js`) |
| Simple Trim, flaps 30: the owner's speed | 180 kt | `tests/checkride/kc135r-book.js` `TRIM_SPEEDS.value[2]` | docs/milestones/6.md: the owner, 14 December 2026 |
| Simple Trim, flaps 30: the file's number | 187.4 kt | `aircraft/kc135r/kc135r.xml` `simple/trim-speed-flaps-30-kt` | Set by flying it: level at 180 knots, the gear up (`tests/kc135r.test.js`) |
| Simple Trim, flaps 40: the owner's speed | 158 kt | `tests/checkride/kc135r-book.js` `TRIM_SPEEDS.value[3]` | docs/milestones/6.md: the owner, 14 December 2026, its approach speed |
| Simple Trim, flaps 40: the file's number | 164.5 kt | `aircraft/kc135r/kc135r.xml` `simple/trim-speed-flaps-40-kt` | Set by flying it, between level and down a 3° final, gear down (`tests/kc135r.test.js`) |
| Simple Trim, gear and flaps 50: the owner's speed | 149 kt | `tests/checkride/kc135r-book.js` `TRIM_SPEEDS.value[4]` | docs/milestones/6.md: the owner, 14 December 2026, its approach speed |
| Simple Trim, gear and flaps 50: the file's number | 156 kt | `aircraft/kc135r/kc135r.xml` `simple/trim-speed-flaps-50-kt` | Set by flying it, between level and down a 3° final (`tests/kc135r.test.js`) |
| Advanced Trim, takeoff trim (flaps 20) | 186.1 kt | `aircraft/kc135r/kc135r.xml` `simple/trim-speed-flaps-20-kt` | Simple Trim's at the takeoff setting; the settings name it (`kc135r.js`, `assists.copilotTrim.takeoff`) |
| Advanced Trim, slowest trim, clean: the approach speed | 187 kt | `aircraft/kc135r/kc135r.xml` `copilot/slowest-trim-kt` | The owner, 14 December 2026: his approach speed with the flaps up, "basically min speed" |
| Advanced Trim, slowest trim, flaps 20: the approach speed | 158 kt | `aircraft/kc135r/kc135r.xml` `copilot/slowest-trim-flaps-20-kt` | The owner, 14 December 2026 |
| Advanced Trim, slowest trim, flaps 30: the approach speed | 158 kt | `aircraft/kc135r/kc135r.xml` `copilot/slowest-trim-flaps-30-kt` | The owner, 14 December 2026 |
| Advanced Trim, slowest trim, flaps 40: the approach speed | 158 kt | `aircraft/kc135r/kc135r.xml` `copilot/slowest-trim-flaps-40-kt` | The owner, 14 December 2026 |
| Advanced Trim, slowest trim, flaps 50: the approach speed | 149 kt | `aircraft/kc135r/kc135r.xml` `copilot/slowest-trim-flaps-50-kt` | The owner, 14 December 2026 |
| Stall, clean | 143 kt | `aircraft/kc135r/kc135r.xml` `simple/stall-clean-kt` | The plan (`docs/milestones/6.md`), from the tunnel's most lift (NASA TM 73,250, by War Wagon's data); Reasoned: no public clean stall speed was found |
| Stall, gear and flaps 50 | 118 kt | `aircraft/kc135r/kc135r.xml` `simple/stall-landing-kt` | The plan, from the tunnel's most lift at flaps 50 (AFFDL-TR-77-23, figure 79, by War Wagon's data) |
| Rotation: the owner's speed | 137 kt | `tests/checkride/kc135r-book.js` `ROTATION.value` | docs/milestones/6.md: the owner, 14 December 2026 |
| Nosewheel lifts | 132.0 kt | flown, 0.0.63, `tests/kc135r-ground.test.js` | Flown: flaps 20, full power, full back tilt from 80 knots |
| Liftoff | 153.0 kt | flown, 0.0.63, `tests/kc135r-ground.test.js` | Flown: the same takeoff; 3,076 ft of runway |
| Climbout: the owner's speed | 170 kt | `tests/checkride/kc135r-book.js` `CLIMBOUT.value` | docs/milestones/6.md: the owner, 14 December 2026: "a normal four-engine climbout is flown around 170" |
| Corner speed | 226.1 kt | worked out, `aircraft/simple/aero.xml` `simple/corner-speed-kt` | The clean stall times the square root of the g limit |
| G limit: full back tilt above corner speed | 2.5 g | `aircraft/kc135r/kc135r.xml` `simple/g-limit` | 14 CFR 25.337(b), a transport's: "may not be less than 2.5" |
| Push limit, negative: full forward tilt when fast | 1 g | `aircraft/kc135r/kc135r.xml` `simple/g-limit-push` | 14 CFR 25.337(c): "may not be less than -1.0" |
| Over-g reported above | 2.5 g | `src/sim/aircraft/kc135r.js` `limits.g` | 14 CFR 25.337(b) |
| Limit speed |  | — | Not known yet |
| Gear limit speed |  | — | Not known yet |
| Flap limit speed |  | — | Not known yet |
| Top speed at 30,000 ft, full throttle | 519.6 kt true | flown, 0.0.63, `tests/kc135r.test.js` | Flown level, Mach 0.88 |
| Top speed at 30,000 ft: the public figure | 504 kt | `tests/checkride/kc135r-book.js` `TOP_SPEED.value` | Wikipedia, "Boeing KC-135 Stratotanker" (read 14 December 2026): "Maximum speed: 504 kn", taken as true at 30,000 ft |
| Top speed at sea level, full throttle | 572.1 kt | flown, 0.0.63, `tests/kc135r.test.js` | Flown level at 500 ft: the drag rise stops it, not the thrust; no public figure |

## B-26B Marauder

| What | Value | Where it lives | Where it came from |
|---|---|---|---|
| Simple Trim, clean: the owner's speed | 174 kt | `tests/checkride/b26b-book.js` `TRIM_SPEEDS.value[0]` | docs/milestones/7.md: the owner, 22 December 2026 |
| Cruise start: the owner's speed | 174 kt | `src/sim/aircraft/b26b.js` `starts.cruiseKt` | The owner, 25 December 2026 (#160): a flight started in cruise flies the clean speed the phone level holds, at 10,000 ft |
| Simple Trim, clean: the file's number | 174 kt | `aircraft/b26b/b26b.xml` `simple/trim-speed-kt` | That speed, as it is: its thrust acts at the centre of gravity's height, so power does not move it (`tests/b26b.test.js`) |
| Simple Trim, flaps 10°: the owner's speed | 145 kt | `tests/checkride/b26b-book.js` `TRIM_SPEEDS.value[1]` | docs/milestones/7.md: the owner, 22 December 2026 |
| Simple Trim, flaps 10°: the file's number | 145 kt | `aircraft/b26b/b26b.xml` `simple/trim-speed-flaps-10-kt` | That speed, as it is: its thrust acts at the centre of gravity's height, so power does not move it (`tests/b26b.test.js`) |
| Simple Trim, flaps 20°: the owner's speed | 135 kt | `tests/checkride/b26b-book.js` `TRIM_SPEEDS.value[2]` | docs/milestones/7.md: the owner, 22 December 2026 |
| Simple Trim, flaps 20°: the file's number | 135 kt | `aircraft/b26b/b26b.xml` `simple/trim-speed-flaps-20-kt` | That speed, as it is: its thrust acts at the centre of gravity's height, so power does not move it (`tests/b26b.test.js`) |
| Simple Trim, flaps 30°: the plan's speed | 130 kt | `tests/checkride/b26b-book.js` `TRIM_SPEEDS.value[3]` | docs/milestones/7.md, section 1: 150 mph, the manual's speed as the flaps come down (p. 50), approved with the plan |
| Simple Trim, flaps 30°: the file's number | 130 kt | `aircraft/b26b/b26b.xml` `simple/trim-speed-flaps-30-kt` | That speed, as it is: its thrust acts at the centre of gravity's height, so power does not move it (`tests/b26b.test.js`) |
| Simple Trim, gear and flaps 40°: the owner's speed | 122 kt | `tests/checkride/b26b-book.js` `TRIM_SPEEDS.value[4]` | docs/milestones/7.md: the owner, 22 December 2026; Martin's own final is 135 to 145 mph |
| Simple Trim, gear and flaps 40°: the file's number | 122 kt | `aircraft/b26b/b26b.xml` `simple/trim-speed-flaps-40-kt` | That speed, as it is: its thrust acts at the centre of gravity's height, so power does not move it (`tests/b26b.test.js`) |
| Advanced Trim, takeoff trim (flaps 30°) | 130 kt | `aircraft/b26b/b26b.xml` `simple/trim-speed-flaps-30-kt` | Simple Trim's at the takeoff setting; the settings name it (`b26b.js`, `assists.copilotTrim.takeoff`) |
| Advanced Trim, slowest trim, clean: the approach speed | 128.4 kt | `aircraft/b26b/b26b.xml` `copilot/slowest-trim-kt` | 1.2 times the clean stall, 107 knots (the fleet's rule, #161) |
| Advanced Trim, slowest trim, flaps 10°: the approach speed | 121.9 kt | `aircraft/b26b/b26b.xml` `copilot/slowest-trim-flaps-10-kt` | 1.2 times the stall as flown there, 101.58 knots (the fleet's rule, #161) |
| Advanced Trim, slowest trim, flaps 20°: the approach speed | 116.5 kt | `aircraft/b26b/b26b.xml` `copilot/slowest-trim-flaps-20-kt` | 1.2 times the stall as flown there, 97.08 knots (the fleet's rule, #161) |
| Advanced Trim, slowest trim, flaps 30°: the approach speed | 111.8 kt | `aircraft/b26b/b26b.xml` `copilot/slowest-trim-flaps-30-kt` | 1.2 times the stall as flown there, 93.13 knots (the fleet's rule, #161) |
| Advanced Trim, slowest trim, flaps 40°: the approach speed | 108.0 kt | `aircraft/b26b/b26b.xml` `copilot/slowest-trim-flaps-40-kt` | 1.2 times the landing stall, 90 knots (the fleet's rule, #161) |
| Stall, clean | 107 kt | `aircraft/b26b/b26b.xml` `simple/stall-clean-kt` | AN 01-35EB-1 (1945), p. 50, power off: 119 mph at 30,000 lb and 127 at 34,000, so 123 mph at 32,100 lb |
| Stall, gear down and flaps 10° | 101.58 kt | flown, 0.0.65, `tests/b26b.test.js` | Flown at idle, slowing a knot a second by the nose, at 8,000 ft |
| Stall, gear down and flaps 20° | 97.08 kt | flown, 0.0.65, `tests/b26b.test.js` | Flown at idle, slowing a knot a second by the nose, at 8,000 ft |
| Stall, gear down and flaps 30° | 93.13 kt | flown, 0.0.65, `tests/b26b.test.js` | Flown at idle, slowing a knot a second by the nose, at 8,000 ft |
| Stall, gear and flaps 40° | 90 kt | `aircraft/b26b/b26b.xml` `simple/stall-landing-kt` | AN 01-35EB-1 (1945), p. 50, power off: 100 mph at 30,000 lb and 106 at 34,000, so 103 mph at 32,100 lb |
| Rotation: the owner's speed | 78 kt | `tests/checkride/b26b-book.js` `ROTATION.value` | docs/milestones/7.md: the owner, 22 December 2026: the book's 90 mph |
| Nosewheel lifts | 78.5 kt | flown, 0.0.65, `tests/b26b-ground.test.js` | Flown: flaps 30°, full power, full back tilt from 60 knots |
| Liftoff | 103.3 kt | flown, 0.0.65, `tests/b26b-ground.test.js` | Flown: the same takeoff, the tilt eased to hold the nose 8° up; 1,519 ft of runway |
| Liftoff: the manual's figure | 103 kt | `tests/checkride/b26b-book.js` `LIFTOFF.value` | AN 01-35EB-1 (1945), p. 53: 119 mph at 32,000 lb, the flaps at 30° |
| Corner speed | 185.3 kt | worked out, `aircraft/simple/aero.xml` `simple/corner-speed-kt` | The clean stall times the square root of the g limit |
| G limit: full back tilt above corner speed | 3 g | `aircraft/b26b/b26b.xml` `simple/g-limit` | An estimate (docs/milestones/7.md, section 3): the manual prohibits aerobatics and gives no figure |
| Push limit, negative: full forward tilt when fast | 1 g | `aircraft/b26b/b26b.xml` `simple/g-limit-push` | An estimate, with the 3 g (docs/milestones/7.md, section 4) |
| Over-g reported above | 3 g | `src/sim/aircraft/b26b.js` `limits.g` | The same estimate |
| Limit speed, reported | 307 kt | `src/sim/aircraft/b26b.js` `limits.knots` | AN 01-35EB-1 (1945), p. 54: "353 mph IAS in a dive with gross weight up to 37,000 pounds" |
| Gear limit speed, not reported | 143 kt | `tests/checkride/b26b-book.js` `GEAR_LIMIT.value` | AN 01-35EB-1 (1945), p. 54: "165 mph IAS while lowering landing gear" |
| Flap limit speed, not reported | 161 kt | `tests/checkride/b26b-book.js` `FLAP_LIMIT.value` | AN 01-35EB-1 (1945), p. 54: "185 mph IAS with wing flaps extended" |
| Top speed at 500 ft, full throttle | 238.9 kt | flown, 0.0.65, `tests/b26b.test.js` | Flown level |
| Top speed at 5,000 ft, full throttle | 241.2 kt true | flown, 0.0.65, `tests/b26b.test.js` | Flown level |
| Top speed at 5,000 ft: the book's figure | 241 kt true | `tests/checkride/b26b-book.js` `TOP_SPEED.value` | docs/milestones/7-data.md: 277.5 mph true at 31,000 lb, military power (AAF Eng-47-1675-A) |
| Top speed at 16,000 ft, full throttle | 232.0 kt true | flown, 0.0.65, `tests/b26b.test.js` | Flown level: 11% low, as the engine here has no high blower |
| Top speed at 16,000 ft: the book's figure | 261 kt true | `tests/checkride/b26b-book.js` `TOP_SPEED_HIGH.value` | docs/milestones/7-data.md: about 300 mph true, in high blower (AAF FS-M-19-1500-A) |

## F-35A Lightning II

The fleet's fly-by-wire airplane has no trim, so no trim speeds: with the phone level its FCS holds the line at any speed. Its flaps go with its gear.

| What | Value | Where it lives | Where it came from |
|---|---|---|---|
| Rotation: the owner's speed | 150 kt | `tests/checkride/f35a-book.js` `ROTATION.value[0]` | docs/milestones/8.md: the owner, 23 December 2026 |
| Nosewheel lifts | 147.5 kt | flown, 0.0.86, `tests/f35a-ground.test.js` | Flown: full afterburner, full back tilt from 100 knots, on the owner's model's wheels (0.0.69 to 0.0.85, on the stand-in's: 147.3) |
| Liftoff | 174.8 kt | flown, 0.0.86, `tests/f35a-ground.test.js` | Flown: the same takeoff; 1,381 ft of runway (0.0.69 to 0.0.85: 173.6 knots, 1,358 ft) |
| Approach, gear down: the owner's speed | 150 kt | `tests/checkride/f35a-book.js` `APPROACH.value` | docs/milestones/8.md: the owner, 23 December 2026; the wing is then at 13° and the nose 10° above the horizon on a 3° final |
| Cruise start: the owner's speed | 350 kt | `src/sim/aircraft/f35a.js` `starts.cruiseKt` | The owner, 25 December 2026 (#160): a flight started in cruise is at 350 knots, at 10,000 ft |
| Stall, clean: the wing's own, which the FCS never lets it reach with air over it | 126 kt | `aircraft/f35a/f35a.xml` `simple/stall-clean-kt` | Set by flying it: no stall speed is public, and with this it flies level at the FCS's 30° at 120 knots, the demo's slow pass (`docs/milestones/8.md`, pull request 3) |
| Stall, gear and flaps down: the same | 112 kt | `aircraft/f35a/f35a.xml` `simple/stall-landing-kt` | Set by flying it: with this the wing is at 13° at the approach speed (`docs/milestones/8.md`, pull request 3) |
| Least level speed, at the FCS's 30°, clean | 120.1 kt | flown, 0.0.69, `tests/f35a.test.js` | Flown level at 1,000 ft with the power that takes, 53% throttle |
| Least level speed, at the FCS's 30°, gear and flaps down | 103.0 kt | flown, 0.0.69, `tests/f35a.test.js` | Flown the same way |
| Least drag, clean: slower than this it takes more power, not less | 285 kt | flown, 0.0.69, `tests/f35a.test.js` | Flown level at 1,000 ft, to 5 knots |
| Least drag, gear and flaps down: the same | 200 kt | flown, 0.0.69, `tests/f35a.test.js` | Flown level at 1,000 ft, to 5 knots: so final, at 150, is on the back side of the drag curve |
| Corner speed, where the wing can pull the FCS's 9 g | 378.0 kt | worked out, `aircraft/f35a/f35a.xml` `fbw/g-limit` | The clean stall times the square root of the g limit; the FCS holds the wing a little short of its stall, so it takes a few knots more |
| G limit: full back tilt when fast | 9 g | `aircraft/f35a/f35a.xml` `fbw/g-limit` | Flightglobal, 7 February 2013: "rated at 9g"; the FCS's own number |
| Push limit, negative: full forward tilt when fast | 3 g | `aircraft/f35a/f35a.xml` `fbw/g-limit-push` | An estimate (`docs/milestones/8.md`, section 4): no public figure for the push |
| Over-g reported above | 9 g | `src/sim/aircraft/f35a.js` `limits.g` | Flightglobal, 7 February 2013 |
| Limit speed, reported | 700 kt | `src/sim/aircraft/f35a.js` `limits.knots` | Flightglobal, 7 February 2013: "a maximum speed of 700 knots calibrated airspeed" |
| Gear limit speed, reported | 300 kt | `src/sim/aircraft/f35a.js` `limits.gear.knots` | The Aviationist, 28 July 2020: "gear must be up by 300 knots" |
| Top speed at 500 ft, full afterburner | 670.3 kt | flown, 0.0.69, `tests/f35a.test.js` | Flown level, Mach 1.02 |
| Top speed at 500 ft, MIL | 616.0 kt | flown, 0.0.69, `tests/f35a.test.js` | Flown level, Mach 0.94 |
| Top speed at sea level: the public figure | 700 kt | `tests/checkride/f35a-book.js` `TOP_KNOTS.value` | Flightglobal, 7 February 2013 |
| Top speed at 45,000 ft, full afterburner | Mach 1.653 | flown, 0.0.69, `tests/f35a.test.js` | Flown level, its best height of those flown |
| Top Mach: the public figure | Mach 1.6 | `tests/checkride/f35a-book.js` `TOP_MACH.value` | Flightglobal, 7 February 2013: "All variants of the F-35 are capable of flying at Mach 1.6" |

## Not known yet

Each blank above, and why. The owner fills them, or says to leave them.

- P-51D, Rotation: the owner's speed: a taildragger lifts its tail and then flies off; the owner has given no rotation speed for it.
- P-51D, Gear limit speed: not read from the handbook; the game reports only 8 g and 440 knots.
- P-51D, Flap limit speed: not read from the handbook; the game reports only 8 g and 440 knots.
- KC-135R, Limit speed: no public source opened from a cloud chat (the 707's type certificate), and no official KC-135 figure is used (`CLAUDE.md`, "The KC-135's data rule"). The game reports none.
- KC-135R, Gear limit speed: no public source read.
- KC-135R, Flap limit speed: no public source read.
