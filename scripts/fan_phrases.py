"""Nicknames a Buckeye would type that do not repeat the official name.

`attach_aliases` stores those on the answer. Phrases the matcher can already
derive (the name, "the …", "i think …") are dropped. Short aliases have to be
on SHORT_OK. Edit distance never runs on this list.
"""

from __future__ import annotations

import re
import unicodedata

# prompt id + canonical name -> extra phrasings fans actually use.
OVERRIDES: dict[tuple[str, str], list[str]] = {
    ("nicknames", "The Shoe"): ["the shoe", "shoe", "horseshoe", "the horseshoe", "at the shoe"],
    ("nicknames", "The Oval"): ["the oval", "oval", "on the oval", "oval lawn", "hanging out on the oval"],
    ("nicknames", "The Horseshoe"): ["horseshoe", "the horseshoe", "the shoe horseshoe", "horseshoe stadium", "in the horseshoe"],
    ("nicknames", "The Schott"): ["the schott", "schott", "schottenstein", "at the schott", "the schott center"],
    ("nicknames", "Oval Beach"): ["oval beach", "the oval beach", "beach on the oval", "oval tanning", "tanning on the oval"],
    ("nicknames", "The NutHouse"): ["nuthouse", "the nuthouse", "nut house", "buckeye nuthouse", "the nut house"],
    ("nicknames", "C-Deck"): ["c deck", "c-deck", "cdeck", "on c deck", "the c deck"],
    ("nicknames", "The House That Harley Built"): ["house that harley built", "harley built", "the house harley built", "chic harleys house", "house harley built"],
    ("eat_drink", "Buckeye Donuts"): ["buckeye donuts", "buckeye donut", "bds", "bd's", "donuts on high"],
    ("eat_drink", "Traditions at Scott"): ["traditions at scott", "scott traditions", "traditions scott", "scott dining", "eat at scott"],
    ("eat_drink", "Raising Cane's"): ["raising canes", "canes", "cane's", "raising cane's", "canes on high"],
    ("eat_drink", "Sloopy's Diner"): ["sloopys", "sloopy's", "sloopys diner", "sloopy's diner", "eat at sloopys"],
    ("eat_drink", "Woody's Tavern"): ["woodys", "woody's", "woodys tavern", "woody's tavern", "a beer at woodys"],
    ("eat_drink", "Marketplace on Neil"): ["marketplace on neil", "neil marketplace", "the marketplace", "marketplace neil", "eat at the marketplace"],
    ("eat_drink", "Out-R-Inn"): ["out r inn", "the out r inn", "outrinn", "out-r-inn", "drinks at the out r inn"],
    ("eat_drink", "Union Market"): ["union market", "the union market", "market in the union", "ohio union market", "eat at union market"],
    ("eat_drink", "Oxley's by the Numbers"): ["oxleys", "oxley's", "oxleys by the numbers", "the numbers", "eat at oxleys"],
    ("eat_drink", "Curl Market"): ["curl market", "curl", "curl hall", "eat at curl", "curl dining"],
    ("eat_drink", "Mirror Lake Eatery"): ["mirror lake eatery", "the eatery", "mirror lake dining", "eatery by the lake", "eat at mirror lake"],
    ("eat_drink", "Varsity Club"): ["varsity club", "the varsity club", "varsity", "high street varsity", "drinks at varsity club"],
    ("eat_drink", "Espress-OH"): ["espress oh", "espress-oh", "espresso h", "espress o h", "coffee at espress oh"],
    ("eat_drink", "Dos Hermanos"): ["dos hermanos", "dos hermanos taco", "the taco truck", "hermanos tacos", "tacos at dos hermanos"],
    ("eat_drink", "Moy's"): ["moys", "moy's", "moys chinese", "eat at moys", "high street moys"],
    ("eat_drink", "Parker Dairy Store"): ["parker dairy", "the dairy store", "parker dairy store", "drumstick at the dairy", "dairy store"],
    ("heisman", "Jeremiah Smith"): ["jeremiah smith", "jeremiah", "j smith", "j. smith", "jeremiah smith heisman"],
    ("heisman", "Archie Griffin"): ["archie griffin", "archie", "griffin", "archie two heismans", "two time archie"],
    ("heisman", "Eddie George"): ["eddie george", "eddie", "george", "eddie george heisman", "number 27 eddie"],
    ("heisman", "Troy Smith"): ["troy smith", "troy", "troy smith heisman", "t smith", "troy smith 2006"],
    ("heisman", "Howard Cassady"): ["howard cassady", "hopalong", "hopalong cassady", "cassady", "hop cassady"],
    ("heisman", "Vic Janowicz"): ["vic janowicz", "janowicz", "vic", "janowicz heisman", "1950 heisman vic"],
    ("heisman", "Les Horvath"): ["les horvath", "horvath", "les", "first heisman les", "1944 horvath"],
    ("landmarks", "Ohio Stadium"): ["ohio stadium", "the stadium", "stadium", "football stadium", "the big stadium"],
    ("landmarks", "The Oval"): ["the oval", "oval", "on the oval", "oval lawn", "center of campus oval"],
    ("landmarks", "Ohio Union"): ["ohio union", "the union", "the union building", "student union", "at the union"],
    ("landmarks", "Thompson Library"): ["thompson library", "thompson", "main library", "the main library", "thompson lib"],
    ("landmarks", "Mirror Lake"): ["mirror lake", "the lake", "the mirror lake", "lake on campus", "by mirror lake"],
    ("landmarks", "RPAC"): ["rpac", "the rpac", "rec center", "recreation center", "the gym rpac"],
    ("landmarks", "Orton Hall"): ["orton hall", "orton", "orton geology", "the orton building", "orton on the oval"],
    ("landmarks", "Wexner Center"): ["wexner center", "the wex", "wex", "wexner", "the wexner"],
    ("landmarks", "Hayes Hall"): ["hayes hall", "hayes", "the hayes building", "old hayes hall", "hayes on the oval"],
    ("landmarks", "St. John Arena"): ["st john arena", "saint john arena", "st john", "saint john", "the old arena"],
    ("landmarks", "Browning Amphitheater"): ["browning", "browning amphitheater", "browning amphitheatre", "the amphitheater", "browning by the lake"],
    ("landmarks", "Chadwick Arboretum"): ["chadwick", "the arboretum", "chadwick arboretum", "the arb", "arboretum"],
    ("landmarks", "Jack Nicklaus Museum"): ["nicklaus museum", "jack nicklaus museum", "the nicklaus museum", "golf museum", "nicklaus hall museum"],
    ("landmarks", "Hale Hall"): ["hale hall", "hale", "old ohio union", "the old union", "first union hale"],
    ("landmarks", "40th Parallel Marker"): ["40th parallel", "the 40th parallel", "parallel marker", "40th parallel marker", "latitude marker"],
    ("songs", "Carmen Ohio"): ["carmen ohio", "carmen", "the alma mater", "alma mater", "sing carmen"],
    ("songs", "Across the Field"): ["across the field", "fight song", "the fight song", "across the field fight song", "band fight song"],
    ("songs", "Hang On Sloopy"): ["hang on sloopy", "sloopy", "hang on sloopy song", "sloopy at skull session", "the sloopy song"],
    ("songs", "Buckeye Battle Cry"): ["buckeye battle cry", "battle cry", "the battle cry", "battle cry song", "sing the battle cry"],
    ("songs", "Le Regiment de Sambre et Meuse"): ["le regiment", "sambre et meuse", "script ohio song", "the script ohio song", "le regiment song"],
    ("songs", "The Navy Hymn"): ["navy hymn", "the navy hymn", "eternal father", "eternal father strong to save", "skull session hymn"],
    ("big_ten", "Michigan"): ["michigan", "ttun", "that team up north", "the team up north", "beat michigan week", "um", "michigan wolverines"],
    ("big_ten", "Penn State"): ["penn state", "psu", "penn st", "pennsylvania state", "happy valley"],
    ("big_ten", "Michigan State"): ["michigan state", "msu", "sparty", "michigan state spartans"],
    ("big_ten", "Wisconsin"): ["wisconsin", "wisco", "the badgers", "wisconsin badgers", "mad town"],
    ("big_ten", "USC"): ["usc", "southern cal", "southern california", "sc", "the trojans"],
    ("big_ten", "Oregon"): ["oregon", "the ducks", "oregon ducks", "eugene", "oregon team"],
    ("big_ten", "Iowa"): ["iowa", "the hawkeyes", "iowa hawkeyes", "hawkeyes", "iowa city"],
    ("big_ten", "Indiana"): ["indiana", "iu", "the hoosiers", "indiana hoosiers", "hoosiers"],
    ("big_ten", "Nebraska"): ["nebraska", "the huskers", "huskers", "nebraska cornhuskers", "lincoln nebraska"],
    ("big_ten", "UCLA"): ["ucla", "the bruins", "ucla bruins", "westwood", "u c l a"],
    ("big_ten", "Washington"): ["washington", "uw", "the huskies", "washington huskies", "udub"],
    ("big_ten", "Minnesota"): ["minnesota", "the gophers", "gophers", "minnesota gophers", "minny"],
    ("big_ten", "Purdue"): ["purdue", "the boilermakers", "boilers", "purdue boilermakers", "west lafayette"],
    ("big_ten", "Illinois"): ["illinois", "the illini", "illini", "illinois fighting illini", "champaign"],
    ("big_ten", "Rutgers"): ["rutgers", "the scarlet knights", "scarlet knights", "rutgers knights", "new jersey rutgers"],
    ("big_ten", "Maryland"): ["maryland", "the terps", "terps", "maryland terrapins", "umd"],
    ("big_ten", "Northwestern"): ["northwestern", "the wildcats", "nu wildcats", "northwestern wildcats", "evanston"],
    ("big_ten", "Chicago"): ["chicago", "university of chicago", "the maroons", "chicago maroons", "old chicago school"],
    ("cabs_routes", "Campus Connector"): ["campus connector", "cc", "the connector", "connector bus", "the cc"],
    ("cabs_routes", "Campus Loop South"): ["campus loop south", "cls", "south loop", "campus loop", "the cls"],
    ("cabs_routes", "East Residential"): ["east residential", "er", "the er", "east res", "er bus"],
    ("cabs_routes", "Med Center Express"): ["med center express", "mc", "medical center express", "med center", "the mc bus"],
    ("football_traditions", "Script Ohio"): ["script ohio", "dot the i", "dotting the i", "script", "i dot"],
    ("football_traditions", "Skull Session"): ["skull session", "the skull session", "friday skull session", "skull sessions", "going to skull session"],
    ("football_traditions", "Gold Pants"): ["gold pants", "the gold pants", "gold pants charm", "pants charm", "gold pant"],
    ("football_traditions", "Crossing out the M"): [
        "cross out ms",
        "crossing out the ms",
        "cross out the m's",
        "x out the m",
        "letter m",
        "sharpie the m",
        "black out the m",
        "tape the m",
        "red tape on the m",
    ],
    ("football_traditions", "Carmen Ohio"): ["carmen ohio", "carmen", "sing carmen", "alma mater", "carmen after the game"],
    ("football_traditions", "Buckeye Grove"): ["buckeye grove", "the grove", "captains grove", "buckeye tree grove", "trees for captains"],
    ("football_traditions", "Buckeye Leaves"): ["buckeye leaves", "helmet stickers", "buckeye leaf", "leaf stickers", "stickers on the helmet"],
    ("football_traditions", "Hang On Sloopy"): ["hang on sloopy", "sloopy", "sloopy in the fourth", "play sloopy", "the sloopy chant"],
    ("football_traditions", "Victory Bell"): ["victory bell", "the victory bell", "ring the victory bell", "bell after a win", "stadium victory bell"],
    ("football_traditions", "Tunnel of Pride"): ["tunnel of pride", "run out the tunnel", "pride tunnel", "player tunnel"],
    ("football_traditions", "Senior Tackle"): ["senior tackle", "the senior tackle", "seniors tackle", "last tackle tradition", "senior day tackle"],
    ("football_traditions", "Ramp Entrance"): ["ramp entrance", "the ramp", "band ramp", "coming up the ramp", "ramp into the shoe"],
    ("football_traditions", "Card stunts"): ["card stunts", "card stunt", "the card section", "stadium cards", "flash cards"],
    ("football_traditions", "Captain's Breakfast"): ["captains breakfast", "captain's breakfast", "the captains breakfast", "senior captains breakfast", "breakfast for captains"],
    ("football_traditions", "Illibuck Trophy"): ["illibuck", "the illibuck", "illibuck trophy", "the turtle", "illinois turtle trophy"],
    ("residence_halls", "Lincoln Tower"): ["lincoln tower", "lincoln", "the lincoln tower", "north campus lincoln", "linc tower"],
    ("residence_halls", "Morrill Tower"): ["morrill tower", "morrill", "the morrill tower", "morrill north", "morrill towers"],
    ("residence_halls", "Taylor Tower"): ["taylor tower", "taylor", "the taylor tower", "taylor north", "taylor dorm"],
    ("residence_halls", "Park-Stradley"): ["park stradley", "park-stradley", "stradley", "p s hall"],
    ("residence_halls", "Smith-Steeb"): ["smith steeb", "smith-steeb", "steeb", "smith and steeb", "south campus steeb"],
    ("residence_halls", "Jones Tower"): ["jones tower", "jones", "the jones tower", "jones dorm", "jones on south"],
    ("residence_halls", "Scott House"): ["scott house", "scott", "the scott house", "scott dorm", "live in scott"],
    ("residence_halls", "Blackburn House"): ["blackburn", "blackburn house", "the blackburn", "blackburn dorm", "south blackburn"],
    ("residence_halls", "Houston House"): ["houston house", "houston", "the houston", "houston dorm", "live in houston"],
    ("residence_halls", "Drackett Tower"): ["drackett", "drackett tower", "the drackett", "drackett dorm", "north drackett"],
    ("residence_halls", "Morrison Tower"): ["morrison tower", "morrison", "the morrison", "morrison dorm", "north morrison"],
    ("residence_halls", "Mack Hall"): ["mack hall", "mack", "the mack", "mack dorm", "old mack hall"],
    ("residence_halls", "Baker Hall"): ["baker hall", "baker", "baker east", "baker west", "baker dorm"],
    ("residence_halls", "Siebert Hall"): ["siebert", "siebert hall", "the siebert", "siebert dorm", "west siebert"],
    ("residence_halls", "Torres House"): ["torres", "torres house", "the torres", "torres dorm", "live in torres"],
    ("residence_halls", "Canfield Hall"): ["canfield", "canfield hall", "the canfield", "canfield dorm", "south canfield"],
    ("residence_halls", "Barrett House"): ["barrett", "barrett house", "the barrett", "barrett dorm", "live in barrett"],
    ("residence_halls", "Nosker House"): ["nosker", "nosker house", "the nosker", "nosker dorm", "nosker hall"],
    ("residence_halls", "Raney House"): ["raney", "raney house", "the raney", "raney dorm", "live in raney"],
    ("residence_halls", "Worthington Building"): ["worthington", "worthington building", "the worthington", "worthington dorm", "worthington hall"],
    ("residence_halls", "Paterson Hall"): ["paterson", "paterson hall", "the paterson", "paterson dorm", "west paterson"],
    ("residence_halls", "Lawrence Tower"): ["lawrence tower", "lawrence", "the lawrence", "old holiday inn", "lawrence dorm"],
    ("famous_alumni", "Jesse Owens"): ["jesse owens", "owens", "jesse", "olympic jesse owens", "track star owens"],
    ("famous_alumni", "Jack Nicklaus"): ["jack nicklaus", "nicklaus", "the golden bear", "golden bear", "nicklaus golf"],
    ("famous_alumni", "Kirk Herbstreit"): ["kirk herbstreit", "herbstreit", "herbie", "lee corso herbstreit", "herbstreit gameday"],
    ("famous_alumni", "Patricia Heaton"): ["patricia heaton", "heaton", "everybody loves raymond heaton", "patricia heaton actress", "heaton from raymond"],
    ("famous_alumni", "R. L. Stine"): ["r l stine", "rl stine", "stine", "goosebumps", "goosebumps author"],
    ("famous_alumni", "John Kasich"): ["john kasich", "kasich", "governor kasich", "kasich governor", "ohio governor kasich"],
    ("famous_alumni", "JD Vance"): ["jd vance", "j d vance", "vance", "hillbilly elegy", "senator vance"],
    ("famous_alumni", "Archie Griffin"): ["archie griffin", "archie", "griffin the alum", "two time heisman archie", "archie griffin alum"],
    ("famous_alumni", "Roy Lichtenstein"): ["roy lichtenstein", "lichtenstein", "pop art lichtenstein", "lichtenstein artist", "comic artist lichtenstein"],
    ("famous_alumni", "Tyler Joseph"): ["tyler joseph", "twenty one pilots", "twenty øne piløts", "tøp", "tyler from twenty one pilots"],
    ("famous_alumni", "Larry Sanger"): ["larry sanger", "sanger", "wikipedia sanger", "cofounder of wikipedia", "sanger wikipedia"],
    ("famous_alumni", "Jack Buck"): ["jack buck", "buck the announcer", "cardinals announcer jack buck", "broadcaster jack buck", "jack buck alum"],
    ("famous_alumni", "Jim Jinkins"): ["jim jinkins", "jinkins", "doug", "doug funnie", "creator of doug"],
    ("famous_alumni", "Roy Plunkett"): ["roy plunkett", "plunkett", "teflon inventor", "plunkett teflon", "inventor plunkett"],
    ("famous_alumni", "Charles Kettering"): ["charles kettering", "kettering", "boss ket", "kettering inventor", "charles f kettering"],
    ("famous_alumni", "Mary Oliver"): ["mary oliver", "oliver the poet", "poet mary oliver", "mary oliver poetry", "wild geese mary oliver"],
    ("famous_alumni", "Paul Flory"): ["paul flory", "flory", "nobel flory", "chemist paul flory", "flory nobel"],
    ("famous_alumni", "Melvin De Groote"): ["melvin de groote", "de groote", "degroote", "de groote inventor", "melvin degroote"],
    ("famous_alumni", "David Huffman"): ["david huffman", "huffman", "huffman coding guy", "david a huffman", "compression huffman"],
    ("libraries", "Thompson Library"): ["thompson library", "thompson", "main library", "the main library", "thompson lib"],
    ("libraries", "18th Avenue Library"): ["18th avenue library", "18th ave library", "sel", "science and engineering library", "eighteenth avenue library"],
    ("libraries", "Billy Ireland Cartoon Library"): ["billy ireland", "cartoon library", "biclm", "the cartoon library", "billy ireland library"],
    ("libraries", "Geology Library"): ["geology library", "orton library", "orton hall library", "the geology library", "library in orton"],
    ("libraries", "Health Sciences Library"): ["health sciences library", "health sciences", "prior hall", "the medical library", "prior health library"],
    ("libraries", "Moritz Law Library"): ["law library", "moritz law library", "the law library", "drinko", "moritz library"],
    ("libraries", "Architecture Library"): ["architecture library", "knowlton library", "the architecture library", "knowlton lib", "design library"],
    ("libraries", "Fine Arts Library"): ["fine arts library", "the fine arts library", "art library", "fine arts lib", "library for art"],
    ("libraries", "Music and Dance Library"): ["music library", "music and dance library", "the music library", "dance library", "18th ave music library"],
    ("libraries", "Veterinary Medicine Library"): ["vet med library", "veterinary medicine library", "the vet library", "vet library", "library at vet med"],
    ("libraries", "FAES Library"): ["faes library", "agriculture library", "ag library", "food ag library", "faes lib"],
    ("libraries", "Hilandar Research Library"): ["hilandar", "hilandar library", "hilandar research library", "slavic library", "the hilandar"],
    ("michigan_week", "Crossing out the M"): [
        "cross out ms",
        "crossing out the ms",
        "cross out the m's",
        "x out the m",
        "letter m",
        "crossing out ms",
        "sharpie the ms",
        "tape over the m",
        "black out the ms",
    ],
    ("michigan_week", "Gold Pants"): ["gold pants", "the gold pants", "gold pants charm", "pants for beating michigan", "gold pant"],
    ("michigan_week", "Scarlet Letter Saturday"): ["scarlet letter saturday", "wear scarlet", "scarlet saturday", "all scarlet saturday", "scarlet out"],
    ("michigan_week", "Rivalry Run"): ["rivalry run", "the rivalry run", "rivalry 5k", "the 5k", "michigan week run"],
    ("michigan_week", "Tunnel of Pride"): ["tunnel of pride", "pride tunnel", "run through the tunnel", "michigan week tunnel"],
    ("michigan_week", "Blood Battle"): ["blood battle", "the blood battle", "blood drive", "rivalry blood drive", "versiti blood battle"],
    ("venues", "Ohio Stadium"): ["ohio stadium", "the shoe", "the horseshoe", "football stadium", "at the shoe"],
    ("venues", "Schottenstein Center"): ["schottenstein center", "the schott", "schott", "value city arena", "at the schott"],
    ("venues", "St. John Arena"): ["st john arena", "saint john", "st john", "old basketball arena", "saint john arena"],
    ("venues", "RPAC"): ["rpac", "the rpac", "rec center", "the gym", "recreation and physical activity center"],
    ("venues", "Jesse Owens Memorial Stadium"): ["jesse owens stadium", "jesse owens memorial stadium", "track stadium", "owens stadium", "the track stadium"],
    ("venues", "Covelli Center"): ["covelli", "the covelli", "covelli center", "volleyball arena", "at the covelli"],
    ("venues", "Bill Davis Stadium"): ["bill davis stadium", "bill davis", "baseball stadium", "the baseball field", "davis stadium"],
    ("venues", "Woody Hayes Athletic Center"): ["woody hayes athletic center", "whac", "the woody", "woody facility", "practice facility"],
    ("venues", "Ohio State Golf Club"): ["scarlet course", "the scarlet course", "ohio state golf club", "golf course", "the scarlet"],
    ("venues", "McCorkle Aquatic Pavilion"): ["mccorkle", "the aquatic pavilion", "mccorkle pool", "the pool", "aquatic pavilion"],
    ("campus_slang", "BuckID"): ["buckid", "buck id", "my buckid", "student id", "the buck id"],
    ("campus_slang", "O-H-I-O"): ["o h i o", "ohio chant", "oh-io", "the ohio chant", "spell ohio"],
    ("campus_slang", "Go Bucks"): ["go bucks", "bucks", "go buck", "lets go bucks", "yeah go bucks"],
    ("campus_slang", "Oval Beach"): ["oval beach", "the oval beach", "tanning on the oval", "beach", "oval tanning"],
    ("campus_slang", "34 Chitt"): ["34 chitt", "34 chittenden", "thirty four chitt", "chitt house", "the 34 chitt"],
    ("campus_slang", "TBDBITL"): ["tbdbitl", "best damn band", "the best damn band in the land", "the band", "damn band"],
    ("campus_slang", "the Lantern"): ["the lantern", "lantern", "student paper", "the lantern paper", "read the lantern"],
    ("campus_slang", "Buckeye Nuthouse"): ["buckeye nuthouse", "nuthouse", "the nut house", "nut house", "student section nuthouse"],
    ("campus_slang", "Afro Duck"): ["afro duck", "the afro duck", "mirror lake duck", "the duck", "crested duck"],
    ("title_years", "2014"): ["2014", "twenty fourteen", "2014 season", "the 2014 title", "cardale year"],
    ("title_years", "2024"): ["2024", "twenty twenty four", "the 2024 title", "last title 2024"],
    ("title_years", "2002"): ["2002", "twenty oh two", "the 2002 title", "tressel 2002", "2002 national title"],
    ("title_years", "1968"): ["1968", "nineteen sixty eight", "the 1968 title", "68 title", "woody 1968"],
    ("title_years", "1970"): ["1970", "nineteen seventy", "the 1970 title", "70 title", "woody 1970"],
    ("title_years", "1954"): ["1954", "nineteen fifty four", "the 1954 title", "54 title", "woody 1954"],
    ("title_years", "1957"): ["1957", "nineteen fifty seven", "the 1957 title", "57 title", "woody 1957"],
    ("title_years", "1961"): ["1961", "nineteen sixty one", "the 1961 title", "61 title", "woody 1961"],
    ("title_years", "1942"): ["1942", "nineteen forty two", "the 1942 title", "paul brown year", "42 title"],
    ("colleges", "College of Engineering"): ["engineering", "college of engineering", "the engineering college", "osu engineering", "engineers"],
    ("colleges", "College of Arts and Sciences"): ["arts and sciences", "asc", "arts & sciences", "college of arts and sciences", "the asc"],
    ("colleges", "Fisher College of Business"): ["fisher", "college of business", "business school", "fisher college", "the business school"],
    ("colleges", "College of Medicine"): ["medicine", "med school", "college of medicine", "the med school", "osu med"],
    ("colleges", "College of Nursing"): ["nursing", "college of nursing", "the nursing school", "nursing college", "osu nursing"],
    ("colleges", "College of Food, Agricultural, and Environmental Sciences"): ["faes", "college of ag", "agriculture", "ag school", "food ag and environmental"],
    ("colleges", "John Glenn College of Public Affairs"): ["glenn college", "public affairs", "john glenn college", "glenn school", "public policy glenn"],
    ("colleges", "Moritz College of Law"): ["moritz", "law school", "college of law", "moritz law", "the law school"],
    ("colleges", "College of Education and Human Ecology"): ["ehe", "college of education", "education", "human ecology", "the ehe"],
    ("colleges", "College of Pharmacy"): ["pharmacy", "college of pharmacy", "the pharmacy school", "pharm school", "osu pharmacy"],
    ("colleges", "College of Public Health"): ["public health", "college of public health", "the public health college", "cph", "osu public health"],
    ("colleges", "College of Dentistry"): ["dentistry", "college of dentistry", "dental school", "the dental school", "osu dentistry"],
    ("colleges", "College of Social Work"): ["social work", "college of social work", "the social work college", "social work school", "osu social work"],
    ("colleges", "Graduate School"): ["graduate school", "the graduate school", "grad school", "the grad school", "osu graduate school"],
    ("colleges", "College of Optometry"): ["optometry", "college of optometry", "the optometry school", "eye school", "osu optometry"],
    ("colleges", "College of Veterinary Medicine"): ["vet med", "veterinary medicine", "cvm", "the vet school", "college of veterinary medicine"],
    ("student_orgs", "Block O"): ["block o", "block-o", "the block o", "student section block o", "blocko"],
    ("student_orgs", "TBDBITL"): ["tbdbitl", "the marching band", "ohio state marching band", "the band", "best damn band"],
    ("student_orgs", "Ohio Staters"): ["ohio staters", "ohio staters inc", "staters", "osi", "the ohio staters"],
    ("student_orgs", "Undergraduate Student Government"): ["usg", "undergraduate student government", "student government", "the usg", "undergrad student gov"],
    ("student_orgs", "OUAB"): ["ouab", "ohio union activities board", "activities board", "the ouab", "union activities board"],
    ("student_orgs", "Alpha Phi Omega"): ["alpha phi omega", "apo", "the apo", "service fraternity apo", "alpha phi o"],
    ("student_orgs", "Men's Glee Club"): ["glee club", "the glee club", "mens glee club", "men's glee", "ohio state glee club"],
    ("student_orgs", "the NutHouse"): ["nuthouse", "the nuthouse", "nut house", "student section nuthouse", "the nut house"],
    ("student_orgs", "Buckeye Sluggers"): ["buckeye sluggers", "the sluggers", "baseball student section", "sluggers", "sluggers section"],
    ("student_orgs", "Bucket and Dipper"): ["bucket and dipper", "bucket & dipper", "the bucket", "bucket honorary", "dipper"],
    ("student_orgs", "Sphinx"): ["sphinx", "sphinx senior honorary", "the sphinx", "sphinx honorary", "senior sphinx"],
    ("student_orgs", "Romophos"): ["romophos", "the romophos", "romophos honorary", "junior honorary romophos", "romophos society"],
    ("student_orgs", "Scarlet Mask"): ["scarlet mask", "scarlet mask club", "the scarlet mask", "comedy club scarlet mask", "thurber scarlet mask"],
    ("ghost_buildings", "Orton Hall"): ["orton hall", "orton", "haunted orton", "orton ghost", "the orton building"],
    ("ghost_buildings", "Ohio Union"): ["ohio union", "the union", "haunted union", "union ghost", "the student union"],
    ("ghost_buildings", "Thompson Library"): ["thompson", "thompson library", "haunted thompson", "library ghost", "main library ghost"],
    ("ghost_buildings", "Hayes Hall"): ["hayes hall", "hayes", "whispering hayes", "haunted hayes", "the hayes building"],
    ("ghost_buildings", "Pomerene Hall"): ["pomerene", "pomerene hall", "haunted pomerene", "the pomerene", "pomerene ghost"],
    ("ghost_buildings", "Denney Hall"): ["denney", "denney hall", "haunted denney", "the denney", "english denney"],
    ("ghost_buildings", "Derby Hall"): ["derby", "derby hall", "haunted derby", "the derby", "derby ghost"],
    ("ghost_buildings", "Hopkins Hall"): ["hopkins", "hopkins hall", "haunted hopkins", "the hopkins", "art hopkins"],
    ("ghost_buildings", "Oxley Hall"): ["oxley", "oxley hall", "haunted oxley", "the oxley", "oxley ghost"],
    ("ghost_buildings", "Morrill Tower"): ["morrill", "morrill tower", "haunted morrill", "the morrill tower", "morrill ghost"],
    ("ghost_buildings", "Mendenhall Laboratory"): ["mendenhall", "mendenhall lab", "mendenhall laboratory", "haunted mendenhall", "the mendenhall"],
    ("ghost_buildings", "Mack Hall"): ["mack", "mack hall", "haunted mack", "the mack", "mack ghost"],
    ("ghost_buildings", "Rhodes Hall"): ["rhodes", "rhodes hall", "haunted rhodes", "the rhodes", "rhodes ghost"],
    ("ghost_buildings", "Bricker Hall"): ["bricker", "bricker hall", "the bricker", "trustee ghost", "bricker ghost"],
    ("inventions", "Teflon"): ["teflon", "the teflon", "nonstick coating", "plunkett teflon", "invented teflon"],
    ("inventions", "Windex"): ["windex", "the windex", "glass cleaner", "invented windex", "blue glass cleaner"],
    ("inventions", "the Jeep"): ["the jeep", "jeep", "a jeep", "the military jeep", "invented the jeep"],
    ("inventions", "the Drumstick"): ["drumstick", "the drumstick", "ice cream drumstick", "the ice cream cone", "chocolate drumstick"],
    ("inventions", "Buckeye Bullet"): ["buckeye bullet", "the buckeye bullet", "electric car bullet", "land speed buckeye", "bullet car"],
    ("inventions", "Huffman coding"): ["huffman coding", "huffman code", "huffman", "the compression algorithm", "huffman algorithm"],
    ("weedout_courses", "Math 1151"): ["math 1151", "1151", "calc 1", "calculus 1151", "the calc class"],
    ("weedout_courses", "Math 1172"): ["math 1172", "1172", "calc 2", "engineering calc", "1172 calc"],
    ("weedout_courses", "Physics 1250"): ["physics 1250", "1250", "physics 1", "mechanics 1250", "the physics weedout"],
    ("weedout_courses", "ENGR 1181"): ["engr 1181", "engineering 1181", "1181", "fundamentals of engineering", "the 1181"],
    ("weedout_courses", "Chem 1210"): ["chem 1210", "chemistry 1210", "1210", "gen chem", "general chemistry 1210"],
    ("weedout_courses", "Physics 1251"): ["physics 1251", "1251", "physics 2", "e and m 1251", "the second physics"],
    ("weedout_courses", "CSE 2221"): ["cse 2221", "software 1", "software i", "2221", "the java class"],
    ("weedout_courses", "Chem 1220"): ["chem 1220", "chemistry 1220", "1220", "gen chem 2", "second chemistry"],
    ("weedout_courses", "CSE 2231"): ["cse 2231", "software 2", "software ii", "2231", "software sequence 2"],
    ("weedout_courses", "CSE 2321"): ["cse 2321", "foundations 1", "foundations i", "2321", "discrete math cse"],
    ("weedout_courses", "CSE 2421"): ["cse 2421", "systems 1", "systems i", "2421", "the c class"],
    ("weedout_courses", "CSE 2331"): ["cse 2331", "foundations 2", "foundations ii", "2331", "foundations sequence"],
    ("weedout_courses", "Chem 1250"): ["chem 1250", "chemistry 1250", "1250 chem", "the compressed chem", "engineering chemistry"],
    ("mascot", "Brutus"): ["brutus", "brutus buckeye", "the buckeye mascot", "brutus the buckeye", "our mascot brutus"],
    ("mascot", "a buck"): ["a buck", "a deer", "buck deer", "a buck deer", "the deer idea"],
    ("mascot", "a ram"): ["a ram", "ram", "the ram", "ram mascot", "they considered a ram"],
    ("mascot", "an elk"): ["an elk", "elk", "the elk", "elk mascot", "they considered an elk"],
    ("mascot", "a moose"): ["a moose", "moose", "the moose", "moose mascot", "they considered a moose"],
    ("mascot", "Chris"): ["chris", "chris the dog", "the police dog", "the german shepherd", "cheerleader dog chris"],
    ("presidents", "Gordon Gee"): ["gordon gee", "gee", "e gordon gee", "bow tie gee", "president gee"],
    ("presidents", "Michael Drake"): ["michael drake", "drake", "michael v drake", "president drake", "drake the president"],
    ("presidents", "Kristina Johnson"): ["kristina johnson", "johnson", "president johnson", "kristina m johnson", "dr johnson"],
    ("presidents", "Ted Carter"): ["ted carter", "carter", "walter ted carter", "president carter", "admiral carter"],
    ("presidents", "William Oxley Thompson"): ["oxley thompson", "william oxley thompson", "thompson", "president thompson", "oxley"],
    ("presidents", "Ravi Bellamkonda"): ["ravi bellamkonda", "bellamkonda", "president bellamkonda", "ravi v bellamkonda", "interim ravi"],
    ("presidents", "Karen Holbrook"): ["karen holbrook", "holbrook", "president holbrook", "karen a holbrook", "dr holbrook"],
    ("presidents", "Harold Enarson"): ["harold enarson", "enarson", "president enarson", "harold l enarson", "dr enarson"],
    ("presidents", "Edward Jennings"): ["edward jennings", "jennings", "ed jennings", "president jennings", "dr jennings"],
    ("presidents", "Novice Fawcett"): ["novice fawcett", "fawcett", "president fawcett", "novice g fawcett", "fawcett hall guy"],
    ("presidents", "Howard Bevis"): ["howard bevis", "bevis", "president bevis", "howard l bevis", "dr bevis"],
    ("presidents", "William Kirwan"): ["william kirwan", "kirwan", "brit kirwan", "president kirwan", "william english kirwan"],
    ("presidents", "Edward Orton"): ["edward orton", "orton", "edward orton sr", "president orton", "orton the president"],
    ("presidents", "George Rightmire"): ["george rightmire", "rightmire", "president rightmire", "dr rightmire", "rightmire the president"],
    ("presidents", "James Canfield"): ["james canfield", "canfield", "president canfield", "dr canfield", "canfield the president"],
    ("presidents", "Joseph Alutto"): ["joseph alutto", "alutto", "president alutto", "interim alutto", "dr alutto"],
    ("presidents", "William McPherson"): ["william mcpherson", "mcpherson", "president mcpherson", "dr mcpherson", "mcpherson the president"],
    ("presidents", "Peter Mohler"): ["peter mohler", "mohler", "president mohler", "interim mohler", "dr mohler"],
    ("presidents", "William Henry Scott"): ["william henry scott", "william h scott", "the third president scott", "henry scott", "william henry"],
    ("presidents", "John Sisson"): ["john sisson", "sisson", "john richard sisson", "interim sisson", "president sisson"],
    ("presidents", "Walter Quincy Scott"): ["walter quincy scott", "walter q scott", "walter scott", "w q scott", "the second president"],
    ("cse_buildings", "Dreese Lab"): ["dreese", "dreese lab", "dreese laboratories", "dl", "the dreese"],
    ("cse_buildings", "Caldwell Lab"): ["caldwell", "caldwell lab", "caldwell laboratory", "the caldwell", "cse caldwell"],
    ("cse_buildings", "Smith Lab"): ["smith lab", "smith laboratory", "the smith lab", "physics smith", "smith laboratory building"],
    ("cse_buildings", "Baker Systems"): ["baker systems", "bse", "baker systems engineering", "the bse", "baker systems hall"],
    ("cse_buildings", "Scott Lab"): ["scott lab", "scott laboratory", "the scott lab", "mechanical scott", "scott lab building"],
    ("cse_buildings", "Bolz Hall"): ["bolz hall", "bolz", "the bolz", "civil bolz", "bolz building"],
    ("cse_buildings", "18th Avenue Library"): ["18th ave", "sel", "18th avenue library", "the sel", "science library"],
    ("cse_buildings", "CBEC"): ["cbec", "chemical and biomolecular engineering", "the cbec", "chem e building", "biomolecular building"],
    ("cse_buildings", "Fontana Lab"): ["fontana", "fontana lab", "fontana laboratories", "the fontana", "materials fontana"],
    ("cse_buildings", "McPherson Lab"): ["mcpherson", "mcpherson lab", "the mcpherson", "chem mcpherson", "mcpherson laboratory"],
    ("cse_buildings", "Koffolt Lab"): ["koffolt", "koffolt lab", "koffolt laboratories", "the koffolt", "chem e koffolt"],
    ("cse_buildings", "Watts Hall"): ["watts", "watts hall", "the watts", "electrical watts", "watts building"],
    ("cse_buildings", "Evans Lab"): ["evans lab", "evans laboratory", "the evans lab", "evans chemistry", "evans building"],
    ("cse_buildings", "Hitchcock Hall"): ["hitchcock", "hitchcock hall", "the hitchcock", "jet engine building", "hitchcock lobby"],
    ("band_rituals", "Script Ohio"): ["script ohio", "the script", "script formation", "do script ohio", "band script"],
    ("band_rituals", "dotting the i"): ["dot the i", "dotting the i", "the i dot", "i-dotter", "dotting i"],
    ("band_rituals", "Skull Session"): ["skull session", "the skull session", "friday skull", "skull session in st john", "going to skull"],
    ("band_rituals", "Hang On Sloopy"): ["hang on sloopy", "sloopy", "sloopy song", "band plays sloopy", "the sloopy"],
    ("band_rituals", "Ramp Entrance"): ["ramp entrance", "the ramp", "band up the ramp", "ramp into the stadium", "the ramp walk"],
    ("band_rituals", "Carmen Ohio"): ["carmen ohio", "carmen", "alma mater", "sing carmen ohio", "hats off carmen"],
    ("band_rituals", "the sousaphone"): ["sousaphone", "the sousaphone", "sousaphone dot", "the tuba dot", "sousaphone player"],
    ("band_rituals", "Le Regiment"): ["le regiment", "sambre et meuse", "the regiment song", "script ohio march", "le regiment march"],
    ("band_rituals", "The bow"): ["the bow", "i dotters bow", "johnsons bow", "the sousaphone bow", "bow at the top of the i"],
    ("dining_halls", "Traditions at Scott"): ["traditions at scott", "scott traditions", "scott dining", "eat at scott", "traditions scott house"],
    ("dining_halls", "Sloopy's"): ["sloopys", "sloopys diner", "sloopy's diner", "sloopy's", "diner sloopys"],
    ("dining_halls", "Oxley's by the Numbers"): ["oxleys", "oxley's by the numbers", "the numbers", "oxley dining", "eat at oxleys"],
    ("dining_halls", "Union Market"): ["union market", "the union market", "market at the union", "ohio union food", "eat at union market"],
    ("dining_halls", "Marketplace on Neil"): ["marketplace on neil", "neil marketplace", "the neil marketplace", "marketplace neil", "eat on neil"],
    ("dining_halls", "Traditions at Morrill"): ["traditions at morrill", "morrill traditions", "morrill dining", "eat at morrill", "traditions morrill tower"],
    ("dining_halls", "Mirror Lake Eatery"): ["mirror lake eatery", "the eatery", "lake eatery", "dining by the lake", "mirror lake dining"],
    ("dining_halls", "Connecting Grounds"): ["connecting grounds", "the connecting grounds", "coffee connecting grounds", "grounds coffee", "kenney hall coffee"],
    ("dining_halls", "Curl Market"): ["curl market", "curl hall", "curl", "eat at curl", "curl dining"],
    ("coaches", "Woody Hayes"): ["woody hayes", "woody", "hayes", "coach hayes", "woody the coach"],
    ("coaches", "Urban Meyer"): ["urban meyer", "meyer", "urban", "coach meyer", "urban the coach"],
    ("coaches", "Ryan Day"): ["ryan day", "day", "coach day", "ry day", "coach ryan day"],
    ("coaches", "Jim Tressel"): ["jim tressel", "tressel", "the senator", "coach tressel", "sweater vest"],
    ("coaches", "Earle Bruce"): ["earle bruce", "bruce", "coach bruce", "earle", "bruce after woody"],
    ("coaches", "John Cooper"): ["john cooper", "cooper", "coach cooper", "cooper the coach", "coach john cooper"],
    ("coaches", "Paul Brown"): ["paul brown", "coach paul brown", "brown the coach", "paul brown coach", "1942 coach brown"],
    ("coaches", "Luke Fickell"): ["luke fickell", "fickell", "coach fickell", "interim fickell", "luke the coach"],
    ("coaches", "Francis Schmidt"): ["francis schmidt", "schmidt", "coach schmidt", "gold pants coach", "pants on one leg schmidt"],
    ("mirror_lake", "Light Up the Lake"): ["light up the lake", "lighting the lake", "lights on the lake", "the light up", "lake lights"],
    ("mirror_lake", "the Lady of the Lake"): ["lady of the lake", "the lady of the lake", "the lady", "lake ghost", "lady in the lake"],
    ("mirror_lake", "Carmen Ohio"): ["carmen ohio", "carmen", "singing carmen at the lake", "alma mater at the lake", "carmen by the water"],
    ("mirror_lake", "the spring"): ["the spring", "mirror lake spring", "natural spring", "the lake spring", "spring that feeds the lake"],
    ("mirror_lake", "the quick drain"): ["quick drain", "the quick drain", "quick-drain", "lake drains fast", "the drain system"],
    ("mirror_lake", "Afro Duck"): ["afro duck", "the afro duck", "the duck", "crested duck", "mirror lake duck"],
    ("hidden_spots", "Thompson 11th floor"): ["thompson 11th floor", "the 11th floor", "thompson view", "eleventh floor", "view from thompson"],
    ("hidden_spots", "Knowlton rooftop"): ["knowlton rooftop", "knowlton roof", "the rooftop garden", "knowlton garden", "architecture roof"],
    ("hidden_spots", "Orton bell tower"): ["orton bell tower", "the bell tower", "orton tower", "climb the bell tower", "orton chime tower"],
    ("hidden_spots", "the jet engine"): ["the jet engine", "hitchcock jet engine", "jet engine in hitchcock", "the engine in the lobby", "hitchcock engine"],
    ("hidden_spots", "Smith Lab planetarium"): ["the planetarium", "smith lab planetarium", "ohio state planetarium", "planetarium in smith", "the stars room"],
    ("hidden_spots", "Chadwick Arboretum"): ["chadwick arboretum", "the arboretum", "chadwick", "the arb", "arboretum trails"],
    ("hidden_spots", "the secret desk"): ["the secret desk", "orton secret desk", "secret desk", "hidden desk", "desk in orton"],
    ("hidden_spots", "Aronoff jungle room"): ["aronoff jungle room", "the jungle room", "jungle room", "aronoff plants", "the plant room"],
    ("hidden_spots", "the moon rock"): ["the moon rock", "moon rock", "glenn moon rock", "the rock from the moon", "page hall moon rock"],
    ("honorary_idotters", "Woody Hayes"): ["woody hayes", "woody", "coach woody dotted", "hayes dotted the i", "woody the i dot"],
    ("honorary_idotters", "Jack Nicklaus"): ["jack nicklaus", "nicklaus", "the golden bear dotted", "nicklaus i dot", "jack dotted the i"],
    ("honorary_idotters", "Bob Hope"): ["bob hope", "hope", "bob hope dotted the i", "comedian bob hope", "hope the i dot"],
    ("honorary_idotters", "John Glenn"): ["john glenn", "glenn", "senator glenn", "astronaut glenn", "glenn dotted the i"],
    ("honorary_idotters", "Archie Griffin"): ["archie griffin", "archie", "archie dotted the i", "griffin i dot", "archie the dotter"],
    ("honorary_idotters", "Earle Bruce"): ["earle bruce", "bruce", "coach bruce dotted", "earle dotted the i", "bruce the i dot"],
    ("honorary_idotters", "Annie Glenn"): ["annie glenn", "anne glenn", "mrs glenn", "annie dotted the i", "glenn's wife annie"],
    ("honorary_idotters", "Jon Woods"): ["jon woods", "woods", "jon woods dotted", "woods the i dot", "honorary jon woods"],
    ("honorary_idotters", "Anthony Violi"): ["anthony violi", "tony violi", "violi", "the 100 year old dotter", "violi dotted the i"],
    ("orton_finds", "the bell tower"): ["the bell tower", "bell tower", "the chimes", "chimes", "orton chimes"],
    ("orton_finds", "fossils"): ["fossils", "fossil steps", "fossils in the steps", "the fossil stairs", "steps with fossils"],
    ("orton_finds", "the giant ground sloth"): ["ground sloth", "the sloth", "giant ground sloth", "the skeleton sloth", "sloth fossil"],
    ("orton_finds", "gargoyles"): ["gargoyles", "grotesques", "the gargoyles", "orton gargoyles", "stone faces"],
    ("orton_finds", "the geology museum"): ["the geology museum", "orton geological museum", "geology museum", "museum in orton", "orton museum"],
    ("orton_finds", "geologic stone"): ["geologic stone", "stone in geologic order", "ohio stone", "the stone columns", "rocks in order"],
    ("orton_finds", "lamp scorch marks"): ["scorch marks", "lamp scorch marks", "the scorch marks", "gas lamp marks", "burn marks on the stone"],
    ("orton_finds", "the secret desk"): ["the secret desk", "secret desk", "hidden desk", "the desk in the library", "orton desk"],
    ("roundball", "Jerry Lucas"): ["jerry lucas", "lucas", "lucas the player", "buckeye lucas", "national player lucas"],
    ("roundball", "John Havlicek"): ["john havlicek", "havlicek", "hondo", "hondo havlicek", "havlicek the player"],
    ("roundball", "Clark Kellogg"): ["clark kellogg", "kellogg", "kellogg the analyst", "clark the player", "buckeye kellogg"],
    ("roundball", "Bobby Knight"): ["bobby knight", "knight", "bob knight", "coach knight the player", "bobby knight played here"],
    ("roundball", "1960"): ["1960", "nineteen sixty", "1960 title", "the basketball title", "only basketball championship"],
    ("colors", "Scarlet"): ["scarlet", "red", "the scarlet", "our red", "scarlet color"],
    ("colors", "Gray"): ["gray", "grey", "the gray", "our gray", "grey color"],
    ("colors", "Scarlet and gray"): ["scarlet and gray", "scarlet and grey", "scarlet & gray", "red and gray", "the school colors"],
    ("colors", "Orange and black"): ["orange and black", "orange & black", "princeton colors", "the first colors", "orange black"],
    ("luck_traditions", "the Long Walk"): ["the long walk", "long walk", "mirror lake long walk", "walking the long way", "the long way around"],
    ("luck_traditions", "rub Thompson's bust"): ["rub the bust", "thompson bust", "rub thompsons bust", "the bust", "rub the head"],
    ("luck_traditions", "the Oval seal"): ["the oval seal", "bronze seal", "dont step on the seal", "the seal", "seal on the oval"],
    ("luck_traditions", "Light Up the Lake"): ["light up the lake", "lighting the lake", "lake lights", "the light up", "lights around the lake"],
    ("luck_traditions", "Buckeye Grove"): ["buckeye grove", "the grove", "captain trees", "the buckeye grove", "trees behind the stadium"],
    ("luck_traditions", "ring the Orton chimes"): ["ring the chimes", "orton chimes", "ring the orton chimes", "the chimes", "play the bells"],
    ("luck_traditions", "Hayes Hall whispering arch"): ["whispering arch", "the whispering arch", "hayes hall whispering arch", "the arch", "proposal arch"],
    ("varsity_sports", "Basketball"): ["basketball", "mens basketball", "womens basketball", "hoops", "the basketball team"],
    ("varsity_sports", "Hockey"): ["hockey", "ice hockey", "mens hockey", "the hockey team", "buckeye hockey"],
    ("varsity_sports", "Baseball"): ["baseball", "the baseball team", "buckeye baseball", "college baseball", "osubaseball"],
    ("varsity_sports", "Soccer"): ["soccer", "the soccer team", "buckeye soccer", "mens soccer", "womens soccer"],
    ("varsity_sports", "Volleyball"): ["volleyball", "the volleyball team", "buckeye volleyball", "womens volleyball", "vb"],
    ("varsity_sports", "Wrestling"): ["wrestling", "the wrestling team", "buckeye wrestling", "college wrestling", "mat team"],
    ("varsity_sports", "Gymnastics"): ["gymnastics", "the gymnastics team", "buckeye gymnastics", "womens gymnastics", "gym team"],
    ("varsity_sports", "Swimming"): ["swimming", "swimming and diving", "the swim team", "buckeye swimming", "swim and dive"],
    ("varsity_sports", "Softball"): ["softball", "the softball team", "buckeye softball", "womens softball", "softball team"],
    ("varsity_sports", "Lacrosse"): ["lacrosse", "the lacrosse team", "buckeye lacrosse", "lax", "lax team"],
    ("varsity_sports", "Track and field"): ["track", "track and field", "the track team", "buckeye track", "track team"],
    ("varsity_sports", "Tennis"): ["tennis", "the tennis team", "buckeye tennis", "college tennis", "tennis team"],
    ("varsity_sports", "Golf"): ["golf", "the golf team", "buckeye golf", "college golf", "golf team"],
    ("varsity_sports", "Cross country"): ["cross country", "the cross country team", "xc", "buckeye cross country", "harriers"],
    ("varsity_sports", "Fencing"): ["fencing", "the fencing team", "buckeye fencing", "the fencers", "foil team"],
    ("neighborhoods", "Short North"): ["short north", "the short north", "high street short north", "short north arts", "live in the short north"],
    ("neighborhoods", "the Gateway"): ["the gateway", "south campus gateway", "gateway", "campus gateway", "the gateway apartments"],
    ("neighborhoods", "University District"): ["university district", "campus area", "the university district", "off campus houses", "the ud"],
    ("neighborhoods", "Clintonville"): ["clintonville", "north in clintonville", "live in clintonville", "clintonville columbus", "up in clintonville"],
    ("neighborhoods", "Victorian Village"): ["victorian village", "the victorian village", "vic village", "live in victorian village", "victorian village columbus"],
    ("neighborhoods", "Grandview"): ["grandview", "grandview heights", "live in grandview", "grandview yards side", "the grandview"],
    ("neighborhoods", "German Village"): ["german village", "the german village", "live in german village", "south german village", "brick street village"],
    ("neighborhoods", "Italian Village"): ["italian village", "the italian village", "live in italian village", "near short north italian", "italian village columbus"],
    ("neighborhoods", "Weinland Park"): ["weinland park", "weinland", "north of lane", "live in weinland", "weinland park columbus"],
    ("regional_campuses", "Newark"): ["newark", "osu newark", "newark campus", "the newark campus", "licking newark"],
    ("regional_campuses", "Marion"): ["marion", "osu marion", "marion campus", "the marion campus", "marion regional"],
    ("regional_campuses", "Mansfield"): ["mansfield", "osu mansfield", "mansfield campus", "the mansfield campus", "mansfield regional"],
    ("regional_campuses", "Lima"): ["lima", "osu lima", "lima campus", "the lima campus", "lima regional"],
    ("regional_campuses", "Wooster"): ["wooster", "ati", "agricultural technical institute", "the wooster campus", "ati wooster"],
    ("student_media", "The Lantern"): ["the lantern", "lantern", "student newspaper", "the campus paper", "read the lantern"],
    ("student_media", "The Makio"): ["the makio", "makio", "the yearbook", "osu yearbook", "makio yearbook"],
    ("student_media", "AROUSE"): ["arouse", "a r o u s e", "student radio arouse", "the student station", "arouse radio"],
    ("student_media", "Buckeye TV"): ["buckeye tv", "student tv", "the tv station", "buckeye television", "campus tv"],
    ("student_media", "Scarlet and Gray Sports Radio"): ["scarlet and gray sports radio", "sports radio", "scarlet gray radio", "the sports station", "student sports radio"],
    ("student_media", "WOSU"): ["wosu", "wosu fm", "public radio wosu", "the npr station", "wosu radio"],
    ("student_media", "The Sundial"): ["the sundial", "sundial", "humor magazine", "the sundial magazine", "student humor magazine"],
    ("shoe_concerts", "Taylor Swift"): ["taylor swift", "taylor", "taylor at the shoe", "swift concert", "eras tour taylor"],
    ("shoe_concerts", "U2"): ["u2", "u2 concert", "the u2 show", "u2 at the shoe", "bono at the shoe"],
    ("shoe_concerts", "The Rolling Stones"): ["rolling stones", "the stones", "the rolling stones", "stones concert", "mick at the shoe"],
    ("shoe_concerts", "Metallica"): ["metallica", "metallica concert", "the metallica show", "metallica at the stadium", "metal show"],
    ("shoe_concerts", "Genesis"): ["genesis", "genesis concert", "the genesis show", "genesis at the shoe", "phil collins genesis"],
    ("shoe_concerts", "Pink Floyd"): ["pink floyd", "floyd", "the pink floyd show", "floyd at the stadium", "pink floyd concert"],
    ("cabs_stops", "Ohio Union"): ["ohio union", "the union stop", "union bus stop", "get off at the union", "cabs ohio union"],
    ("cabs_stops", "Buckeye Lot"): ["buckeye lot", "the buckeye lot", "buckeye lot stop", "west buckeye lot", "parking buckeye lot"],
    ("cabs_stops", "Herrick Drive"): ["herrick", "herrick drive", "herrick transit hub", "the herrick stop", "herrick hub"],
    ("cabs_stops", "St. John Arena"): ["st john arena", "st john stop", "saint john stop", "arena stop", "bus to st john"],
    ("cabs_stops", "Arps Hall"): ["arps", "arps hall", "the arps stop", "arps garage side", "bus at arps"],
    ("cabs_stops", "Carmack"): ["carmack", "carmack lot", "the carmack stop", "carmack road", "west carmack"],
    ("cabs_stops", "Lane Avenue"): ["lane", "lane avenue", "the lane stop", "lane and high side", "bus on lane"],
    ("cabs_stops", "High and 15th"): ["high and 15th", "15th and high", "high street and 15th", "the 15th stop", "high street stop"],
    ("cabs_stops", "Doan Hall"): ["doan", "doan hall", "the doan stop", "hospital doan", "med center doan"],
    ("cabs_stops", "University Hall"): ["university hall", "uh stop", "the university hall stop", "bus at uh", "uhall stop"],
    ("cabs_stops", "Mack Hall"): ["mack hall", "mack stop", "the mack stop", "bus at mack", "mack hall stop"],
    ("cabs_stops", "Blackburn House"): ["blackburn", "blackburn house", "the blackburn stop", "bus at blackburn", "south blackburn stop"],
    ("cabs_stops", "Fontana Lab"): ["fontana", "fontana lab", "the fontana stop", "bus at fontana", "fontana laboratories"],
    ("cabs_stops", "Stillman Hall"): ["stillman", "stillman hall", "the stillman stop", "bus at stillman", "ag stillman"],
    ("cabs_stops", "Blankenship Hall"): ["blankenship", "blankenship hall", "the blankenship stop", "bus at blankenship", "blankenship stop"],
    ("cabs_stops", "Kinnear Road"): ["kinnear", "kinnear road", "the kinnear stop", "west kinnear", "bus on kinnear"],
    ("cabs_stops", "Siebert Hall"): ["siebert hall", "siebert stop", "the siebert stop", "bus at siebert", "west siebert stop"],
    ("cabs_stops", "Mount Hall"): ["mount hall", "the mount hall stop", "bus at mount", "mount hall stop", "ag mount hall"],
    ("cabs_stops", "Fred Taylor Drive"): ["fred taylor", "fred taylor drive", "fred taylor and irving schottenstein", "the fred taylor stop", "south loop fred taylor"],
    ("block_sections", "Block O"): ["block o", "the block o", "blocko", "football student section", "block o section"],
    ("block_sections", "the NutHouse"): ["nuthouse", "the nuthouse", "buckeye nuthouse", "nut house", "basketball nuthouse"],
    ("block_sections", "Buckeye Sluggers"): ["buckeye sluggers", "the sluggers", "baseball section", "sluggers", "sluggers student section"],
    ("block_sections", "Knucklebucks"): ["knucklebucks", "the knucklebucks", "hockey section", "hockey student section", "knuckle bucks"],
    ("block_sections", "Connor's Crew"): ["connors crew", "connor's crew", "the crew", "soccer student section", "mens soccer section"],
    ("register_buildings", "Ohio Stadium"): ["ohio stadium", "the stadium", "horseshoe on the register", "historic stadium", "registered stadium"],
    ("register_buildings", "Orton Hall"): ["orton hall", "orton", "historic orton", "orton on the register", "the orton building"],
    ("register_buildings", "Hayes Hall"): ["hayes hall", "hayes", "oldest hayes", "hayes on the register", "historic hayes"],
    ("register_buildings", "Hale Hall"): ["hale hall", "hale", "old union", "the first union", "historic hale"],
    ("hardware", "Archie Griffin"): ["archie griffin", "archie", "maxwell archie", "archie the trophy", "griffin maxwell"],
    ("hardware", "Eddie George"): ["eddie george", "eddie", "doak walker eddie", "george the back", "eddie george maxwell"],
    ("hardware", "Orlando Pace"): ["orlando pace", "pace", "pancake", "the pancake", "two lombardis pace"],
    ("hardware", "Jeremiah Smith"): ["jeremiah smith", "jeremiah", "j smith", "maxwell jeremiah", "2026 maxwell"],
    ("hardware", "Chris Spielman"): ["chris spielman", "spielman", "lombardi spielman", "spielman the linebacker", "chris the lombardi"],
    ("hardware", "A.J. Hawk"): ["aj hawk", "a j hawk", "hawk", "lombardi hawk", "aj the linebacker"],
    ("hardware", "Howard Cassady"): ["howard cassady", "hopalong", "cassady", "maxwell cassady", "hopalong maxwell"],
    ("hardware", "John Hicks"): ["john hicks", "hicks", "lombardi hicks", "hicks the lineman", "two trophies hicks"],
    ("hardware", "Bob Ferguson"): ["bob ferguson", "ferguson", "maxwell ferguson", "ferguson the back", "bob the maxwell"],
    ("hardware", "Jim Stillwagon"): ["jim stillwagon", "stillwagon", "first lombardi", "stillwagon the nose", "1970 stillwagon"],
}


# Normalized form. Short aliases (under 5 characters, or one short token) that
# are real acronyms or fan shorthand. Anything else that short is dropped.
SHORT_OK = {
    "5k",
    "apo",
    "arb",
    "ati",
    "band",
    "bds",
    "bse",
    "cc",
    "cls",
    "cph",
    "cvm",
    "dl",
    "duck",
    "ducks",
    "ehe",
    "er",
    "faes",
    "gym",
    "hoops",
    "iu",
    "lax",
    "mc",
    "msu",
    "osi",
    "pool",
    "psu",
    "red",
    "rpac",
    "sc",
    "sel",
    "t p",
    "terps",
    "ttun",
    "ucla",
    "ud",
    "udub",
    "um",
    "umd",
    "usc",
    "usg",
    "uw",
    "vb",
    "wex",
    "whac",
    "xc",
}

FILLERS = {
    "a",
    "an",
    "answer",
    "definitely",
    "do",
    "going",
    "i",
    "is",
    "its",
    "just",
    "like",
    "maybe",
    "my",
    "of",
    "on",
    "out",
    "the",
    "think",
    "wanna",
    "we",
    "yeah",
}


def _squeeze(value: str) -> str:
    return "".join(ch for ch in value.lower() if ch.isalnum())


def normalize(raw: str) -> str:
    folded = unicodedata.normalize("NFKD", raw)
    folded = "".join(ch for ch in folded if not unicodedata.combining(ch))
    lowered = folded.lower().replace("'", "").replace("’", "")
    spaced = re.sub(r"[^a-z0-9]+", " ", lowered).strip()
    spaced = re.sub(r"\s+", " ", spaced)
    if spaced.startswith("the "):
        spaced = spaced[4:]
    return spaced


def stem_token(token: str) -> str:
    if token in ("ms", "mz"):
        return "m"
    if token == "grey":
        return "gray"
    if len(token) <= 3:
        return token
    word = token
    if word.endswith("ing") and len(word) >= 6:
        word = word[:-3]
        if word and word[-1] != "s" and len(word) >= 4 and word[-2] == word[-1]:
            word = word[:-1]
    elif word.endswith("ied") and len(word) >= 5:
        word = f"{word[:-3]}y"
    elif word.endswith("ed") and len(word) >= 5:
        stem = word[:-2]
        if len(stem) >= 3:
            word = stem
    elif word.endswith("es") and len(word) >= 5 and (
        word.endswith("ses") or word.endswith("xes") or word.endswith("zes") or word.endswith("ches") or word.endswith("shes")
    ):
        word = word[:-2]
    elif word.endswith("s") and not word.endswith("ss") and len(word) >= 5:
        word = word[:-1]
    return word


def content_tokens(raw: str) -> list[str]:
    norm = normalize(raw)
    if not norm:
        return []
    tokens: list[str] = []
    for part in norm.split(" "):
        if part in FILLERS:
            continue
        stemmed = stem_token(part)
        if not stemmed or stemmed in FILLERS:
            continue
        tokens.append(stemmed)
    return tokens


def _is_short(phrase: str) -> bool:
    norm = normalize(phrase)
    if len(norm) < 5:
        return True
    tokens = content_tokens(phrase)
    return len(tokens) == 1 and len(tokens[0]) < 5


def _wrong_year(canonical: str, phrase: str) -> bool:
    canon = normalize(canonical)
    alias = normalize(phrase)
    return bool(re.fullmatch(r"\d{4}", canon) and re.fullmatch(r"\d{4}", alias) and canon != alias)


def attach_aliases(prompts: list[dict]) -> None:
    rejected: list[str] = []
    for prompt in prompts:
        owners: dict[str, str] = {}
        for answer in prompt["answers"]:
            for name in answer["names"]:
                owners.setdefault(_squeeze(normalize(name)), answer["names"][0])
        for answer in prompt["answers"]:
            canonical = answer["names"][0]
            name_sets = [set(content_tokens(name)) for name in answer["names"]]
            name_sets = [tokens for tokens in name_sets if tokens]
            kept: list[str] = []
            local: set[str] = set()
            for phrase in OVERRIDES.get((prompt["id"], canonical), []):
                key = _squeeze(normalize(phrase))
                if not key or key in local:
                    continue
                tokens = content_tokens(phrase)
                if not tokens:
                    continue
                token_set = set(tokens)
                if any(token_set <= name_set for name_set in name_sets):
                    continue
                if _wrong_year(canonical, phrase):
                    continue
                if _is_short(phrase) and normalize(phrase) not in SHORT_OK:
                    rejected.append(f"{prompt['id']} / {canonical} / {phrase!r}")
                    continue
                owner = owners.get(key)
                if owner and owner != canonical:
                    continue
                local.add(key)
                owners[key] = canonical
                kept.append(phrase)
            answer.pop("keywords", None)
            if kept:
                answer["aliases"] = kept
            else:
                answer.pop("aliases", None)
    if rejected:
        raise SystemExit("short alias not allowed:\n" + "\n".join(rejected))


def validate_aliases(prompts: list[dict]) -> None:
    for prompt in prompts:
        seen: dict[str, str] = {}
        for answer in prompt["answers"]:
            canonical = answer["names"][0]
            name_sets = [set(content_tokens(name)) for name in answer["names"]]
            name_sets = [tokens for tokens in name_sets if tokens]
            phrases = answer["names"] + list(answer.get("aliases") or [])
            for phrase in phrases:
                key = _squeeze(normalize(phrase))
                if not key:
                    continue
                owner = seen.get(key)
                if owner and owner != canonical:
                    raise SystemExit(f"alias collision in {prompt['id']}: {phrase}")
                seen[key] = canonical
            for alias in answer.get("aliases") or []:
                tokens = set(content_tokens(alias))
                if tokens and any(tokens <= name_set for name_set in name_sets):
                    raise SystemExit(f"derivable alias in {prompt['id']} / {canonical}: {alias}")
                if _is_short(alias) and normalize(alias) not in SHORT_OK:
                    raise SystemExit(f"short alias in {prompt['id']} / {canonical}: {alias}")
                if _wrong_year(canonical, alias):
                    raise SystemExit(f"wrong year alias in {prompt['id']} / {canonical}: {alias}")
            for name in answer["names"][1:]:
                if _wrong_year(canonical, name):
                    raise SystemExit(f"wrong year name in {prompt['id']} / {canonical}: {name}")
