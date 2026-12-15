# Buckillion design

Fan-made. Not affiliated with The Ohio State University. No Block O, no Brutus likeness, no official marks. The art is original pixel scenery: a horseshoe bowl, an oval, library stacks, a bell tower, and steam pipes.

## Theme

The descent starts in daylight on C-Deck, the top of Ohio Stadium, and sinks through campus until the floor under the university. Scarlet `#BB0000` and gray on a sky that goes from afternoon blue to tunnel black. One point is 10 meters. A perfect dive is 700 points and 7,000 m, the steam-tunnel floor.

## Depth zones

| Meters | Zone | What it feels like |
|---|---|---|
| 0 | C-Deck | Top of the stadium. You can still see the whole campus. |
| 1,000 | The Oval | Buckeye trees and the long walk between classes. |
| 2,500 | Thompson Stacks | The main library goes quiet. |
| 4,000 | Orton Chimes | Stone and bells. The quad is a rumor from here. |
| 6,000 | Steam Tunnels | Eight miles of pipe. This is the floor, at 7,000 m. |

## Answer tiers

These replace Plankton, Schooler, Rare, Deep Cut, and One in a Krillion. The point values are the same, including the occasional 15.

| Points | Tier | Emoji | Meaning |
|---|---|---|---|
| 0 | Whiff | ⬛ | Nothing landed. |
| 10 | Squirrel | 🐿️ | Oval squirrels. Everybody has seen this. |
| 15 | Too Clever | 🤓 | The clever pick that is not actually rare. Only some prompts have one. |
| 30 | Buckeye | 🌰 | Solid campus knowledge. |
| 60 | Gold Pants | 🏅 | You had to be paying attention. |
| 85 | Chime | 🔔 | Most people walk past it. |
| 100 | One in a Buckillion | 💎 | The single gem. It is picked because the fact is fun, not only because it is obscure. |

## Whole-dive bearing

| Points | Bearing |
|---|---|
| 0–150 | C-Deck Tourist |
| 151–250 | Oval Regular |
| 251–350 | Stacks Scholar |
| 351–449 | Chime Keeper |
| 450–700 | One in a Buckillion |

## Day and share text

Puzzle 1 is 2026-12-14. The number advances at midnight in America/New_York. Six sets of 7 prompts rotate, so a prompt comes back every 6 days and does not repeat inside that cycle. There are 42 prompts.

```
Buckillion #1
60 pts · 600 m
🐿️🐿️🐿️🐿️🐿️⬛🐿️
Go deeper into Ohio State
https://example.com
```

The emoji row is the only clue about the answers. Copy puts that text on the clipboard and shows Copied ✓. Phones also get the system share sheet.

## Live facts

`data/live.json` records `updatedAsOf`, the Ohio State Heisman winners, the head coach, and the season record. The source is Wikipedia (the Heisman winners list and the current season page). `/api/facts` refreshes that snapshot once a day and serves the last good file when Wikipedia fails validation. A daily GitHub Action commits a new `data/live.json` only when the fetch is valid. Static prompts stay in `scripts/build_content.py`.

Dates are America/New_York calendar dates. Dive 1 is 2026-12-14. Earlier dates can preview dive 1, but a save from that preview is stored under its own date and does not lock December 14.

## Schedule

| Cycle day | Prompt ids |
|---|---|
| 1 | nicknames, eat_drink, heisman, landmarks, songs, big_ten, cabs_routes |
| 2 | football_traditions, residence_halls, famous_alumni, libraries, michigan_week, venues, campus_slang |
| 3 | title_years, colleges, student_orgs, ghost_buildings, inventions, weedout_courses, mascot |
| 4 | presidents, cse_buildings, band_rituals, dining_halls, coaches, mirror_lake, hidden_spots |
| 5 | honorary_idotters, orton_finds, roundball, colors, luck_traditions, varsity_sports, neighborhoods |
| 6 | regional_campuses, student_media, shoe_concerts, cabs_stops, block_sections, register_buildings, hardware |

## Prompts

### Name a nickname students use for an Ohio State place

- id: `nicknames`
- hint: What people say out loud, not the name on the sign.
- answers: 8 (10:2, 15:1, 30:2, 60:1, 85:1, 100:1)
- gem: The House That Harley Built. Chic Harley's crowds in 1919 are why the stadium campaign started. The building is still called the house he built.
- source: https://ohiostatebuckeyes.com

### Name a place to eat or drink on or right next to campus

- id: `eat_drink`
- hint: A dining hall, cafe, bar, truck, or restaurant students actually name. Past or present.
- answers: 16 (10:3, 15:1, 30:4, 60:4, 85:3, 100:1)
- gem: Parker Dairy Store. You can buy a Drumstick there. Ohio State professors helped invent it by coating the cone in chocolate so it would not go soggy.
- source: https://www.wosu.org/news/2018-06-11/youre-not-imagining-it-north-high-street-really-has-changed

### Name an Ohio State Heisman Trophy winner

- id: `heisman`
- hint: The player. Seven Buckeyes have won it, Archie twice.
- answers: 6 (10:3, 30:1, 60:1, 100:1)
- gem: Les Horvath. The first Buckeye Heisman, in 1944. His number 22 is the one the program retired.
- source: https://ohiostatebuckeyes.com

### Name a landmark on the Columbus campus

- id: `landmarks`
- hint: A building, lawn, lake, or stadium a visitor could find on a map.
- answers: 15 (10:4, 30:4, 60:3, 85:3, 100:1)
- gem: 40th Parallel Marker. A stone between University Hall and the Main Library. It marks the line of latitude the campus sits on.
- source: https://library.osu.edu/archives

### Name a song the band or the crowd actually performs

- id: `songs`
- hint: A fight song, the alma mater, or a Skull Session hymn. Not the chant letters by themselves.
- answers: 6 (10:3, 15:1, 60:1, 100:1)
- gem: The Navy Hymn. Eternal Father, Strong to Save. The band plays it at Skull Session, and a lot of people know the tune without the title.
- source: https://tbdbitl.osu.edu

### Name a Big Ten school Ohio State plays

- id: `big_ten`
- hint: A current member, or Chicago, the old Western Conference school that left.
- answers: 18 (10:2, 15:1, 30:5, 60:6, 85:3, 100:1)
- gem: Chicago. A founding Western Conference member. It dropped football in 1939 and left the conference in 1946. The series is ancient history.
- source: https://ohiostatebuckeyes.com

### Name a CABS bus route

- id: `cabs_routes`
- hint: A current Campus Area Bus Service route. The code or the full name works. There are four.
- answers: 4 (10:1, 30:1, 60:1, 100:1)
- gem: Med Center Express. The MC is the one that still rolls after midnight, hauling hospital shifts between Carmack and the medical center.
- source: https://ttm.osu.edu/cabs

### Name an Ohio State football tradition

- id: `football_traditions`
- hint: A game-day ritual, award, or ceremony tied to the football program.
- answers: 15 (10:3, 15:1, 30:5, 60:4, 85:1, 100:1)
- gem: Illibuck Trophy. The prize for beating Illinois was a live turtle until 1927. It has been a wooden replica ever since.
- source: https://ohiostatebuckeyes.com/sports/2018/6/4/football-traditions

### Name an Ohio State residence hall

- id: `residence_halls`
- hint: A hall, tower, or house. North, South, and West Campus clusters all count. A neighborhood name does not.
- answers: 22 (10:3, 30:6, 60:6, 85:6, 100:1)
- gem: Lawrence Tower. It was a Holiday Inn. The university converted the hotel and named it for astronaut Robert Lawrence.
- source: https://housing.osu.edu

### Name a famous Ohio State alum

- id: `famous_alumni`
- hint: Someone who studied here and ended up on the university's prominent-alumni or prize lists. Coaches who only worked here do not count.
- answers: 19 (10:3, 30:5, 60:5, 85:5, 100:1)
- gem: David Huffman. He did his bachelor's and master's at Ohio State. Huffman coding, the compression trick inside zip files, came out of his later doctoral work.
- source: https://library.osu.edu

### Name an Ohio State library

- id: `libraries`
- hint: A University Libraries location on the Columbus campus, including the ones hiding inside other buildings.
- answers: 12 (10:1, 15:1, 30:2, 60:3, 85:4, 100:1)
- gem: Hilandar Research Library. The largest collection of medieval Slavic manuscripts on microform, sitting inside Thompson. A library hiding in the library.
- source: https://library.osu.edu/locations

### Name a Michigan week tradition

- id: `michigan_week`
- hint: Something Buckeyes do because That Team is on the schedule. The lake jump is not an answer here.
- answers: 6 (10:2, 30:2, 60:1, 100:1)
- gem: Blood Battle. Versiti's rivalry blood drive. The two schools compete to donate more during the week. The trophy is a pint.
- source: https://ohiostatebuckeyes.com

### Name a place Buckeye teams play or train

- id: `venues`
- hint: A stadium, arena, field, or pool on campus. The football stadium counts.
- answers: 10 (10:2, 30:3, 60:3, 85:1, 100:1)
- gem: McCorkle Aquatic Pavilion. The pool across from the RPAC. Students can get in free, which is why the people who know it seem personally offended that you don't.
- source: https://ohiostatebuckeyes.com

### Name a piece of campus slang, a local character, or a phrase students actually say

- id: `campus_slang`
- hint: Words and in-jokes. A building's official name belongs on another prompt.
- answers: 9 (10:3, 30:3, 60:1, 85:1, 100:1)
- gem: Afro Duck. A crested mallard at Mirror Lake who became a campus celebrity, complete with a Twitter account.
- source: https://u.osu.edu/uofye

### Name a year of a football national title Ohio State claims

- id: `title_years`
- hint: The season year, not the January date of a playoff game. The university claims nine.
- answers: 9 (10:3, 30:2, 60:2, 85:1, 100:1)
- gem: 1942. Paul Brown's Buckeyes. The first title the university claims, in the middle of the war.
- source: https://ohiostatebuckeyes.com

### Name one of Ohio State's colleges

- id: `colleges`
- hint: A college, not a major. Engineering counts. CSE does not. The Graduate School counts too.
- answers: 16 (10:3, 30:4, 60:4, 85:4, 100:1)
- gem: College of Veterinary Medicine. The vet school sits on the west campus, which is why you mostly meet those students on the bus, in scrubs.
- source: https://www.osu.edu

### Name an Ohio State student organization tied to a campus tradition

- id: `student_orgs`
- hint: A group a student would recognize from a game, a ceremony, or a tour. Not a random club sport.
- answers: 13 (10:2, 30:3, 60:4, 85:3, 100:1)
- gem: Scarlet Mask. A 1919 musical comedy club. Football players in frilly dresses, and James Thurber writing early shows.
- source: https://activities.osu.edu

### Name a campus building with its own ghost story or legend

- id: `ghost_buildings`
- hint: Give the building. The English department's campus-legends list and the well-known tour stops count.
- answers: 14 (10:1, 30:4, 60:5, 85:3, 100:1)
- gem: Bricker Hall. A trustee's ashes sit behind a plaque near the boardroom. The story says his ghost still drinks the punch.
- source: https://english.osu.edu/news/campus-legends-horrors-and-lore

### Name something invented or developed by an Ohio State alum or professor

- id: `inventions`
- hint: A product, vehicle, treat, or algorithm tied to someone who studied or taught here.
- answers: 6 (10:2, 30:2, 60:1, 100:1)
- gem: Huffman coding. David Huffman did his bachelor's and master's here. The algorithm with his name came later, and it is still hiding inside your zip files.
- source: https://library.osu.edu

### Name a first-year course students warn each other about

- id: `weedout_courses`
- hint: A course number in math, physics, chemistry, engineering, or CSE. The number is enough.
- answers: 13 (10:3, 15:1, 30:3, 60:3, 85:2, 100:1)
- gem: Chem 1250. The compressed general chemistry for engineers. One semester, and the people who placed into it still talk about the labs.
- source: https://cse.osu.edu

### Name a mascot Ohio State used or seriously considered

- id: `mascot`
- hint: Brutus counts. So do the animals that lost, and the dog who showed up before there was an official mascot.
- answers: 6 (10:1, 30:1, 60:3, 100:1)
- gem: Chris. A German police dog owned by an assistant cheerleader. He appeared at a basketball game in 1941, decades before Brutus.
- source: https://library.osu.edu

### Name a president of Ohio State

- id: `presidents`
- hint: Numbered presidents and the interim or acting ones all count. Give the person, not the building.
- answers: 21 (10:2, 15:1, 30:3, 60:4, 85:10, 100:1)
- gem: Walter Quincy Scott. The second president. He lasted from 1881 to 1883, the short reign between the two Scotts people mix up.
- source: https://president.osu.edu/about-office/past-presidents

### Name a building a CSE or engineering student practically lives in

- id: `cse_buildings`
- hint: Labs and halls on the engineering side of campus, plus the library that stays open all night.
- answers: 14 (10:3, 30:4, 60:3, 85:3, 100:1)
- gem: Hitchcock Hall. The lobby has a jet engine with the cowling off, so you can see the inside on the way to class.
- source: https://cse.osu.edu

### Name a part of the marching band's pregame

- id: `band_rituals`
- hint: A formation, an entrance, a song, or the person at the top of the i.
- answers: 9 (10:3, 30:3, 60:1, 85:1, 100:1)
- gem: The bow. In 1938 the drum major reached the top of the i a few measures early. Sousaphone player Glen Johnson turned and bowed to fill the time. The crowd roared, and the bow stuck.
- source: https://tbdbitl.osu.edu/marching-band/traditions

### Name an Ohio State dining hall or campus eatery

- id: `dining_halls`
- hint: Student Life dining, not a High Street chain. Say which Traditions you mean.
- answers: 9 (10:2, 30:3, 60:2, 85:1, 100:1)
- gem: Curl Market. Curl Hall opened in 2015 and is named for James Curl, an Air Force pilot and Silver Star recipient.
- source: https://dining.osu.edu

### Name a head coach of Ohio State football

- id: `coaches`
- hint: The person who held the job, any era. Assistants do not count.
- answers: 9 (10:3, 30:2, 60:3, 100:1)
- gem: Francis Schmidt. He said in 1934 that Michigan puts its pants on one leg at a time. His team won 34-0, and the gold pants charm was born.
- source: https://ohiostatebuckeyes.com

### Name something associated with Mirror Lake, other than the jump

- id: `mirror_lake`
- hint: A tradition, a creature, a legend, or a fact about the water.
- answers: 6 (10:1, 30:2, 60:1, 85:1, 100:1)
- gem: Afro Duck. A crested mallard who held court at the lake and got a Twitter account out of it.
- source: https://library.osu.edu

### Name a hidden spot or oddity students tell each other to go see

- id: `hidden_spots`
- hint: A place or an object on campus. Not a restaurant.
- answers: 9 (10:1, 30:2, 60:3, 85:2, 100:1)
- gem: the moon rock. The John Glenn College keeps a moon rock, and Page Hall shows Mercury-era Glenn memorabilia beside it.
- source: https://library.osu.edu

### Name an honorary i-dotter for Script Ohio

- id: `honorary_idotters`
- hint: A non-band member invited to dot the i. Give the person.
- answers: 9 (10:1, 30:5, 60:1, 85:1, 100:1)
- gem: Anthony Violi. A 100-year-old alumnus who dotted the i in 2018.
- source: https://tbdbitl.osu.edu/marching-band/traditions

### Name something you can find in or on Orton Hall

- id: `orton_finds`
- hint: An object, a material, or a feature of the building. The building itself is not the answer.
- answers: 8 (10:2, 30:3, 60:1, 85:1, 100:1)
- gem: the secret desk. A desk tucked into the Orton library. The Lantern wrote it up in 2019, and people still go looking.
- source: https://library.osu.edu

### Name an Ohio State basketball great, or the year of the men's title

- id: `roundball`
- hint: A player, a famous player who later coached, or the championship year.
- answers: 5 (10:2, 30:2, 100:1)
- gem: 1960. The only men's basketball national championship. Lucas and Havlicek were on the floor.
- source: https://ohiostatebuckeyes.com

### Name one of Ohio State's school colors, or the pair they almost picked

- id: `colors`
- hint: A color, both colors, or the combination a student committee dropped in 1878.
- answers: 4 (10:2, 15:1, 100:1)
- gem: Orange and black. The first pick in 1878 was Princeton's orange and black. Scarlet and gray was the second choice, and a committee member said the new colors signified nothing.
- source: https://library.osu.edu

### Name a campus luck tradition that has nothing to do with football

- id: `luck_traditions`
- hint: A superstition, a walk, a statue, or a bell. Game-day rituals belong on another prompt.
- answers: 7 (10:1, 30:3, 60:1, 85:1, 100:1)
- gem: Hayes Hall whispering arch. The proposal spot. You speak into one side of the arch and the person on the other side hears it.
- source: https://library.osu.edu

### Name an Ohio State varsity sport other than football

- id: `varsity_sports`
- hint: A team the athletic department fields. Club sports do not count.
- answers: 15 (10:1, 30:5, 60:5, 85:3, 100:1)
- gem: Fencing. They share the Covelli Center with gymnastics, volleyball, and wrestling, and the program has an NCAA team title.
- source: https://ohiostatebuckeyes.com

### Name a neighborhood students mean when they talk about living near campus

- id: `neighborhoods`
- hint: A Columbus neighborhood, not a residence hall.
- answers: 9 (10:1, 30:3, 60:3, 85:1, 100:1)
- gem: Weinland Park. Just north of campus, past Lane. A lot of students live there a year before they learn the name.
- source: https://www.wosu.org

### Name a regional Ohio State campus

- id: `regional_campuses`
- hint: One of the five campuses outside Columbus. The college name or the city both work.
- answers: 5 (10:1, 30:3, 100:1)
- gem: Wooster. The Wooster campus is ATI, the Agricultural Technical Institute, out with the farms.
- source: https://www.osu.edu

### Name a student paper, yearbook, station, or magazine

- id: `student_media`
- hint: Something students publish or broadcast. The professional public-media station counts too.
- answers: 7 (10:1, 30:2, 60:2, 85:1, 100:1)
- gem: The Sundial. A student humor magazine founded in 1911, one of the older ones still around.
- source: https://www.thelantern.com

### Name an act that has played Ohio Stadium

- id: `shoe_concerts`
- hint: A concert, not a football opponent. The list is the one the stadium's own history names.
- answers: 6 (10:2, 30:2, 60:1, 100:1)
- gem: Pink Floyd. On the short list of bands that have played the stadium. The argument afterward is which tour.
- source: https://ohiostatebuckeyes.com

### Name a stop on a current CABS route

- id: `cabs_stops`
- hint: A stop printed on the campus bus list. A route code belongs on the route prompt.
- answers: 19 (10:3, 30:5, 60:5, 85:5, 100:1)
- gem: Fred Taylor Drive. Campus Loop South turns around where Fred Taylor Drive meets Irving Schottenstein Drive.
- source: https://ttm.osu.edu/cabs-bus-stop-list

### Name a Block O section or its sport sibling

- id: `block_sections`
- hint: The football section or one of the spin-off student sections.
- answers: 5 (10:1, 30:1, 60:1, 85:1, 100:1)
- gem: Connor's Crew. The men's soccer student section. Most football fans never learn the name.
- source: https://blocko.org

### Name a campus building on the National Register of Historic Places

- id: `register_buildings`
- hint: There are four. Hayes Hall is the oldest one still standing.
- answers: 4 (10:2, 30:1, 100:1)
- gem: Hale Hall. It was the first Ohio Union, and the first student union at a state university. The current name honors a later chapter.
- source: https://library.osu.edu

### Name an Ohio State player who won the Lombardi or the Maxwell

- id: `hardware`
- hint: Lombardi is the lineman trophy. Maxwell is a player-of-the-year trophy. Either list counts.
- answers: 10 (10:4, 30:3, 60:2, 100:1)
- gem: Jim Stillwagon. 1970. The first Buckeye to win the Lombardi, in a national-title season.
- source: https://ohiostatebuckeyes.com
