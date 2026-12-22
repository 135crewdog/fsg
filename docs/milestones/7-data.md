> The owner's research sheet for the B-26B, as he attached it to milestone 7's planning chat on 22 December 2026, unchanged below this note. It was written before the flight manual AN 01-35EB-1 was opened. `docs/milestones/7.md` has what the manual says where the two differ: full flaps are 40°, the takeoff is at 30°, the dive, gear and flap limits and the stall table are the manual's own, and it gives no g limit.

# Martin B-26B Marauder (long-wing B-26B-10 to -55 / B-26C): headline numbers for an FSG model

Build FSG's B-26B as a long-wing B-26B-10-to-55/B-26C at a single flying weight of about 32,100 lb. At that weight it stalls at about 123 mph IAS (107 kt) clean and about 103 mph (90 kt) with gear and full flaps, and the Martin factory flew final at 135–145 mph (117–126 kt). Its two R-2800-43 engines each give 2,000 hp for takeoff, and it reaches about 277 mph true (241 kt) at 5,000 ft in low blower. Public sources cover the speeds, powers, geometry changes and roll-test configuration well. The AAF flight manual's placard limits (gear, flap, dive, g, CG range, fuel) could not be opened in this session, so those cells are flagged below. Inertias are estimates, because no published B-26 inertia data was found.

## TL;DR
- **Variant and weight:** model the long-wing B-26B-10/B-26C (71 ft 0 in span, 658 sq ft, 21 ft 6 in tall, R-2800-43) at 32,100 lb. That is about 24,000 lb empty plus 8,100 lb of crew, part fuel and bombs, and matches the RAF Marauder II "mean weight". At this weight it stalls at about 123 mph (107 kt) clean and about 103 mph (90 kt) with gear and flaps down. The short-wing B-26B (65 ft, 602 sq ft) is a different, lighter airplane with higher stall speeds per pound.
- **Speeds to fly:** lift the nose at 80–90 mph (70–78 kt), fly off at about 100–110 mph (87–96 kt), and do not raise the flaps below 140 mph (122 kt). Climb at 160 mph (139 kt). Fly downwind at 165–170 mph (143–148 kt), base at 150 (130 kt) and final at 135–145 (117–126 kt); the flare is about 115–120 mph (100–104 kt). Treat 135–140 mph (117–122 kt) as the single-engine floor, for reference only; AOPA Pilot (Sept 2015) says to "keep the approach speed above 140 mph, using flaps as necessary" on one engine. Those finals are 1.3–1.4 × the full-flap stall, which is why the Marauder felt "hot".
- **Gaps:** published limits are missing for g, dive speed, gear and flap placards, CG range, fuel, elevator and rudder travel, and inertia. The best remaining sources are AN 01-35EB-1 (usaf-sig.org PDF, 30 Apr 1945), the RAF Marauder II/III data sheets and the B-26 Operation & Flight Instructions PDF on wwiiaircraftperformance.org (both need a manual download), and the E&M manual AN 01-35EB-2 / 01-35E-2. Values used until then are labelled Estimated below.

## Summary table (long-wing B-26B-10/-55 & B-26C unless stated)

Labels: **F1** = Found (primary: manual, AAF/NACA test, Martin document); **F2** = Found (secondary: museum, book, forum transcriptions of drawings, Wikipedia); **D** = Derived; **E** = Estimated; **NF** = Not found. Speeds are IAS unless marked TAS.

| Item | Long-wing value (recommended) | Short-wing B-26B (if different) | Source | Label |
|---|---|---|---|---|
| Span | 71 ft 0 in | 65 ft 0 in | Martin Museum spec sheet; Wikipedia | F2 |
| Wing area | 658 sq ft (659 Martin Museum; 664 RAF data sheet) | 602 sq ft | Wikipedia/historyofwar; Martin Museum | F2 |
| Aspect ratio | 7.66 | 7.02 | 71²/658; 65²/602 | D |
| Root chord | 168 in (14.0 ft) | same | Martin documents via blueprint study | F2 |
| Tip chord (theoretical) | NF (new tip panel) | 56 in; taper 1/3 | blueprint study | F2/NF |
| MAC | ≈120 in (10.0 ft) | 121.3 in (10.1 ft) | trapezoid formula | E / D |
| LEMAC | ≈ fuselage station 242 | ≈ FS 242 | root LE FS 218.6 + sweep | E / D |
| Sweep | LE ≈ +8.2°, c/4 ≈ +4.1°, TE ≈ −8.2° | same inboard geometry | 56 in LE/TE offset over semi-span | D |
| Dihedral | ≈1.75° chord plane (early drawings) | same | blueprint study | F2 |
| Airfoil | NACA 0017-64 root, 0010-64 tip (symmetric) | same | Martin documents via blueprint study | F2 |
| Wing incidence | 3.5° to thrust line (4.5° to fuselage CL) | same; B-26F/G add 3.5° | blueprint study; Martin Museum | F2 |
| Zero-lift angle | 0° to chord (symmetric section) | same | airfoil family | D |
| Horizontal tail incidence | −0.5° to thrust line (E&M manual, B-1/C) | 0° (E&M, B-26/A/B) | ww2aircraft.net quoting E&M | F2 |
| Horizontal tail dihedral | 8° | same | ICM kit review | F2 |
| Height | 21 ft 6 in | 19 ft 10 in | Wikipedia; Martin Museum | F2 |
| Length | 58 ft 3 in (B-10/-15, C-5); ≈56 ft 3–6 in with Bell M-6 tail turret (B-20 on) | 58 ft 2 in | Martin Museum; blueprint study; RAF data sheet 56.5 ft | F2 |
| Empty weight | 24,000 lb | 21,375 lb (B-26); 21,741 lb (B-26A-1) | Martin Museum | F2 |
| Max weight | 38,200 lb (Martin); 37,000 lb (RAF Mk II) | 31,000–32,000 lb typical test weights | Martin Museum; RAF data sheet (snippet) | F2 |
| **Recommended FSG weight** | **32,100 lb** (24,000 empty + 8,100 load) | ≈29,000 lb | RAF Mk II "mean weight" | D |
| Crew | 7 | 5–7 | Martin Museum | F2 |
| Bomb load | 4,000 lb normal; 5,800 lb max | 3,000 lb | Martin Museum; Wikipedia | F2 |
| Fuel (gal/lb) | NF | NF | AN 01-35EB-1 Sec. I/App. | NF |
| CG aft limit | 24% MAC "normal back limit" (1942, short wing) | same | Martin/T.L. Taylor | F1 (early) |
| CG forward limit | NF; test CGs 14.6–17.3% MAC | — | AAF memo reports | NF/F1 |
| Recommended FSG CG | 20% MAC | — | between test CGs and aft limit | E |
| Ixx / Iyy / Izz | ≈78,600 / 99,300 / 163,500 slug·ft² at 32,100 lb; Ixz ≈ 0 | — | Raymer-type radii of gyration | E |
| Aileron travel | 20° up / 15° down (wheel ±25°) | — | E&M manual via Johnsen, *Warbird Tech 29* | F2 |
| Elevator, rudder travel | NF | — | E&M AN 01-35EB-2 | NF |
| Trim tab | takeoff 5° tail-heavy elevator tab, 2–3° right rudder tab | same | Martin production test procedure | F1 |
| Flaps | ¼–½ for takeoff; ½ = 20° (B-26F); 30° takeoff mentioned; full NF (≈45° E) | split flaps (slotted on long wing) | Martin; AAF Eng-47-1754 | F1/E |
| Stall clean (power off) | 123 mph / 107 kt at 32,100 lb | 120–125 mph at ≈29–30k lb | RAF Mk II table scaled; Taylor | D/F1 |
| Stall gear + full flap | 103 mph / 90 kt at 32,100 lb | 100–105 mph | RAF Mk II table scaled; Taylor | D/F1 |
| Stall power on | ≈15 mph lower than power off | clean 105–110, dirty 90–95 mph | Taylor (short wing) | F1 |
| Nose lift / liftoff | 80–90 mph (70–78 kt) / 100–110 mph (87–96 kt) | similar | AOPA quoting manual; Martin emergency instr. | F1/F2 |
| Flaps up / best climb | ≥140 mph; flaps up at 145–150 mph / climb 160 mph (139 kt) | same | Martin procedure | F1 |
| Pattern / base / final | 165–170 / 150 / 135–145 mph (143–148 / 130 / 117–126 kt) | same procedure | Martin procedure | F1 |
| Cruise | 2,100 rpm, 27–28 in. Hg; ≈200–216 mph IAS/TAS typical | — | Martin; Wikipedia (B-26G) | F1/F2 |
| Max level speed | 277.5 mph TAS (241 kt) at 5,000 ft, 31,000 lb, military power, low blower; ≈300 mph TAS (261 kt) at 16,000 ft pressure altitude, high blower | 281 mph TAS at 4,850 ft (1,400 bhp); 315 mph at 15,000 ft | AAF Eng-47-1675-A; FS-M-19-1500-A; FS-M-19-1530-A | F1 |
| Never-exceed | 353 mph (307 kt) below 37,000 lb; 300 mph (261 kt) above | NF | RAF A.P. 1746A (snippet only) | F2 (unverified) |
| Gear/flap placards | NF (operated at 150–165 mph) | — | Martin procedure | NF |
| Vmc / single-engine floor (reference) | ≈135–140 mph (117–122 kt); 160–163 mph at full load (veteran recollection) | same | Martin; AOPA | F1/F2 |
| g limit | NF; FSG placeholder +3.0 / −1.0 | — | — | E |
| Corner speed | ≈213 mph (185 kt) at 3.0 g; ≈236 mph (205 kt) at 3.67 g | — | 123 × √n | D (from E) |
| Climb, sea level | ≈1,500 ft/min (Martin); 790 ft/min for B-26F at 35,170 lb | 1,700 ft/min at 26,734 lb | Martin Museum; AAF tests | F2/F1 |
| Service ceiling | 23,500 ft (Martin); 19,800 ft (B-26F, heavy) | 25,000–26,200 ft | Martin Museum; AAF tests | F2/F1 |
| Takeoff over 50 ft | 2,310 ft at 35,100 lb, ½ flap (B-26F); 4,500 ft at max weight (RAF) | — | AAF Eng-47-1754; RAF sheet (snippet) | F1/F2 |
| Roll | NACA tested B-26B-21 at 150, 224 and 256–295 mph; pb/2V curve "essentially the same" at all speeds; value only on graph (E ≈ 0.06) | — | NACA ARR 5E22 | F1 / E |
| CLmax clean / landing | ≈1.26 / ≈1.78 | ≈1.31 clean | from stall speeds | D |
| Engines | R-2800-43: 2,000 hp, 2,700 rpm, 51.5 in. Hg takeoff; 1,600 hp at 13,500 ft high blower; 1,600 hp at 2,400 rpm max continuous to 5,700 ft | R-2800-5 (1,850 hp) on B-26; -39 on B-26A-1; -41 on early B; -43 from B-26B-4 | Martin procedure; This Day in Aviation; Martin Museum | F1/F2 |
| Propeller | Curtiss Electric, 4 blades, 13 ft 6 in diameter, 2:1 reduction | same | AAF memos; This Day in Aviation | F1/F2 |
| Static thrust | ≈7,000 lb per engine (cap) | — | actuator disc, figure of merit 0.7 | E |
| Tyres | main 47 in (early), 50 in from about the 31st B-26C-5; nose 33 in | 47 in main | blueprint/manual study (forum) | F2 |
| Gear/flap times | gear down 12–18 s, up ≤28 s; flaps 15–20 s (at 160 mph) | same | Martin procedure | F1 |

## 1. Which airplane, and where the block changes happened

- **Long wing and tall tail** came with the B-26B-10 (41-18185 to 41-18334, from February 1943) and the Omaha-built B-26C-5. The span grew from 65 to 71 ft and the area from 602 to 658 sq ft. The fin and rudder grew 20 in, raising the height from 19 ft 10 in to 21 ft 6 in. Each horizontal stabiliser and elevator grew 24.25 in. Wikipedia notes the long wing actually reached the B-26C line before the B-26B-10. The wider span came from a new wing tip panel running from wing station 364 to 426, adding 36 in per side.
- **Slotted flaps:** the blueprint study says that when Martin redesigned the trailing section for the long wing, "they switched from split flaps to slotted flaps as recommended by NACA". Wikipedia instead says flaps were "added outboard of the engine nacelle". The Martin Museum table also mentions slotted flaps alongside the early B-26B-1 changes. Treat slotted flaps as a long-wing feature, and flag the conflict.
- **Engines:** the Martin Museum gives R-2800-5 for the B-26 and B-26A, -39 for the B-26A-1, -41 for the B-26B and B-26B-1, and -43 from the B-26B-4. Wikipedia instead gives -41 for the B-2 and -43 for the B-3. Every long-wing B/C has the -43.
- **Nose gear:** from the B-26B-4, the nose-gear trunnion moved lower and forward, from about station 72.75 to station 69, and the fork was lengthened. The blueprint study says this was not simply a "6 in longer strut".
- **Package guns** (four .50s on the forward fuselage) arrived with the B-26B-10. The **Bell M-6 power tail turret** and short-chord rudder came from B-26B-20 41-31673 and B-26C 41-35373. The tail turret shortened the airplane by about 2 ft.
- **Wing incidence +3.5°** applies only to the B-26F-1 (42-96229) and later. The prototype was B-26B-40 42-43459 (the B-26E). Do not apply it to the B-26B or B-26C.
- **Gross weight** rose as span rose: historyofwar gives wing loading of 53.16 lb/sq ft (B-26), 56.48 (short-wing B-26B) and 58.05 (late long-wing). The bigger wing bought handling, not a lighter wing loading.

## 2. Geometry (details)

- **Reference lines** come from the blueprint study, which uses Smithsonian microfilm of Martin drawings:
  - The thrust line sits 1° to the fuselage centreline.
  - The wing chord plane sits 4.5° to the fuselage centreline, or 3.5° to the thrust line.
  - The wing root leading edge is at fuselage station 218.58, 19.9 in above the thrust line.
  - The stabiliser/fin reference plane sits +0.5° to the fuselage centreline, or −0.5° to the thrust line.
  - The elevator hinge line is unswept, at 60% chord. The rudder hinge is at 55% chord, with 6 in of forward sweep.
  - Overall, landing-gear, nacelle and wing dimensions are measured from the thrust line. Fuselage dimensions are measured from the fuselage centreline.
- **Planform:** the leading and trailing edges each have 56 in of sweep, "resulting in perfectly centered 1/3 taper from Root to Tip".
  - Short-wing semi-span is 390 in, which gives LE sweep = atan(56/390) = 8.2° and quarter-chord sweep = atan(28/390) = 4.1° (D).
  - Short-wing MAC = ⅔ × 168 × (1 + ⅓ + 1/9)/(4/3) = 121.3 in. Its spanwise position is 390/3 × (1.667/1.333) = 162.5 in from the centreline. The LEMAC is 162.5 × 56/390 = 23.3 in aft of the root LE, at fuselage station ≈241.9 (D).
  - Check: (168 + 56)/2 × 780/144 = 607 sq ft against the published 602. The geometry holds.
  - The long wing keeps the same mean geometric chord (658 × 144/852 = 111.2 in, versus 111.1 in), but its taper is less concentrated. Using MAC/MGC of about 1.08 gives a MAC of ≈120 in with the LEMAC near FS 242 (E).
- **Airfoil:** Martin documents call for NACA 0017-64 at the root and 0010-64 at the tip, symmetric with maximum thickness at 40% chord. The drawings show the leading edge drooping, and the airfoil not symmetric, outboard of the landing lights, where leading-edge slats had once been drawn. A symmetric section gives a zero-lift angle of about 0° to the chord, so the wing's zero-lift line sits about 3.5° nose-up from the thrust line.
- **Not found:** fuselage diameter, horizontal tail span and area, vertical tail area, tail arm, and the areas of aileron, elevator, rudder and flaps. All of these should be in the E&M manual's "Specifications and Data" table, which Johnsen reproduces in *Warbird Tech 29*, p. 97.

## 3. Weights and the recommended flying weight

- **Martin Museum spec sheet (B-26B-10/B-26C):** 24,000 lb empty, 38,200 lb loaded, 7 crew, 4,000 lb bombs or a 2,000 lb torpedo. The range is 2,800 miles ferry, or 1,150 miles with 3,000 lb of bombs.
- **Short-wing references:** the B-26 is 21,375 lb empty and 27,200 lb loaded; the B-26A-1 is 21,741 / 28,376 lb. AAF test weights for short-wing aircraft were 26,734, 31,004 and 31,277 lb.
- **RAF Marauder II data sheet** (A.P. 1746A, Nov 1945, seen only as a forum snippet): tare 17,000 lb; "light weight" (no fuel, oil, bombs or ammunition) 21,300 lb; mean weight 32,100 lb; maximum 37,000 lb. RAF "tare" excludes removable equipment, so it is not comparable to the AAF empty weight.
- **Bomb bays:** Wikipedia credits the two bays with 5,800 lb, but the aft bay usually carried fuel tanks instead.
- **Recommendation: fly at 32,100 lb.** This matches the RAF "mean weight", which is the airplane mid-mission with part of its fuel and bombs. It is the weight that best fits a frozen-fuel sim. The split is 24,000 lb empty plus 8,100 lb load: roughly 1,400 lb crew (7 × 200), 2,000–3,000 lb bombs, and the rest fuel, oil and ammunition (E). The RAF stall table can be scaled directly to this weight.
- **Fuel capacities** (main, auxiliary and bomb-bay gallons) were **not found** in any source opened. Look in AN 01-35EB-1 Section I and the Appendix.

## 4. Centre of gravity

- **Aft limit:** Martin's chief production test pilot T.L. Taylor (III Bomber Command Memo 50-7, Appendix A, 9 Sep 1942) calls "a CG position at the back limit (24% MAC)" normal. In his worked example 27.5% is "approaching a dangerous condition" and 24.1% "was O.K."; a single-engine example uses "30,000 lbs., CG position at about 21% M.A.C." This applies to early short-wing aircraft.
- **AAF test CGs:** 14.63% MAC wheels up at 26,734 lb (B-26 40-1361); 17.3% wheels down at 31,277 lb (B-26A); 16.9% wheels up at 31,004 lb (B-26B, R-2800-43).
- **Handling notes:** flying without the dorsal turret moved the CG aft and contributed to early nose-gear failures (Wikipedia). For an unlocked nose gear, the Martin procedure is to "Move C.G. rearward (within allowable limits)" and hold the nose off.
- **Recommendation for FSG:** 20% MAC (E), about FS 266 using the estimated LEMAC of 242 and MAC of 120 in. The forward limit, the gear-up/down split and CG height were **not found**.

## 5. Moments of inertia (Estimated: no B-26 data found)

No measured or published B-26 inertias turned up. Method: Raymer/Roskam non-dimensional radii of gyration, I = W·(R̄·L)²/(4g), with W = 32,100 lb and 4g = 128.7. R̄x = 0.25, R̄y = 0.35, R̄z = 0.40 are mid-range values typical of twin piston bombers. **Check them against Roskam *Airplane Design* Part V before freezing them**; I could not open the table in this session.
- Ixx = 71² × 32,100 × 0.25² / 128.7 = **≈78,600 slug·ft²**
- Iyy = 57² × 32,100 × 0.35² / 128.7 = **≈99,300 slug·ft²**
- Izz = ((71 + 57)/2)² × 32,100 × 0.40² / 128.7 = **≈163,500 slug·ft²**
- Ixz ≈ 0. Use a small positive value (≤5% of Izz) only if Dutch roll looks wrong.
- Sanity checks:
  - Izz ≈ Ixx + Iyy (177,900), as expected for a flat mass distribution.
  - The engine-nacelle-propeller masses alone (≈3,500 lb each, at about 11 ft from the centreline) contribute about 26,000 slug·ft² of Ixx. That is a third of the total, which is plausible.

## 6. Control surface travels

- **Ailerons:** "rigged for 20 degrees up aileron and 15 degrees down", with the wheel travelling 25° (21.44 in either side of centre). This is the E&M manual as quoted by Johnsen, *Warbird Tech 29*; Secondary.
- **NACA ARR 5E22** plots B-26B-21 total aileron deflection to about ±30°, which is consistent with 20° + 15° = 35° total.
- **Trim tab tolerances** (Martin production test, Part IV Sec. 4): rudder tab no more than 2° R or L, elevator tab no more than 4° nose-heavy or 1° tail-heavy, aileron tab no more than 5° R or L at cruise. These are rigging tolerances, not maximum tab travel. For takeoff: "Apply 2° to 3° right rudder tab", "Apply 5° TAIL HEAVY Elevator Tab (if lightly loaded)".
- **Flaps:**
  - Takeoff setting "Normal 1/4 to 1/2".
  - The 1942 emergency instructions refer to "30° wing flap for take-off".
  - The B-26F test defines "1/2 flaps (20°)".
  - Full deflection is **not found**. If ½ = 20°, full is plausibly about 40–45° (E).
  - Flaps take 15–20 s to travel at 160 mph.
- **Not found:** elevator and rudder travel, full trim-tab ranges, and nose-wheel steering. There was no steering: the nose wheel castered freely, with a centring lock for gear-down in flight, and the airplane was steered with differential power and brakes.

## 7. Speeds (mph IAS unless TAS; knots in brackets)

**Stall speeds**
- **RAF Marauder II table** (A.P. 1746A; forum snippet; long wing; up = flaps and gear up, down = flaps and gear down): 38,000 lb 134/112 (116/97 kt); 34,000 lb 127/106 (110/92); 30,000 lb 119/100 (103/87); 26,000 lb 111/93 (96/81). The table follows √W exactly (119 × √(34/30) = 126.7), which supports its integrity.
- **At 32,100 lb:** 123 mph (107 kt) clean, 103 mph (90 kt) gear and full flaps (D).
- **Half flap:** about 110 mph (96 kt) (E, interpolated).
- **Short wing** (Taylor; "do not apply to the B-26B-10 or B-26C"): power off 120–125 clean and 100–105 dirty; power on 105–110 clean and 90–95 dirty, the low end at about 29,000 lb. A 60° bank raised the clean stall to about 169 mph.
- **Martin acceptance flights** (light aircraft): average clean power-off stall "112 + or − 3 M.P.H."
- **B-26F** (35,170 lb class, gear and flaps down, power off): about 110 mph.

**Takeoff and climb**
- **Nose lift and liftoff:** lift the nosewheel at 80–90 mph (70–78 kt) and let it fly off (AOPA quoting the manual; a veteran says 80). Martin cites "take-off speeds of from 100 to 110 M.P.H."
- **After takeoff:** retract the flaps at no less than 140 mph, flaps up at 145–150. Get 150 mph "as soon as possible". Hold 160–170 mph at 38 in. Hg/2,400 rpm to 1,000 ft, then climb at 160 mph (139 kt).
- **AAF climb test** (early B-26): best climb at 152 mph TAS at sea level.

**Cruise and maximum speed**
- **Cruise:** 27–28 in. Hg at 2,100 rpm. Typical cruise was 180–216 mph; units cruised at about 180 mph and bombed at about 220 (AOPA).
- **AAF FS-M-19-1530-A** (short-wing B-26B, 1,400 bhp): 208 mph TAS at 740 bhp, 250 mph TAS at 1,030 bhp.
- **AAF Eng-47-1675-A** (B-26B-10 41-18199, 31,000 lb): 277.5 mph TAS (241 kt) at 5,000 ft, military power, 2,700 rpm, 47.5 in. Hg, 1,880 bhp, Curtiss blades.
- **AAF FS-M-19-1500-A** (B-26C 41-34678, 29,820 lb, high blower, 16,000 ft pressure / 17,400 ft density altitude): 300 mph TAS (261 kt) at 2,610 rpm and 1,482 bhp, with exhaust nozzles removed.
- **Martin Museum:** 282 mph at 15,000 ft.

**Limits**
- **Never-exceed (dive):** 353 mph (307 kt) below 37,000 lb, 300 mph (261 kt) above, per the RAF data sheet (unverified). Martin's document says only "the red line".
- **Gear and flap placards:** not found. Martin lowers the gear at 150 mph and test-cycles gear and flaps at 160 mph; ¼–½ flap on base at 160–165 mph. Use 165 mph (143 kt) as a conservative FSG limit for both gear and partial flap (E).
- **Other:** the navigator's dome may not be fitted above 165 mph. No bomb-door limit was found.

**Pattern**
- Downwind 165–170 mph (143–148 kt), base 150 mph (130 kt), final 135–145 mph (117–126 kt) at constant 14–18 in. Hg, "use your flaps to spot the landing". Martin says this margin was chosen so a landing "will be successfully completed, even if a complete engine failure is experienced".
- Squadron practice: a 2,000 ft pattern at 170 mph, final at 140 and flare at 115–120. Training-era accounts give 150 mph on short final.

**Single engine (reference only)**
- Martin: "not less than approximately 135 M.P.H." A veteran gives 140 as the minimum single-engine speed after liftoff, and AOPA Pilot (Sept 2015) advises single-engine pilots to "keep the approach speed above 140 mph, using flaps as necessary".
- AOPA Pilot ("Mastering Martin's Marauder", Sept 2015) quotes a B-26 pilot manual: "The B–26 in a climbing attitude with full power on one engine and no power on the other will go over on its back in a flash at airspeeds of 135 and below". Veterans recall 160–163 mph for a full load.

**Position error:** no airspeed position-error table was found.

## 8. Load factors

- **g limits: not found.** Martin's document lists only prohibitions: "DO NOT DO SPINS IN THIS AIRPLANE", "DO NOT DO ANY TYPE OF ACROBATICS". Practise stalls power-off only. Limit bank to 40° until practised, then 60°, and enter steep turns at 190 mph or more. Do not turn into a dead engine below 200 mph at low altitude.
- **FSG placeholder:** +3.0 / −1.0 g at 32,100 lb (E).
- **Corner speed** (D): 123 × √3.0 = 213 mph (185 kt). If the manual turns out to say 3.67 g: 123 × 1.916 = 236 mph (205 kt).

## 9. Roll and handling

- **NACA ARR 5E22** (Skoog, Ames, July 1945; NASA NTRS citation 19930092928):
  - Tested a **Martin B-26B-21** with flaps and gear up, power for level flight, at 149–150, 224, and 256 (straight) / 295 (turning) mph.
  - It plots maximum pb/2V against total aileron deflection on a 0–0.08 scale. When all the B-26 curves are superposed, "essentially the same curve was obtained at all airspeeds". This means no aileron-effectiveness loss up to 295 mph, so FSG can use one pb/2V for the whole speed range.
  - The exact value has to be read from Fig. 1. As a placeholder, pb/2V ≈ 0.06 at full aileron (E) gives p = 0.06 × 2V/b: about 21°/s at 150 mph TAS and about 32°/s at 224 mph TAS.
- **Other Ames testing:** Seth B. Anderson's Ames flight-test memoir (NASA SP-2002-4526) records that "In September 1943 flight tests were made on a Martin B-26B-21 Marauder twin-engine medium bomber", and the Ames test-aircraft list gives B-26B AAF 41-31702, 27 September–27 October 1943, including stall tests. These were also the subject of a related wind-tunnel and flight study. The full report is a lead (gap list).
- **Stall behaviour:**
  - Martin's acceptance standard required "no unusual or violent characteristics" in the clean power-off stall.
  - Veterans and the manual stress the absence of slow-speed margin rather than a vicious break.
  - Wikipedia, citing the April 2009 AOPA Pilot article on Kermit Weeks' Fantasy of Flight Marauder, describes a tendency to "hunt" in yaw, "similar to 'Dutch roll'". Give FSG modest yaw damping.
- **Trim with configuration:**
  - Takeoff uses tail-heavy (nose-up) elevator tab, which implies a nose-heavy airplane at low speed with flaps.
  - Raising flaps after takeoff needs "immediately pulling the nose up" to hold altitude (Martin single-engine notes). In pilot terms, lift falls as the flaps come up, so you need more nose-up attitude rather than the nose pitching.
  - No published pitch-change magnitudes for flap, gear or power were found.

## 10. Aerodynamics (Derived)

- **CLmax:** using q = ½ρV² at sea level, with IAS ≈ CAS:
  - Clean: 32,100/(38.7 × 658) = **1.26**.
  - Gear and full flaps: 32,100/(27.4 × 658) = **1.78**.
  - Short wing at 29,000 lb and 120 mph: 1.31.
  - The ΔCL from flaps is about 0.52.
- **Lift-curve slope** (Helmbold, AR 7.66): a ≈ 2πA/(2 + √(A² + 4)) = 48.1/9.92 = **4.85/rad** (0.085/deg) (D).
- **Drag:** from B-26B-10 41-18199 at 277.5 mph TAS, 5,000 ft (σ ≈ 0.862), 2 × 1,880 bhp, η ≈ 0.82, 31,000 lb:
  - Thrust power 2 × 1,880 × 550 × 0.82 = 1.696M ft·lb/s; V = 407 ft/s; T = D = 4,167 lb.
  - q = 0.5 × 0.002049 × 407² = 169.7 psf.
  - CL = 31,000/(169.7 × 658) = 0.278; induced CD = CL²/(π × 7.66 × 0.75) = 0.0043.
  - Total CD = 4,167/(169.7 × 658) = 0.0373, so **CD0 ≈ 0.033** (cowl flaps half open; clean with cowls closed ≈0.030).
  - Equivalent flat-plate area f ≈ 0.031 × 658 = **≈20 sq ft** (D).
- **Oswald e:** 0.75 (E).
- **Best L/D** = ½√(πAe/CD0) = ½√(18.05/0.031) = **≈12** (D), giving a best glide near 1.32 × clean Vs, about 160–165 mph at 32,100 lb (D).
- **Not found:** gear, flap and cowl-flap drag increments, and flap pitching moment.

## 11. Engines and propellers

- **R-2800-43** (Ford-built, single-stage two-speed). Takeoff is 2,000 hp at 2,700 rpm; Martin's test sheet says 2,000 hp "with 2700 R.P.M. at 51.75" Hg at sea level", and the takeoff limit is 51.5 in. Hg, allowed "for five minutes".
- **Military power:** 2,000 hp to 1,500 ft in low blower (Graham White, *R-2800: Pratt & Whitney's Dependable Masterpiece*, SAE International, 2001; This Day in Aviation says 2,700 ft), and 1,600 hp at 2,700 rpm at 13,500 ft in high blower.
- **Normal (max continuous):** 1,600 hp at 2,400 rpm to 5,700 ft in low blower; 1,450 hp at 2,400 rpm at 13,000 ft in high blower.
- **Blower:** Martin says "DO NOT USE HIGH BLOWER AT LESS THAN 9500 FEET". For FSG, use critical altitudes of 1,500 ft (low) and 13,500 ft (high).
- **Idle rpm:** not found (warm-up is 1,000 rpm).
- **Earlier engines:** the R-2800-5 gave 1,850 hp takeoff and 1,500 hp at 14,000 ft.
- **Propeller:** Curtiss Electric, 4 blades, 13 ft 6 in diameter, 2:1 reduction. Blade designs were Curtiss 814-3C3-18 or American Propeller C3821306. Blade-angle range was 18–48° at 54 in radius (B-26B-10 test); the Curtiss blades were about 5 mph faster. Activity factor was not found.
- **Static thrust** (E):
  - Ideal actuator disc: T = (2ρA P²)^(1/3), with A = π × 6.75² = 143.1 sq ft and P = 1.1M ft·lb/s, gives 9,370 lb.
  - With a figure of merit of 0.7, T ∝ P^(2/3) gives 0.788 × 9,370 ≈ 7,400 lb.
  - **Recommended cap: 7,000 lb per engine.** Tune it so takeoff ground roll matches the 2,310 ft over 50 ft at 35,100 lb with ½ flap (B-26F).
- **Thrust line:** 1° nose-down relative to the fuselage centreline, with the wing chord 3.5° above it. The thrust-line height relative to the CG, the engine lateral position (E ≈ 11 ft from the centreline, from 6.75 ft propeller radius plus fuselage radius plus clearance) and propeller ground clearance were not found.

## 12. Landing gear

- **Wheels:** main 47 in Goodyear early; 50 in from about the 31st B-26C-5 (Tannehill, via the blueprint study). Nose wheel 33 in Bendix.
- **Main gear:** strut mounted at 11°, with the lower strut angled 9° forward. The gear sits in the nacelles, so the track is about twice the engine offset, ≈22 ft (E).
- **Gear times:** extension 12–18 s and retraction 28 s or less, at 160 mph.
- **Brakes:** "BRAKES SHOULD NEVER BE USED UNTIL THE NOSE-WHEEL MAKES CONTACT WITH THE GROUND". Foot brakes hold 52 in. Hg on either engine.
- **Not found:** wheelbase, static ground attitude, strut stroke, tail bumper/strike angle, and extremity coordinates.

## Conflicts

- **Wing area:** 658 sq ft (most sources), 659 (Martin Museum), 664 (RAF data sheet). Use 658.
- **Length:** 58 ft 3 in versus about 56 ft 3–6 in once the M-6 tail turret was fitted from B-26B-20 on. Use 56.5 ft for B-20-to-55 aircraft (inertia barely changes).
- **Maximum weight:** 38,200 lb (Martin) versus 37,000 lb (RAF). This does not matter at a 32,100 lb flying weight.
- **Clean stall:** 112 ± 3 (Martin acceptance flights, light aircraft) versus 120–125 (Taylor, short wing, about 29–30k lb) versus 119 at 30k lb (RAF, long wing). Use the RAF table, which is long-wing and weight-indexed.
- **Top speed:** 282 mph (Martin) versus 277.5 mph TAS at 5,000 ft and about 300 mph TAS in high blower (AAF tests) versus 305 mph at 15,000 ft (RAF). Calibrate to the AAF tests.
- **Single-engine speed:** 135 (Martin) / 140 (veteran) / 160–163 (AOPA). This is reference only in FSG.
- **Engine block for -41/-43:** Martin Museum versus Wikipedia. It does not affect long-wing aircraft.
- **Slotted flaps:** whether they came with the long wing, with the B-26B-1, or as added outboard flaps; see Section 1.

## Gaps and where to look

- **AN 01-35EB-1** (B-26B-1/C, 30 Apr 1945; free PDF on usaf-sig.org): airspeed placards (dive, gear, flap by setting), g limits, CG limits, fuel gallons, stall table, takeoff/landing charts, position-error chart.
- **wwiiaircraftperformance.org B-26 page:** Marauder II/III data sheets and the B-26/A/B Operation and Flight Instructions. These need a manual download, because the fetch tool blocked links found only inside a page.
- **E&M manual AN 01-35EB-2 / 01-35E-2:** all surface areas, travels, tab ranges, track/wheelbase, MAC and LEMAC.
- **NACA ARR 5E22, Fig. 1:** read the pb/2V values off the plot. Also look for the Ames B-26B-21 flying-qualities and stall memorandum (NARA San Francisco, RG 255, Ames records).
- **Inertia:** Roskam Part V radii tables, or the measured A-26/B-25 values in the NACA literature.

## Owner-choice settings

- **Hands-off trim, clean:** about 200 mph IAS (174 kt). This is Martin's 27–28 in./2,100 rpm cruise trim point; the tab tolerances were set at cruise.
- **Half flap:** trim for 150–160 mph (130–139 kt), the base-leg speed. That is 1.4 × the estimated half-flap stall of 110 mph.
- **Full flaps and gear:** trim for 140 mph (122 kt), the middle of Martin's 135–145 final. At 32,100 lb that is 1.36 × Vs (103 mph). Pure 1.2 × Vs would be 124 mph (108 kt) with full flap, 132 mph (115 kt) with half flap and 148 mph (128 kt) clean. Those numbers show how much margin the manual added over the textbook 1.2–1.3 Vs.
- **Preferred flaps in game:**
  - Takeoff: ¼ to ½ (20°).
  - Approach: ½ on base.
  - Landing: full on final.
  - Retract after takeoff only above 140 mph.
- **Pitch changes:** no measured values exist. Suggest a mild nose-down tendency (needing nose-up trim) as flaps go down, consistent with tail-heavy takeoff trim and nose-up attitude needed on flap retraction. Also suggest a small power effect, because the thrust line runs close to the fuselage axis.