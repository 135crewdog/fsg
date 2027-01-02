> The owner's research sheet for the SPAD XIII, "SPAD XIII modeling reference.md" (final, 1 January 2027), as it stood in his Drive when milestone 10 was planned on 2 January 2027. Below this note it is unchanged but for his first name, written "the owner" as everywhere in this repo. `docs/milestones/10.md` has his answers of 2 January to what it leaves open (section 1: the rank on the card, the hands-off and approach speeds; section 9: the brakes) and the plan built on it.

# SPAD XIII "26", Frank Luke Jr., 27th Aero Squadron: modeling reference and flight data

**Final, 1 January 2027.** For building the airplane in Blender and for writing its JSBSim file in FSG (`135crewdog/fsg`). It holds the research report of 1 January, the owner's follow-up questions and decisions, and corrections made while checking the report against photos, a three-view drawing and FSG's own code. Where an older copy of the report disagrees with this page, this page is right (section 12 lists what changed).

Metres first. Confidence tags:
- **[SOURCED]**: from a named source.
- **[DRAWING]**: measured on the Commons three-view (section 4), scaled by its span. Good to about 2 cm, plus the drawing's own errors.
- **[PHOTO]**: seen in a photo of the Phoenix airplane.
- **[EST]**: an estimate. Check before relying on it.

---

## 1. Decisions and follow-up questions

| Question | Answer |
|---|---|
| Is the Phoenix Sky Harbor airplane useful? (the owner: "Did you turn up anything about the replica in Phoenix Sky Harbor?") | Yes. It is mostly a real SPAD XIII, about 80% original parts from three airframes [SOURCED: Skytamer], not Luke's own. GossHawk Unlimited (Casa Grande, Arizona) refurbished and repainted it for the City of Phoenix and hung it in Terminal 3 on 7 December 2007. It is painted as "26", serial S15155. |
| Was Luke's a specific model? Is that what is recommended? | Yes: the SPAD S.XIII C.1 (C.1: single-seat fighter). Within that type: **Blériot-built, square wingtips, geared Hispano-Suiza 8Be of 220 hp.** |
| Which airplane and paint? (the owner: "I think make it match the phoenix one. unless you think youre better informed that whatever the aircraft restoration team found.") | **Decided by the owner: match the Phoenix airplane, checkerboard included.** Claude is not better informed: the restorers had the airframe, and this research had photos and secondary sources. Section 2 is the paint guide. |

**What matching Phoenix means**
- Paint and markings: Phoenix, all of them, with its serial S15155 and its "HP 200" stencil.
- Shape and size: the McCook Field measurements, then the drawing, then the Phoenix photos for form.
- For the record, not to reopen: the serial of the real "26" is unconfirmed (S.15155 is J. M. Bruce's "may be"), and historians dispute the checkerboard.

**Still the owner's to decide** (none of them blocks the start)
1. **Rank on the airplane card.** He asked for "1st Lt". The Medal of Honor citation says **Second Lieutenant**. A promotion to 1st Lieutenant appears in one modelling-club article only.
2. Pilot figure: Phoenix has a dummy pilot in a leather helmet and goggles. In the model, or an empty cockpit?
3. Bracing wires: how many to build (section 6).
4. The flying speeds (section 8): hands-off speed, approach speed.

---

## 2. Paint and markings, from the Phoenix airplane [PHOTO]

### Photos to work from (copyrighted: reference only, do not copy them into textures)
| Shows | Link |
|---|---|
| Left front, daylight: nose, cowl panels, eagle, number, wheel | https://gosshawkunlimited.com/wp-content/uploads/2013/01/S.P.A.D.-XIII-5-Aircraft-assembled-and-modifications-finished-1024x768.jpg |
| From behind, daylight: top of both wings, tailplane, rudder | https://gosshawkunlimited.com/wp-content/uploads/2013/01/S.P.A.D.-XIII-7-Aircraft-ready-to-go-to-Phoenix-Sky-Harbor-1024x768.jpg |
| Left wing from above and ahead: band, roundel, tip | https://gosshawkunlimited.com/wp-content/uploads/2013/01/S.P.A.D.-XIII-13-Aircraft-in-place-1024x683.jpg |
| Right side and all undersides | https://gosshawkunlimited.com/wp-content/uploads/2013/01/S.P.A.D.-XIII-14-Aircraft-in-place.jpg |
| The whole GossHawk set | https://gosshawkunlimited.com/services/restoration/s-p-a-d-xiii/ |
| Skytamer, 21 photos about 3,000 px wide (3 Jan 2012) | https://www.skytamer.com/6.1/AZ/Phoenix,SkyHarbor.html |
| Skytamer, direct | `https://www.skytamer.com/1.2/2012/20120103-NNN.jpg` with NNN = 016 front left from above; 018 front; 020 right nose, wheel; 021 and 024 right side, undersides; 027 rudder right side, tailplane underside; 030 and 033 fin and rudder left side; 038 radiator and guns; 043 top centre section, band; 046 belly; 048 underside of left lower wing; 049 below left |

Terminal lighting is yellow: take colours from the two daylight photos.

### Camouflage
Large soft-cornered patches with hard edges, in five colours: tan, light green, dark green, dark brown, black. **Undersides are one plain pale beige.** Trace the patches from the photos. The left and right sides differ: give each its own texture space, never mirrored.
- Upper wing, top: light green from the centre section out over the right half; tan to the left of it, as far as the band; a dark patch from the leading edge at the band; dark green at the left tip.
- Lower wings, top: light green at the tips, a dark patch inboard (left) and a large dark patch mid-span (right).
- Tailplane, top: tan, with one dark patch on each side.
- Fin: tan, with a dark patch at its front lower corner.
- Fuselage: brown and dark over the nose top; light green beside the cockpit; tan under the left number; dark green behind the eagle.

Starting colours, sRGB [EST, from the published French colour notations; adjust by eye to the daylight photos]: tan (190, 170, 120); light green (128, 130, 84); dark green (74, 78, 55); dark brown (98, 66, 50); black (35, 35, 35); undersides (200, 190, 150). Read off the daylight photo: radiator cowl blue about (103, 168, 192); struts about (150, 85, 48).

### Markings
| Item | On the Phoenix airplane |
|---|---|
| Number | "26", black with a thin white outline, chamfered block digits with small serifs |
| On the fuselage | Both sides, beside and just behind the cockpit, ahead of the eagle |
| On the wings | **Top of the right upper wing** and **underside of the right lower wing**, big (most of the chord), just inboard of the roundel. None on the left wings |
| Eagle | Both sides, directly behind the number, **head and beak toward the nose on both sides**. White head, yellow beak and talons, black and white wing swept up and back with white spots, a little red |
| Checkerboard band | **Top of the left upper wing** and **underside of the left lower wing**. Black and white, **4 squares across**, running the whole chord on a slant: **its front end is further outboard than its back end**. On the lower wing the band's middle is about 2.05 m from the centreline at the leading edge and 1.4 m at the trailing edge [EST, from photo 048, taken at an angle] |
| Roundels | Top of both upper wings and underside of both lower wings, near the tips. **Red outside, blue (light), white centre.** Diameters about 5 : 3 : 1. About 1.2 m across, nearly the whole chord; centre about 3.2 m out [EST, photo 048] |
| Rudder | Three vertical stripes, equal width: **red at the hinge, white, blue at the trailing edge**. Scalloped trailing edge |
| Rudder lettering, left side | Big black "S" on red and white, then "15155" running over white and blue; near the foot "SPAXIII" over "HP 200"; a small "XIII" at the top of the rudder and another on the fin |
| Rudder lettering, right side | The same, reading left to right: "S" on blue and white, "15155" over white and red |
| Nose | Radiator cowl ring light blue; the radiator and its vertical shutters dark and bare metal |
| Cowl side panels | Plain grey behind the blue ring, with a brown-framed mesh panel low on each side. The top panels and the long cam-cover bulge are brown |
| Lower nose | Khaki, with rows of louvres |
| Wheel covers, outer | Black and white in a curved yin-yang split. Left wheel: black above, white below. Right wheel: white above, black below. Inner faces plain tan |
| Struts | Varnished orange-brown wood with pale binding bands. Gear legs pale green-khaki |
| Propeller | Dark varnished wood, steel hub plate, no spinner |
| Exhausts | One black pipe a side, from the cowl to behind the cockpit |

---

## 3. History, short
- Frank Luke Jr., born in Phoenix 19 May 1897; 27th Aero Squadron, 1st Pursuit Group, from July 1918. 18 credited victories (14 balloons, 4 airplanes), all 12 to 29 September 1918. Killed near Murvaux on 29 September 1918. Medal of Honor [SOURCED: This Day in Aviation (TDIA), the citation].
- **"26"** is the Blériot-built SPAD he was photographed with on 19 September 1918 (Signal Corps photo SC 23482, Lt H. S. Drucker); serial unknown [SOURCED: TDIA]. He went through several SPADs in those weeks.
- He died in another one: S.7984, Bernard-built, delivered the day before and still without squadron markings [SOURCED: TDIA; The Aerodrome]. The "S.15202" on kits and die-casts has no evidence behind it that was found.
- **A link to FSG's Hawaii:** Luke Field, on Ford Island in Pearl Harbor, was named for him in 1919 [SOURCED: TDIA].

---

## 4. The guide drawing
**"Spad XIII 3 vues", Serge Desmet, 2008, Wikimedia Commons, 4,240 x 2,773, CC BY-SA (credit him if any of it is published).** Side, front, top and a perspective view, in Guynemer's paint (ignore the paint).
- Page: https://commons.wikimedia.org/wiki/File:Spad_XIII_3_vues.jpg
- File: https://upload.wikimedia.org/wikipedia/commons/f/f3/Spad_XIII_3_vues.jpg

It has **square tips** and the square-cornered late wing: right for "26". Scale it so that the upper wing's span is 8.02 m: about 286 px to the metre at full size. Checked against McCook Field's measurements:

| | Drawing | McCook Field | |
|---|---|---|---|
| Length | 6.12 m | 6.198 m | 1% short: fine |
| Propeller | 2.52 m | 2.50 m | fine |
| Wheel track | 1.50 m | 1.492 m | fine |
| Chord | 1.33 m | 1.400 m | 5% short: use McCook |
| **Gap between the wings** | 1.05 to 1.09 m | **1.181 m** | 8 to 11% short: **use McCook** |
| Rudder height | 1.07 m | 1.184 m | 10% short: use McCook |
| **Tailplane span** | 2.68 m | **3.099 m** | **14% short: settle it on photos 024, 027 and the one from behind** |
| **Lower wing span** | **7.56 m** | the same as the upper, 8.020 m | **conflict: settle it on photos** |

It is one artist's drawing, not a factory one. Use McCook for sizes, the drawing for where things are, the photos for form. J. M. Bruce's Windsock Datafile 32 has the standard scale drawings but is copyrighted and has to be bought.

Period photo, public domain, 3,701 x 2,608, right front on grass: https://commons.wikimedia.org/wiki/File:SPAD_S.XIII_Front.jpg

---

## 5. Sizes
McCook Field tested SPAD XIII 17956, a late one with square tips [SOURCED: Air Service Information Circular 286, 1921, figures as quoted by TDIA].

| Item | Value | Tag |
|---|---|---|
| Span, upper | 8.020 m (26 ft 3 3/4 in) | SOURCED |
| Span, lower | 8.020 m by McCook; 7.56 m on the drawing | conflict |
| Length | 6.198 m (20 ft 4 in) | SOURCED |
| Height on its wheels | 2.299 m (7 ft 6 1/2 in) | SOURCED |
| Wing area | 21.09 m² (227 sq ft) | SOURCED: McCook, Loftin |
| Chord, both wings | 1.400 m (4 ft 7 1/8 in) | SOURCED |
| Gap | 1.181 m (3 ft 10 1/2 in) | SOURCED |
| Stagger | 1 1/4°, lower wing behind: 0.026 m | SOURCED / worked out. The drawing has about 0.08 m |
| Dihedral, sweep | none | SOURCED |
| Incidence | upper 1.5°, lower 1.0° | SOURCED |
| Ailerons, upper wing only | 2.222 x 0.495 m each | SOURCED |
| Tailplane span | 3.099 m; the fixed part's greatest chord 0.527 m | SOURCED |
| Fin | 0.876 m high, 1.200 m long | SOURCED |
| Rudder | 1.184 m high, 0.660 m greatest chord | SOURCED |
| Wheel track | 1.492 m (4 ft 10 3/4 in) | SOURCED |
| Tyres | 0.65 m across | DRAWING |
| Propeller | 2.50 m (2.55 m also used) | SOURCED: TDIA |

### Stations
Metres behind the propeller's plane, and above (+) or below (-) the thrust line. [DRAWING] except where said. Heights of the wings are set to McCook's gap.

| Point | Behind the propeller | Height |
|---|---|---|
| Hub, front | -0.09 | 0 |
| Radiator cowl, front | 0.08 | 0 |
| **Upper wing, leading edge** | **0.72** | +0.78 |
| Lower wing, leading edge | 0.75 to 0.80 | -0.40 |
| Interplane struts, front and rear | 0.99, 1.55 | |
| Cockpit opening | 1.52 to 2.07 | |
| Headrest fairing, end | 2.81 | |
| Fin, front of its foot | 4.28 | |
| Tailplane leading edge, at the root | 4.63 | about +0.35 |
| Elevator hinge | 5.32 | |
| Rudder hinge | 5.45 | |
| Rudder trailing edge | 6.03 | |
| **Axle** | **0.68** | -1.15 |
| Wheels' lowest point | 0.68 | -1.47 |
| Tailskid's tip | 5.16 | -0.31 |

- Fuselage about 0.90 m wide and 0.92 m deep at the cockpit; radiator cowl about 0.90 m across.
- **On the ground it stands about 14.5° nose up** [worked out from the wheels and skid above]. Level, tail up, the propeller clears the ground by 0.22 m (8.7 in).

### Origin: the centre of gravity
No source gives it. **[EST] 1.20 m behind the propeller's plane, 0.10 m below the thrust line**: about a third of the chord back, which fits an airplane every source calls tail-heavy. Then the axle is 0.52 m ahead of it and the skid carries about 12% of the weight, both sensible. For comparison, a quarter of the chord back would be about 1.1 m.

---

## 6. Shape and structure
- **Nose:** a round radiator cowl with vertical shutters, blending back into a flat-sided fuselage with a rounded top. Long rounded bulges over the two banks of cylinders, with perforated fairings; a mesh panel low on each side; louvres underneath.
- **Wings:** thin, with a straight leading edge, squared tips with rounded corners and a **scalloped trailing edge** (a wire edge pulled in between ribs). The upper wing has a big rounded cut-out over the cockpit. The lower wings' trailing edges are cut away in a curve at the root. Three filler caps on top of the centre section. Airfoil not found: a thin cambered section about 5% thick [EST].
- **Struts:** it looks two-bay and is not. The outer pair carries the load; the thinner pair at mid-span only steadies the wires where they cross. From the centreline [DRAWING]: **mid pair 1.66 m, outer pair 3.04 m.** Photo 048 suggests up to 0.15 m further out. Steep cabane struts beside the guns.
- **Wires:** round cables. The long crossing pairs from fuselage to outer struts are what the eye sees; the tail has two struts a side underneath. At 30 m on a phone, thin wires shimmer or vanish: build the main crossing pairs first, as thin solid rods, and look before adding more.
- **Aileron drive:** short cranks and rods at the lower wing beside the outer struts.
- **Gear:** two V legs, a wide flat axle fairing, rubber-cord springing, disc-covered wheels. A plain wooden **tailskid**. No brakes.
- **Guns:** two Vickers on top of the cowl, about 0.30 m apart, with a ring sight.

---

## 7. Control travels and hinges
**No source gives the SPAD's travels.** All [EST], typical for 1917-18:

| Part | Hinge | Travel |
|---|---|---|
| `aileron_left`, `aileron_right` | along the upper wing, 0.495 m ahead of its trailing edge, the outer 2.222 m | 20° up, 15° down |
| `elevator` (both halves, one part) | 5.32 m behind the propeller | 25° up, 20° down |
| `rudder` | 5.45 m behind the propeller, upright | 25° each way |
| `propeller` | the thrust line | see below |

**The propeller turns counter-clockwise seen from the cockpit** (clockwise from the front), the opposite of every other airplane in the fleet [SOURCED: TDIA; Wikipedia, "left-handed propeller"]. Twist the blades for that.

---

## 8. Flight data for FSG
FSG flies every airplane on `aircraft/simple/aero.xml` from a list of numbers, and on a thrust table made by `tools/simple-thrust.mjs`. No propeller torque, P-factor, slipstream or gyroscopic effect.

### Sourced
| Item | Figure | Source |
|---|---|---|
| Power | 220 hp at 2,300 rpm, not supercharged | TDIA, Loftin |
| Weights | empty 1,245 lb, loaded 1,807 lb / McCook 1921: 1,464 and 2,036 lb | Loftin; McCook |
| Drag at no lift | CD0 0.0367; best lift to drag 7.4 | Loftin, NASA SP-468, table I |
| Stall | 56 mph (49 kt) at 1,807 lb / lowest speed 65 mph (56 kt) at 2,036 lb | Loftin / McCook |
| Landing speed | 59 mph (51 kt) | McCook |
| Top speed, sea level | 134 mph (116 kt) / 131.5 mph (114 kt) | Loftin / McCook |
| Top speed, 2,000 m | 218 km/h (118 kt) | French test, Datafile 32 |
| Climb | 6,500 ft in 6.5 min, 15,000 ft in 23 min, 18,400 ft in 42.5 min, at 2,036 lb | McCook |
| Climb | 4,000 m in 12 min 10 s | French test |
| Ceiling | service 18,400 ft, absolute 20,000 ft | McCook |
| Fuel | 183 lb; 2.5 h at full throttle at 10,000 ft | McCook |
| Handling | tail-heavy level and climbing; swings right, then left, on takeoff; stops short, "heavy tail"; no pilot's trim; engine cuts under negative g; lands with some power on; sharp stall; a D.VII out-turns it | McCook; Loftin; a Memorial Flight pilot; Eberhardt, AIAA 2005-119 |

**Do not use** the British figure of 140 mph at 15,000 ft: an engine with no supercharger is not faster there than at sea level, and every other test disagrees.

### Proposed inputs
| FSG number | Start with | How sure |
|---|---|---|
| Wing area, span, chord | 227 sq ft, 26.3 ft, 4.59 ft | sure |
| Weight | 1,852 lb: 1,669 and 183 of fuel | between the sources |
| Inertias, slug sq ft | 620 / 860 / 1,190 | EST. JSBSim's Dr.I scaled to this weight gives 530 / 750 / 1,050; its Camel has 740 / 183 / 367, lowered on purpose by its author |
| `stall-clean-kt`, `stall-landing-kt` | 52, 52 (no flaps) | between 49 and 56 |
| `lift-slope` | 3.6. With the stall it puts the stall at 14° from no lift | EST |
| `stall-width-deg` | 3 to 4 | EST: sharp. FSG's card runs 10 (mild) to 2 |
| `drag-clean` | 0.0367 | sure |
| `drag-in-a-pull` | 0.124 (1 / (4 x 0.0367 x 7.4²)) | from Loftin |
| `drag-in-a-slip` | 0.20 | EST |
| `drag-gear`, `drag-flaps`, `drag-boards` | 0 (the fixed gear is in `drag-clean`) | |
| `trim-speed-kt` | 90 | EST. **The owner sets this** |
| Slowest trim, approach | 62.4 (1.2 x 52); fly final at 60 to 70 | The owner sets the approach |
| `g-limit`, `g-limit-push` | 6, 3 | EST: no source found |
| `roll-rate-dps` at `roll-rate-at-kt` | 40 at 90 | EST: no source found |
| `roll-damping` | -0.38 (FSG's rule: -2 x 3.6 x 0.23²) | rule |
| Side force, yaw stiffness, yaw damping, dihedral | FSG's card values first; the real airplane has no dihedral, so about -0.03 | EST |
| Thrust rule | 220 hp, 69% at speed, 900 lb standing still, full power to sea level (`fullToFt` 0), 5% at idle | 69% makes the sourced top speed come out with the sourced drag; 900 lb EST |
| Propeller's shown speed | 0.75 x engine: 1,725 rpm at full power, about 450 at idle | 0.75 for the 8Be, 0.585 for the 8Ba (TDIA) |
| Limit speed, reported | 165 kt | EST |

**Watch the climb.** With 69% at every speed this airplane climbs at about 1,750 ft a minute from sea level, and the real one took 6.5 minutes to 6,500 ft. A fixed-pitch propeller is well below its best in a climb. Expect to choose between the right top speed and the right climb, or to lower the efficiency and the drag together.

### Ground contact points, feet from the centre of gravity
From section 5; all follow the finished model in the end.

| Point | Forward | Right | Down |
|---|---|---|---|
| Main wheels | 1.71 | ±2.45 | 4.49 |
| Tailskid | -12.99 | 0 | 0.69 |
| Propeller, foot of its disc | 3.94 | 0 | 3.77 |
| Lower wingtips (touch first) | -0.8 | ±13.2, or 12.4 if the lower wing is shorter | 0.98 |
| Upper wingtips | -0.7 | ±13.2 | -2.9 |
| Rudder, top | -15.4 | 0 | -3.9 |
| Upper wing's leading edge (a nose-over) | 1.6 | 0 | -3.0 |

### Flights to check it against
Top speed 114 to 116 kt at sea level; 2,000 m in about 6.5 min, 4,000 m in 12 to 14; service ceiling 18,400 ft; stall 49 to 56 kt; landing about 51 kt.

---

## 9. What FSG has to change for a biplane like this (for Claude Code)
Read in the repo at `7832ef2`.
1. **Propeller direction.** `src/render/aircraft.js` turns every propeller clockwise from the cockpit. This one needs a setting of its own to turn the other way.
2. **No flaps.** `docs/models.md` excuses only `gear` from the five motions. This airplane has three: `elevator`, `aileron`, `rudder`. The page's rule has to allow it. The F-35A is the pattern for no Flaps button; `aero.xml` says how an airplane with no flaps declares its trim speed.
3. **No gear, speedbrakes or brakes.** The real one has no wheel brakes: leave the button off, or give it the skid's drag? The owner's call.
4. **The tailskid is the "tailwheel".** The part is named `wheel_tail`, and is the skid's foot where it meets the ground. The real skid does not steer; the game's pedals do.
5. **Two lines in `tests/model-checks.js` will fail a correct SPAD because it is small:**
   - "the propeller is at the front" wants the blades 1.5 m ahead of the origin; they are 1.20 m.
   - "the rudder is above the wheels" wants the rudder's middle 1 m above the tailwheel's; it is about 0.85 m.
   Measure both on the finished model, and change the test, not the airplane.
6. **Every start in the air** and the picker's order (oldest first: it comes first, 1918).
7. A new row in `tests/model.test.js`: real 6.20 m and 8.02 m within 2%, propeller 2.50 m, 25 keys, textures `SPAD_skin` and `SPAD_skin_orm`.

---

## 10. Not found
Control travels; centre of gravity; inertias; g limits and dive limit; roll rate; airfoil; propeller maker and pitch; idle rpm and tachometer redline; the serials of the three airframes in the Phoenix airplane; any factory drawing in the public domain.

## 11. Sources
- McCook Field, Air Service Information Circular 286 (1921), scan with three photos, public domain: https://content.lib.auburn.edu/digital/collection/asic/id/383/ (not read directly; worth opening for its photos and weight table)
- Loftin, *Quest for Performance*, NASA SP-468, table I: https://history.nasa.gov/SP-468/app-a.htm and https://ntrs.nasa.gov/api/citations/19850023776/downloads/19850023776.pdf
- This Day in Aviation: https://www.thisdayinaviation.com/tag/s-7984/ , https://www.thisdayinaviation.com/tag/hispano-suiza-8b/ , https://www.thisdayinaviation.com/tag/spad-s-xiii-c-1/ , https://www.thisdayinaviation.com/tag/louis-g-meister/ , https://www.thisdayinaviation.com/27-april-1921-performance-test-spad-13-equipped-220-h-p-wright-engine/
- Eberhardt, "Performance Analysis and Tactics of Fighter Aircraft from WWI", AIAA 2005-119: https://brenthugh.com/flightgear/catalog/sopwithCamel-Bombable/Docs/Historical%20Docs/AIAAPaper-WWI-FighterAC-tactics-analysis-2005-119.pdf
- J. M. Bruce, Windsock Datafile 32, SPAD XIII (copyrighted; read only as quoted)
- GossHawk Unlimited: https://gosshawkunlimited.com/services/restoration/s-p-a-d-xiii/ and https://gosshawkunlimited.com/s-p-a-d-xiii-installation/
- Skytamer, Phoenix Sky Harbor: https://www.skytamer.com/6.1/AZ/Phoenix,SkyHarbor.html
- The Aerodrome forum, Luke's SPADs: https://theaerodrome.com/forum/showthread.php?t=67060 , https://theaerodrome.com/forum/threads/frank-lukes-spad-xiii.16798/ ; squadron markings: https://theaerodrome.com/forum/showthread.php?t=17589
- French colours: https://wingsofwar.org/topic/24927-color-french-five-color-camouflage/ , https://www.britmodeller.com/forums/index.php?/topic/234966672-french-5-colour-camouflage/
- Memorial Flight pilot's account: https://simhq.net/forum/ubbthreads.php/topics/2824509/spad-s-xiii-real-flight-test-report
- Wikipedia: https://en.wikipedia.org/wiki/SPAD_S.XIII , https://en.wikipedia.org/wiki/Frank_Luke
- NASM's SPAD XIII "Smith IV", an original: https://collections.si.edu/search/detail/edanmdm:nasm_A19200001000
- NMUSAF's SPAD XIII (in Rickenbacker's markings): https://www.nationalmuseum.af.mil/Visit/Museum-Exhibits/Fact-Sheets/Display/Article/197399/spad-xiii-c1/
- Model plans, medium to low trust: https://outerzone.co.uk/plan_details.asp?ID=3342 and https://outerzone.co.uk/plan_details.asp?ID=1932
- JSBSim's bundled `dr1` and `Camel`, in the repo's `jsbsim/jsbsim-data/aircraft/`

## 12. What changed from the research report
| The report said | Now | Why |
|---|---|---|
| Upper wing's leading edge 1.30 m behind the propeller; axle 1.00 | 0.72; 0.68 | measured on the drawing, in two views |
| Centre of gravity 1.78 m behind the propeller | 1.20 m | it was worked out from the wrong wing position |
| Stands 10° nose up | about 14.5° | measured |
| Roundels about 0.80 m, rings of equal width | about 1.2 m, diameters 5 : 3 : 1 | Phoenix photo |
| Propeller's tip 4.43 ft below the centre of gravity | 3.77 ft | arithmetic: 4.43 was the wheels' |
| Propeller gear 0.585 | 0.75 | its own source gives 0.75 for the 8Be, the engine it recommends |
| No checkerboard; eagle's direction and rudder order unknown | as Phoenix | The owner's decision; the photos |
| No free three-view found | the Commons drawing, section 4 | found afterwards |
| JSBSim Camel and Dr.I inertias not found | in section 8 | read in FSG's repo |
