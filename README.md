# Chongqing Roll

A chameleon and a pufferfish roll through Chongqing. Play alone, against the computer, or up to four online on phones and computers together.

## Put it on Render

1. On render.com choose **New**, then **Blueprint**, and pick this repository.
2. Press **Apply**. Render reads `render.yaml` and starts the game on the free plan.
3. Open the address it gives you. Send the same address to whoever you want to play with.

A free Render server goes to sleep when nobody has used it for 15 minutes. The next visitor waits about a minute while it wakes up.

## Online


**The frog jumps higher than the others, and once more in the air.** Tap to jump, tap again before he lands. He wears powers and swings like the chameleon. Slow he leaps, fast he pulls his legs in and rolls.

**The hamster (in a ball) and the goldfish (in a bowl) have bionic arms.** They play like the chameleon, but the claws are a grappling hook: a claw on a chain holds on in the swings, and with the rainbow power it shoots out and fetches chillies from further away than the tongues. They do not duck under a washing line: swipe back and the claws lift it. Both are the class `Capsule` in `capsule.js`, letters `h` and `w`; the models are packed by `ballpack.py`.

**Short stages.** Forty of them in five sets of eight, 30 to 60 seconds each, in the campaign and in Free Play. They are written in `shorts.js` (first half) and `shorts2.js` (second half). After changing one, run `node shorts.mjs lay` (picks the bends so no road runs through itself), then `node shorts.mjs run save` (rolls everybody down all of them without pictures, and writes the medal times). Finishing all eight of a set pays 100 chillies.

**Hills.** A ball speeds up going down and keeps the speed for a while on the flat (`level()`, `move()` and `swim()` in `core.js`). The pufferfish always rolls when he is puffed up, and he has the highest top speed. The hamster and goldfish roll on any hill, the frog once he has some speed, the chameleon only when he is curled up.

**Pufferfish mouth.** `src/puffmouth.js`: muzzle, lips and beak plates. `set(0)` rest, `1` wide, `2` hurt.

**Hand drum.** The victory dance `drum` is made by hand in `mocap.js` (`DRUM`), the drum and stick are in `handdrum.js`.

**Ramps.** Plywood kickers on straight stretches (`kickers()` in `core.js`): roll over one fast and you fly, with chillies to catch. The boss ramps throw you too once the boss is beaten.

**Street skate.** The skatepark's bowl as one winding run of 2.4 km downhill, with the half pipe's controls and tricks (`longpark.js` for the course, `pipe.js` for the skating). Change the bends in `SEG` and what stands on it in `ROWS`. He is moved as if the run were straight and `bend()` lays everything along the curve. A landed combo gives a burst of speed. The clock stops at the last gate; the goals are in `STREETGOALS`.

**The skateboard on the road.** The Mountain City (`DECKAT` in `game.js`) has a skateboard about halfway, once a day for each character. It lifts him to a half pipe for 45 seconds and pays 10 chillies and one more for every 600 points, 100 at most. Then he goes on from where he was.

**Street skate** (under More). A long winding bowl downhill: ledges, rails and benches to grind, ramps with taxis and stalls to jump, speed strips, chillies up the walls, and three levels of five goals.

**Chillies.** Prices are in `price` in `game.js`. The gecko gets one for every two he picks up. The daily drop is three balls a day: 1 or 2 tokens for the hat machine (a hat takes 3), or a piece of a float, dance or board. Three pieces alike turn into a new one of that kind (`give`). At 30 minutes a day everything takes about a week for one character and about six weeks for all six (an estimate from test runs).

**Grand Prix.** Seven cups of three or four races against three of the other characters, 10, 7, 5 and 3 points a race. The cups are the list `CUPS` in `vs.js`. A computer racer that gets too far in front eases off.

**Short cuts.** Every racing road has at least one detour with a narrow strip straight across it (`across` in `racecourses.js`). No glass floor is ever laid where a short cut would skip the power for it.

**Team Up.** You and one to three friends the computer plays go through a place's campaign stages together. A stage clears when either
gets to the end, and whoever falls comes back beside the other. Bosses have half as many hits again for each friend and everybody's
rams count. Each place remembers which stage you are on. Online too, for two to four: a stage moves on a few seconds after the first one finishes, and boss hits count for everyone.

**Knockout** (in `vs.js`). Four racers on a race course; whoever is last through each of two gates is out, and the last two race to the finish. Online it works the same, and the server calls who is out (with only two it is a straight race).

**Racing roads.** Eight made only for racing are in `racecourses.js` (wide straights, boost strips, two with glides), in two more cups, so there are seven. Change the count in `server/server.src.js` if you add one.

**Party games** (`games.js`). Chilli Grab: 90 seconds, most chillies wins. Target Glide: three flights onto rings on the deck. Both play online as well.

**The gecko is the easy one, for very young players.** Any swipe in any direction keeps him going for about two seconds and he does all the steering, jumping and fighting himself. He cannot fall off. Without swipes he rolls to a stop.

Press **Online**, then **Find a game**. You go into the next open lobby. Once two people are in, press **Vote to start**: the game begins when more than half have voted. If nobody votes it starts by itself after 45 seconds, or sooner with four. Tap a map to vote for it: most votes wins, and a tie is settled by a random draw between the leaders. Races can be run on all eight levels or on three shorter race roads. In a race no part of a level needs one certain colour. If the only open lobby is for the other game, you join that one, so nobody waits alone.

If you lose the connection in the middle of a game, the game keeps trying until you are back in your own seat, also after reloading the page. The server holds the seat for 90 seconds.

## Controls

| | Move | Jump or inflate |
|---|---|---|
| Phone | Swipe | Tap |
| Alone or online, on a computer | Mouse steers, W A S D push | Space or click |

In Spin Battle the keys push straight up, down, left and right on the screen.

Spin Battle has five arenas, shuffled each match: Dust Bowl, Hotpot, Pinball, Dawson City and Rooftop 22. Everyone picks a colour, and no two players in a game get the same one.

The seventh stage is Dawson City, Yukon: off the Midnight Dome, down the Klondike, through Dredge No. 4, along King Street and over the river on the George Black ferry, or across the backs of the salmon. Every stage is open from the start in Free Play.

The eighth stage is Marble Run: three laps of a real marble run, measured piece by piece from a video and built at the size of a town. The screw lifts you, the loop drops you on a splitter that sends you the other way on every lap, and glass marbles roll round with you. Get hit from behind and you are smushed; get hit from the side and you are knocked away. During the opening, tap to dance.

Every stage has other ways round. Pink arrow roads peel off the street and run along a wall, or right over the top so you ride upside down above the main road. Jump into a wall with pink arrows and it kicks you to the next one, up to a sky road. The orange grip power lets you run on tiled walls and hop along them; tap again in the air to let go. Some tongue swings go off at an angle, and some whip you round a tower and out in a new direction. Missing a side road drops you back on the main one.

**Reports, online boards and shared tracks** need one key on the server; until it is there they stay closed and say so. In GitHub make a fine-grained token for this repository only, with Contents and Issues set to read and write, and paste it into Render as the environment variable `GITHUB_TOKEN`. Reports become issues. Boards and tracks are kept in `data.json` on a branch called `data` (`server/store.js`, `server/api.js`).

**Loading.** `node build.mjs web` makes a small `index.html` and puts everything else in `a/`, in files the browser keeps. About 3.5 MB comes before the title screen, the rest while the menu is open, and `sw.js` keeps a copy so the game opens without a connection. Plain `node build.mjs` still makes one html file for testing. The moving picture on the loading screens (`#dio` in `ui.css`) is made of `src/ui/run-*.webp`, drawn from the game's own models by `source/loadart.mjs`. Only transforms move, so it keeps going while a level is being built.

**Controllers.** A game controller works everywhere: stick or cross to move and steer, A to press or jump, B to go back, Start to pause (`nav.js`). Settings, Phone as controller, shows a code to scan: the phone opens `/pad` (`pad.html`) and becomes the controller, with tilt steering if you turn it on. The server only passes the finger along (`pad.js`, `server.src.js`). The code is drawn with qrcode-generator by Kazuhiko Arase, MIT.

**Today** is one new road a day, made from the date by the level creator's road maker, so it is the same for everybody (`boards.js`). The first finish of the day pays 60 chillies to each character. **Best times** is the board of everything you have done. Picture in Settings is Auto, Low, Medium or High: Auto guesses from the device, steps down when frames come late, and if the browser drops the picture the page starts again at the last checkpoint (`device.js`).

**Create** is the level creator: pick how the city looks and the light, then draw the road with a finger, rub parts out, pull hills up and down and tap things onto it (chillies, lanterns, boosts, jump pads, gaps, loops, swings, crates, spinners, walls, checkpoints). Tracks are kept on the device and the share button puts a whole track in a link. `track-draw.js` turns the drawn line into a road; `editor.js` is the screen. Music: eleven lo-fi loops, written in `source/music-src/lofi.py`. The speaker button on the half pipe plays any of them.

Every character has its own progress: levels, lanterns, medals, chillies and hats. Chillies buy hats, floats, dances and extra daily drops in the shop. Go over the edge and he floats down under a paper umbrella, a bunch of balloons, a kite or something else you have earned. Hats are earned: finish a level, find all its lanterns, or collect silver and gold medal times. Your best run on each level rolls beside you as a ghost. A run you leave half way is kept from the last checkpoint. Music, sounds, steering help, swipe strength, the ghost, screen shake and vibration are in Settings.

## What is here

- `index.html`: the whole game in one file
- `server.js`: hands out the page, makes the lobbies, and referees
- `render.yaml`, `package.json`: how Render runs it
- `source/`: the readable code. In that folder, `npm install`, then `node build.mjs` and `node serverbuild.mjs`

## Credits

Buildings, pagoda, gate, taxi, train, cable car, trees, and the buildings, wagons, pickup, steamer, trees and mining gear in Dawson City, and the animals (the moose is remodelled from the reindeer, the pigeons from the crow, the salmon from the koi): and the umbrellas, balloons, dandelion seed, hot air balloon, kite and scrap plane: and the trampoline that is the jump pad (`padpack.py`), the half pipe, skateboard and skate helmet (`skatepack.py`), eight newer city buildings (`citypack.py`), and the lanterns, posts and prizes of the daily drop (`plinkopack.py`): models by Polyfork (polyfork.dev), CC BY 4.0, retextured. The frog is Polyfork's Frog (`frogpack.py`), moved by `frog.js`. The clear ball, the bionic arms and the chain are Polyfork's glass marble, clockwork finger rod and gripper, and chain segment. Hamster and Goldfish: Poly by Google (poly.pizza/m/3YtzEQ5TVUP, poly.pizza/m/3GPUntjwqCa), CC BY. Goldfish bowl: "LP Fishbowl" by Skywolf Game Studios (sketchfab.com), CC BY 4.0. Victory dances: motion capture (`mocappack.py`), except the Yangge, the Running Man and the can-can, which are written by hand in the same file; the data used in this project was obtained from mocap.cs.cmu.edu, the database was created with funding from NSF EIA-0196217. Surfaces and skies: Poly Haven, CC0. Built with three.js. Type: Sofia Sans by Lettersoup and ZCOOL QingKe HuangYou, SIL Open Font License. Sound effects: recordings by Kenney (kenney.nl), OpenGameArt and Freesound authors, all CC0, from the npm package game-sound-effects.

## Three later places, glides and earned things
- Yangtze Gorge, Yukon Winter and Under the River: eight stages each (`src/shorts3.js`, scenery in `src/nature.js`, models in `src/nature-data.js` from `naturepack.py`, Polyfork, CC BY 4.0).
- The mammoth is from github.com/nevinera/monster-models (CC0), packed by `mammoth.py`; it uses its own clips (Stomp, Hit, Death).
- Flying (`soar()` in `core.js`): held drag is the stick; pull up trades speed for height, down gains it, and left alone he follows the slope to the deck. City levels have hot air balloons in the way, the others rock.
- Caribou bolt together (`rush()`) and the drive (`herd()`) waits for the player, then runs beside him. Hats and the rest are for whole places and medal counts (`got()` in `game.js`).
- Hat machine (`src/gacha.js`): three tokens, one of 233 hats. Tokens only come from the daily drop (`PRIZE` in `plinko.js`). Chances are in `RARE`: Common 1 in 3 up to Crown Rare 1 in 2,000, after the pull rates of Pokemon's Scarlet and Violet packs. What came out is in `save.gh`, for every character together; one you already have pays chillies. To add a hat, put a line in `source/hats/gacha/list.txt` and run `pack.py`: it sizes it, drops it on every head and writes `gacha-data.js` and `gacha-list.js`. New hats go at the end of the list, because a save keeps the number of the hat.
- What stands between the camera and the ball thins out: `see()` in `gfx.js` marks a material, `FOGU.uHO` says where the ball is.
- The "Unlock all" switch is for testing: tap the More heading five times, or open the page with `?test`.
- Android app: `source/android/build.sh` packs `deploy/` into an APK (needs apktool.jar and uber-apk-signer as signer.jar beside it, and key.jks and key.txt, which are not in this repo). The app carries all the files; only `/api` and `/ws` go to the server. Raise versionCode in `app/apktool.yml` for each release.
- The last stage of every place but the Marble Run is a boss (`src/boss.js`, skeletons and clips packed by `bosspack.py` then `bossrig.py`, played by `src/beast.js`; `node _beast.mjs` films them all). Flyers stretch out, flap and glide ahead of him and wheel round to face him. Red rings show where its drops land. The boss stages (`src/arena.js`) are wide and empty, with no traffic: a run-up, a boost strip, then three of the skatepark's ramps side by side. The boss flies or runs about over them, and the ring marks the ramp it is lined up with. Take that one fast enough (green, not red) and he flies into it. The road goes round again until the boss is beaten. Gold times for the ones that take more than one lap are in `campaign.js`.
- Under the Yukon is the bottom of the Yukon River. Salmon schools, beavers and trout swim there and the boss is a king salmon (the same moving model as in Dawson, `animals.js`). Pike join them as soon as a pack has a model named `pike` (facing +z).
- The gorge, the winter and the river get their animals, snowfall, bubbles, gates, cabins and boats in `src/nature.js` (`natureZoo` in `animals.js`). Themes with `yuk: 1` use the Yukon things on the road instead of the Chongqing ones.
- `node _finish.mjs` makes the pictures for a finish check: colours, dances and gates.
- Each place has a trophy: bronze for finishing every stage, silver and gold for medals on all of them. It pays chillies once per level.
- Long glides (`t.sail(len, drop)` in `src/core.js`): flown on real speed and height. Leave the ramp too slowly and you fall short. Swipe to steer, up to lift, down to dive. Mountaintops and crows are in the way.
- One campaign, place by place (`src/campaign.js`): Rooftops, Lantern Night, Loop Line, Hillside, Above the Fog, Night Shift, Yangtze Gorge, Dawson City, Under the Yukon, Yukon Winter, then Marble Run. The long roads are cut at checkpoints into the first stages of their places; the whole long roads are still used by cups, computer races and boards. After changing a long road, run `node _pieces.mjs` in the work folder to check every piece can be finished.
- Free Play shows the same places, then their stages. The pictures are in `src/places-data.js`.
- Fifteen floats that can't be bought: finish a place, win cups, earn medals, clear skate goals. The street run has three levels of five goals.

## Stages and sounds

- `src/shorts5.js` adds swings, wall runs, wall bounces and glides to the short stages (`PLUS` map). `src/shorts4.js` holds the later stages of Above the Fog and Dawson.
- Sound effects: recordings only, no beeps or chimes. `sfxpack.py` packs the takes, `KIT` in `src/audio.js` says which layers make up each sound. Takes are shuffled, varied a little each time, and a sound that keeps repeating gets quieter. The roll and the grind are loops that follow the speed.
- Music: `src/music/*.mp3`, made by `source/music-src/tunes.py` (which song goes where, tempo, who plays it) and `band.py` (the players). Folk melodies come from the Essen collection in music21. The instruments are CC0 sample sets from github.com/sfzinstruments; clone those first, the paths are at the top of `band.py`. The beat is a two-bar loop of single drum hits (`KICKS` and `beatloop` in `band.py`): kick, snare on 2 and 4, eighth-note hats. When a tune's length changes, change it in `TUNE` in `src/audio.js` too.
- Settings has a tune picker (`trackRow` in `game.js`, `track()` in `audio.js`): the picked tune plays everywhere until Reset to default. A new tune needs a line in `TUNE` and in `TUNES`, both in `src/audio.js`.
- Background sound per place: `src/music/amb-*.mp3`, made by `ambpack.sh`.
