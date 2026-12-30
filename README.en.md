<p align="center">
  <img src="docs/img/hero.png" alt="AETHER: neon skyline in the rain" width="960">
</p>

# AETHER

**A persistent, multiplayer intrusion deck: red versus blue on the Lattice, 2039.**

[Italiano](README.md) · **English**

AETHER is a modern reimagining of *Uplink*, the 2001 hacking simulator, and a tribute to the hacker films of the '80s
and '90s: *WarGames*, *Hackers*, *Johnny Mnemonic*, *The Lawnmower Man*. You don't steer an avatar: you are a handle on
a shared network, where contracts pay, the trace burns and the logs remember everything you don't delete.

![License GPL 3](https://img.shields.io/badge/license-GPL--3.0-blue)
![Node 26](https://img.shields.io/badge/node-26-brightgreen)
![PWA](https://img.shields.io/badge/client-PWA-ff2bd6)
![Version 0.62.7](https://img.shields.io/badge/version-0.62.7-39ff88)
[![Tests](https://github.com/Indr1d-C0ld/Aether/actions/workflows/prove.yml/badge.svg)](https://github.com/Indr1d-C0ld/Aether/actions/workflows/prove.yml)

**Play in your browser:** [timrouter.dns.army/aether](https://timrouter.dns.army/aether/) · pick **EN** at the top of the
page. There is also an [Android app](https://github.com/Indr1d-C0ld/Aether/releases/latest/download/aether.apk)
(Android 7 or later, with Chrome; install it by allowing unknown sources).

![The Lattice map: relays, targets, a city gone dark](docs/img/en-map.jpg)

## Two languages, one world

The game is played in **Italian** or **English**, and players who picked either language share the same world at the
same time. The server writes in Italian; each English client translates what it shows (interface, rules, achievements,
and everything the world writes: mail, notifications, contracts, the Chronicle, residents, BBSes) with a catalog of
about 32,100 phrases and 5,600 templates. Only IRC and player names stay as people write them. How it works:
[DESIGN.md, «Due lingue nello stesso mondo»](DESIGN.md) (in Italian).

## How it plays

Newcomers are walked through their first job, red or blue, one step at a time with the right control lit up; the other
tabs open as they gain experience. Blues then get a guided first hunt, from the log of a breached system to the
culprit's gateway. The cell with fewer players earns up to 25% more on every contract.

![The first mission guide](docs/img/en-guide.jpg)

![The first hunt](docs/img/en-hunt.jpg)

- **Reds** bounce through relays, take down proxies and firewalls, crack passwords, steal, delete, rewrite and
  sabotage, and must disconnect before the monitor traces them back to their gateway. Then they clean the logs.
- **Blues** read the logs of breached systems, follow source IPs relay after relay to the culprit, guard nodes,
  set honeypots and launch counter-traces.
- **Contracts** come from the board: extraction, sabotage, bank transfers, frame jobs, multi-stage operations,
  bounties and commissions written by other players.
- **Minigames** instead of a command line: the firewall rule grid, the Decrypter rotors, Blue Box tones, the
  oscilloscope of voice-print barriers.

- **Gateway rooms**: fifteen rooms stand between an intruder and your accounts, and you lay them out: sensors, grates,
  cardboard decoys, mirrors, cameras. Rivals try them even while you're offline, and every attempt leaves a recording. When you
  break into someone else's gateway, you cross theirs, knowing only whether the next room is silent, humming or hot.

![The gateway rooms: laying out your own](docs/img/en-rooms.jpg)

- **Team heists** (raids, for blues): three seats, live. The lookout sees the guards, one sees the locks, one the loot; you
  signal what you see and converge on the same way in. Residents fill the empty seats, so it works alone too.

![A team heist, seen from the lookout's seat](docs/img/colpo.jpg)

![The board: contracts and operations](docs/img/en-board.jpg)

## Your Day

The deck opens in your room: the **Today** tab. The window shows your actual city, with the current hour and weather. Objects that have something for you wear a yellow pin, and you can touch them.

![The Today page](docs/img/en-today.jpg)

- **What's waiting for you.** Up to nine cards, picked from how you play: a contract to finish, someone at the door, a message, a device on the bench, a story that needs your say. Things with a deadline come first, and one card a day suggests something you've never
  tried. Every card takes you straight to the right place. Nothing in there is made up: every line comes from what is going on in the game.
- **The day on one line.** The light of the hours, the gatherings in your city, your train's arrival, the deadlines.
- **Aims.** Eighty-one of them, from delivering a contract to a perfect solder joint. You get six a day and pick up to three. Meeting them pays, and meeting all three pays extra. If nothing comes of it, tomorrow you start over: there are no streaks to keep.
- **The diary writes itself.** One page for every day you spent at the deck: a title, the things you really did, the faces you met, your achievements, a picture of the street with that weather and that light. You add how it went and a handwritten note.
- **Habits.** Where your time goes, what hours and what days you sit down, what you've never opened. And a line about who you are, seen from outside.
- **Your tabs.** The deck has twenty-three: keep only yours in view, the others stay one tap away. If one calls for you, it shows anyway. And you choose whether the deck opens on the room or on the map.

![Eight rooms: different hours, weather, cities and furniture](docs/img/stanza-oggi.png)

## A world that keeps going without you

About 600 nodes in 73 cities, organizations with cash, fear and grudges, a hundred residents with jobs, debts and
secrets, and autonomous hackers (red and blue) who live their own day and night. Every line of the **Chronicle** is
something someone actually did. Trust in the Lattice Guard rises and falls; scandals, raids, outages that cascade from
one supplier to its clients, gangs fighting over turf, a personal nemesis on the blue side, moles and undercover
operations that run while you're offline.

### Every system is a different place

A casino is not a hospital. When you connect, you see the **room of its trade**, drawn and animated, by day or by night, with
whoever is working there at that hour: thirty of them, from the gaming room to a TV control room, from the cells to the radar.

![Twelve of the thirty rooms](docs/img/stanze-mestieri.png)

![The other eighteen](docs/img/stanze-mestieri-2.png)

After hours the lights go out, leaving the moon in the windows, a few status lights and the guard's flashlight.

- **Today's board**: who's on shift, who's leaving, who lost at the table. Real residents, new lines every day, and one line
  **is lying**. You get a single try; find it and choose: sell the story (reds), report it (blues), or stay silent and be owed a
  big favor.
- **Levers**: seventy-six, different for each trade and each cell. Rig the wheel, send thirty pizzas, change the weather over a
  city, stop the elevators, interrupt the TV, put the patients' charts in order. The effects stay in the world for everyone.
- **Files can be read**: letters, accounts, minutes, shifts, diaries. Now and then there's an address, a name, an entry code
  or a voucher to cash.
- **Odd days**: a strike, a birthday, broken air conditioning, the new password pinned up in the hallway. 26 situations born from
  the real state of organizations, the weather and the calendar, plus 90 things that just happen. They change how closely a
  system is watching, and the map tells you where it's worth dropping by today.

![A hospital ward, with today's board](docs/img/en-inside.jpg)

![A document](docs/img/en-document.jpg)

![The map with today's odd days](docs/img/en-days.jpg)

### 365 people with their own day

The Lattice is home to **365 people in 73 cities**. Each has a job (often in a system you can break into), a character,
hobbies, friends and old scores, and a day that goes on without you, on their own city's time. Pick a city and look at the street
right now; tap someone and find the right way to talk to them. People who trust you show you their day, introduce their
friends and do you favors. There are 33 multi-step stories to get involved in (or not: they settle themselves), 28 kinds of
gathering, contracts requested by people with a name and a reason, guards whose breaks make traces run slower, and
an IRC network where the residents are the ones chatting.

Every resident has their own **portrait**, unlike anyone else's and suited to their age, origins and job. The little figure
walking down the street really looks like it: same hairstyle, beard, glasses, hat and clothes, and older people walk with a slight
stoop, some with a cane.

![Portraits of the residents, no two alike](docs/img/volti.png)

![Eighteen residents: the photo and the figure you meet on the street](docs/img/figurine.png)

Every city has its own **street**: local buildings, shops and signs, the landmark at the end of the road, the local time and
weather. When it rains, the asphalt reflects the signs and people open their umbrellas; when it snows, the roofs turn white. The
sidewalk scene changes every two hours, and again the next day: buskers, painters, food carts, kids with a ball or a skateboard, pigeons, sweepers at dawn;
bikes, scooters, taxis and buses ride by. Streets and rooms are drawn by code, pixel by pixel, with a fixed palette of 256 colors.

![Six streets: Rome, Tokyo, Havana, Stockholm, Rio de Janeiro, New York](docs/img/strade.png)

![A street in Havana, at midday](docs/img/en-street.jpg)

![A person: character, day, friends](docs/img/en-person.jpg)

### Shops and arcades

The doors on the street open. Every city has eight shops out of **fifteen kinds**: there's a bar and an arcade everywhere, the other
six change from place to place. Tap a door on the street or pick one from the list below it. Inside you find a hand-drawn
interior, the person who works there, and whoever has stopped by at that moment. Each shop keeps its own hours, in local time.

![The fifteen shops from the inside](docs/img/botteghe.png)

Every shop has **something to do**, up to eight errands a day: listen in from the table next to the café phone, buy a round at the
bar, get a new haircut or swap jackets, dig through the spare parts box or the laundromat's lost and found. You can also give
**gifts**: 32 items to buy, win, find or get from your neighbors, and how well one goes down depends on who gets it.

In the arcade you really play. There are **six games**, four per arcade, with the keyboard or touch controls: Coax, Firewall, Swarm,
Ringroad, Nightline and Antenna. The scores to beat belong to **the people who live there**, so there's a contest even when
nobody else is online. The local board resets every Monday, medals are yours to keep, and people you beat may come back for their spot.

![The six games: Coax, Firewall, Swarm, Ringroad, Nightline, Antenna](docs/img/cabinati.png)

![An arcade in Havana: the cabinets and the scores to beat](docs/img/en-arcade.jpg)

### The building

Every city has a building shown **in cutaway**, like a dollhouse: five floors, ten apartments and the people who really live there.
Whoever is home is doing what they're doing at that very moment (sleeping, cooking, playing music, chatting on LatticeNet); whoever is out
leaves the lights off. The furniture tells you what they like, and the roof changes from city to city.

![Six buildings: Rome, Tokyo, Havana, Stockholm, New York, Rio de Janeiro](docs/img/palazzi.png)

You look at other cities' buildings from outside. In your home city's building **you have an apartment too**:

- **Favors on the landing.** Neighbors ask you for things: water the plants, hold a package, open a door with the keys locked inside, tell
  two people in uniform that nobody by that name lives here. Every favor has two or three answers, and each one has a consequence: trust,
  credits, heat, something you find out. Five a day.
- **Thin walls.** You can listen through the wall to whoever lives right next to you, three times a day. You learn what's going on in there and,
  sometimes, which gift would go down well.
- **Your place.** Thirty-eight pieces of furniture for eight spots in the room, pets included. The more comfortable it is, the more a night's
  sleep (one a day) lowers your heat and earns you experience. The mirror changes what your figure looks like.
- **The residents' vote.** Every week there are three projects on the ballot, and votes are counted on Monday. There are eight in all: antenna,
  rooftop garden, basement workshop, bookshelf, armored door, mural, terrace, boiler. Residents vote by their tastes; if they trust you, you can talk two of them round each week. The winner shows up in the
  drawing and is useful for seven days.

![Your building: who's home, and a favor to do](docs/img/en-building.jpg)

### Travel

You **really travel** between the 73 cities. There are 51 lines (34 by train, 17 by ship) and 13 airports: pick a departure from the station board,
climb aboard, and the landscape of that route rolls past your window, at the local time and in the local weather. A leg takes between two and ten
minutes; meanwhile the Lattice has signal aboard, so you can do everything else, or close the page and come back when you arrive.

![Six trips: Orient Express, Trans-Siberian, Pacific Queen, Casiquiare Riverboat, Iron Dragon, a flight to Los Angeles](docs/img/viaggi.png)

- **Who's aboard.** The people next to you are real residents, going somewhere for reasons of their own. Chat, buy them something, wander through the
  carriages. There are 64 scenes: a ticking suitcase, a game of chess, an emergency brake pulled in a tunnel. Each has two or three answers.
- **Checks.** Tickets, papers at the border, and people looking for whoever is carrying hot data. There are nine ways out, each with its risk written next to it.
- **Data in your head.** At the station, someone needs a courier. The data travels in an implant that holds 80, 160 or 320 gigs: you can push it to twice
  that, but you'll feel it. To deliver, you need three images you saw at departure, picked out of nine.
- **Twelve vehicles, twelve characters.** Each has its own pace, price and one perk: in a bunk you sleep and your heat drops, on the Trans-Siberian the tea is
  everybody's, on the ocean liner dinner is included, the cargo ship is cheap and hardly anyone asks for your ticket.
- **The album.** A postcard for every city, 36 things you only see in passing (and only if you tap them in time), vehicle pages, the lines you've taken.
- **The logbook.** Kilometers, hours, delays, expenses, fines, checks passed, loads delivered, and your last thirty trips one by one.

![Aboard the Lake Shore, on the way to Toronto](docs/img/en-travel.jpg)

![The twelve vehicles](docs/img/mezzi.png)

![Postcards from the album: ten cities and six things seen from the window](docs/img/cartoline.png)

### Airwaves

Radio is a way of playing in its own right: **listen, copy, get in, warn**. Your portable station works in the city you're in, and also aboard a train,
a ship or a plane, and what you hear changes with the place, the hour and the weather. Open it from Airwaves, from a city's street or from the electronics
shop. It's all made up, like the rest of the game: nothing written here is of any use outside it.

![Six stations: Rome, Tokyo, Stockholm, Rio de Janeiro, a train in the rain, a ship at night](docs/img/etere.png)

- **The receiver.** Five bands, 63 signals to recognize, each with its own shape on the waterfall. Set filter, gain and mode, record five seconds, and follow
  the signal with the knob if it moves. Quality decides how much you understand. Nobody has ever explained seven of those signals.
- **Copies.** Gates, garages, badges, transit cards, concert wristbands: thirteen kinds of code, with 28 ways to use them. The ones that change every time
  need two recordings. A real company's badge gives you a day as an operator in its systems; a transit card is worth a trip.
- **Pictures from the sky.** Satellites send them line by line: find the right width, the picture comes together, and you have to say what it is. There are sixteen.
- **Wi-Fi.** Every street has its own networks, belonging to the people who live and work there, from open ones to corporate ones. Seven ways in, from asking someone
  you know for the password to the evil twin; then a deduction game over the password. Inside there are eighteen devices, from the fridge to the elevator.
- **Bluetooth.** A square with whoever is really there at that moment and what they carry in their pockets: fourteen gadgets. Pair by following the channel hops. You can
  snoop, play a prank or give a warning: people carrying a tracker without knowing it are grateful.
- **Jobs.** Shops and residents ask for an audit, with written permission and a rule to respect. At the end you write the report: every flaw needs the right
  fix. Reputation opens up better work.
- **The fox hunt.** A hidden transmitter to find by crossing bearings on the map, and then it's up to you what to do about it.
- **The license and the numbers station.** An exam, a call sign, contacts all over the world and a confirmation card for every city. And a voice that reads five
  groups of digits every week: put together, they give the name of a place.
- **Who hears you.** Transmitting gets noticed. Overdo it and a gray van turns up, and you decide how to get out of it.
- **The bench.** Six antennas, four receivers, batteries, cards, six cases and six colors for the waterfall.
- **The diary.** Twenty-four statistics, the signals you know, pictures, cards, the bands you listen to most, dossiers and your latest notes.

![The wireless networks of Milan and Tokyo, and the ones aboard a vintage train](docs/img/wifi.png)

![Four squares: Lisbon, New York, Istanbul, Stockholm, with the gadgets of the people passing by](docs/img/bluetooth.png)

![The receiver in Lisbon](docs/img/en-radio.jpg)

### Pirate Radio

In Airwaves you listen; here you broadcast. An attic, a transmitter warming up, a microphone made from a phone handset: pick a name, a motto, a jingle and a frequency, and your station is **On Air**. What people hear is up to you, hour by hour.
It's all made up: nothing in there is any use outside the game.

![The studio in the attic, with the station on the air](docs/img/en-onair.jpg)

- **The schedule.** Twenty-four hours for weekdays and twenty-four for the weekend, filled in by tapping or dragging. Sixteen programs, from the wake-up show to night letters, and ten kinds of music. It runs by itself when you're away;
  a program you do often gets better, the same one all day wears people out.
- **The listeners are the real residents.** Each of the 365 has their own taste and their own day: whoever drives a taxi at night wants a voice, whoever is asleep hears nothing. If they like something they come back, and in time they become regulars.
- **The live show.** Three a day, forty-eight seconds at the desk: when a box reaches the line you press its key, the needle has to stay in the green, and a call gone wrong gets cut right away. The server replays the same game and gives the score.
- **The newsroom.** Up to three stories per edition: from the game's chronicle, the neighborhood, closed cases, stolen documents, or rumors that may be false. Tell them straight, carefully, inflated or with a covered source, and the consequences are real:
  for the companies, for the people you name, for you.
- **Mail and guests.** Listeners write in: they want a record, some advice, a greeting. What you promise on the air has to be kept. Anyone who trusts you enough can come to the studio, and brings along people from their trade.
- **The records.** Seventy, each with its own cover, from stalls, letters and swaps. Ten are one of a kind.
- **The Guard's circle.** The louder you broadcast from the same spot, the tighter the circle gets on the city map. Lower your voice, move, light up a decoy, put someone at the window, or let the station go quiet by itself. If they knock, you choose how to get out of it.
- **Eight places.** Attic, basement, trailer, closed factory, boat, rooftop, bell tower, water tower: each with its own reach and its own risk. Four pieces of gear to improve, up to four relays, shortwave, and a studio to furnish.
- **The other stations.** Eight of them, from Amsterdam to Tokyo, each with its own character. Greet them, needle them, swap records, twin up. The chart closes every week and includes other players' stations. Anyone looking for them will find them on the Airwaves receiver.
- **You can really hear it.** The browser composes the music on your schedule, genre by genre, and it can keep you company while you do something else.
- **The logbook.** Listeners hour by hour, programs, music, cities, live shows, news and every time someone knocked. And 224 achievements.

![Eight places to broadcast from](docs/img/radio-studi.png)

![The circle tightens: Rome, Tokyo, Paris, Istanbul](docs/img/cerchio.png)

![The seventy record covers](docs/img/copertine.png)

### The Switchboard

At the end of a hallway sits an old telephone board: thirty-two lamps, sixty plugs, a smell of warm dust. Switch it back on and you can call the residents and **talk to them live**. You choose who to pretend to be, what you want to find out, and when to hang up. It's all buttons, and it's all invented: nothing written there is of any use outside the game.

- **Whoever is around picks up.** The 365 residents keep their own hours, and you see where they are while they talk. If they can't answer, you get the machine.
- **Sixteen voices, nine reasons.** The wrong number, the parcel, the survey, the horoscope, the choir looking for a bass, or just your own voice. Six come for free; people of the right trade who trust you teach you the others.
- **Read what's underneath.** People vent, doubt, brag, hurry or go quiet. You answer in five ways, and both the moment and their temperament matter. Trust and suspicion rise together: at full suspicion that voice is burned in that city for three days.
- **Lamps, jobs, shifts.** Twenty-three stories call in on their own. Residents ask for calls made a certain way, one tough number changes every week, and twice a day you can work a one-minute shift at the plugs, sending callers to twelve destinations.
- **Someone may be listening.** Calls that go wrong make noise, and the Guard can get on the line. Move the plugs, go quiet, or put on a deadly boring performance.
- **It feeds everything else.** What you learn ends up in people's files, agency cases, sites and radio news. There's a room to furnish, a full record of every call, 116 lines to collect and 212 achievements.

![A live call: where they are, what they say, the two bars](docs/img/en-call.jpg)

![The board, with lamps, jobs and the tough number](docs/img/en-switchboard.jpg)

### The Van

There's an old bread van in a yard, and the keys are in the oven. It becomes whatever you need: a workshop, a home, a darkroom. You fit it out slot by slot, paint it and drive it from city to city. And when it stops, with the right sign on its side, nobody wonders what it's doing there. It's all buttons, and it's all invented: nothing written there is of any use outside the game.

- **Eight models, thirty-eight parts.** From a three-wheeler to a retired ambulance, each with its own character, its own parts and its own paint job. Haulers need empty slots, watchers need all the others, and ten pairs of parts work better side by side.
- **Paint, wheels, signs, stickers.** Twenty colors, nineteen patterns, six kinds of wheels, and fifteen signs that are convincing in some places at some hours.
- **Ninety-five roads.** They connect all 73 cities across fourteen landscapes, with local time and weather. Drive yourself and the server replays the trip to score it, or take it easy and get there all the same.
- **Stakeouts.** Three a day, in eight kinds of places. The people walking by are the real residents, living their own day. A look, a line and a shot make a portrait, while the street grows suspicious and the Guard drives past. If someone knocks, answer to match your sign.
- **Jobs, encounters, records.** Rides, moves, fragile goods, portraits, twenty-six roadside encounters, a black box for every drive. Together with the magazine, that's 336 achievements.

**The other van.** There's a second one in the world, with a round face, three antennas and drawn curtains. John, Melvin and Ringo live in it and print *Tiratura Solitaria* (“Lone Print Run”). It's an homage: if you recognize them you'll know why, and if you don't, they're still three good people to spend a night with. The magazine comes out every two days and covers what really happens in the game. You can subscribe, track them down, knock, hear eighteen confidences, find the false line in the proofs, write stories from your stakeouts, deliver copies, and play a dice dungeon with a dragon at the bottom.

![A stakeout: the street through the window](docs/img/en-stakeout.jpg)

![The yard](docs/img/en-van.jpg)

![Eight covers](docs/img/copertine-rivista.png)

### The Trial

An arrest used to be a fine and a countdown. Now it opens a case: whatever the Guard took is seized provisionally, and you have seven days to walk into court and win it back. If you've stayed out of trouble there's still plenty to do. The procedure is invented and it's all buttons: nothing written there is legal advice.

- **Read, and find what doesn't add up.** Each witness says four things. One may be false, and a single exhibit in the file disproves it: a weather bulletin, a vet's receipt, an attendance sheet. Match the right line to the right exhibit. Press anyone who stays vague, and ask honest witnesses nothing at all.
- **The jury.** Seven real residents of the city, each with their own temper. You can reason, move them, lighten the mood or quote the law, and no tone pleases everyone. Four votes win.
- **Nine lawyers, eight judges, eight outfits.** From a free court-appointed defender to a former prosecutor, each lawyer has one move per hearing. Judges have their quirks and a limited supply of patience.
- **Before and after.** Prepare with witness lists, expert reports and character witnesses, or negotiate a deal. After a conviction, choose between the fine, community service and an appeal. If you never show up you lose what was already seized, and nothing more.
- **Other people's cases.** Three a day, for the defense or the prosecution, with twenty-eight stories and the truth revealed at the end. There's also daily jury duty, and a weekly famous case with a leaderboard.
- **Red and blue.** Blue players can file a brief against anyone standing trial.

Records and 220 achievements included.

![A hearing](docs/img/en-hearing.jpg)

![The courthouse hallway](docs/img/en-court.jpg)

![Four courtrooms](docs/img/aule.png)

### Double Life

An identity is a name, a trade, a face and a dozen things to tell the same way every time. You invent one in the Identities tab, take it out into the world, and hold it together from memory: residents remember what they heard, and people who know each other talk.

- **Being born.** Pick a name, one of twelve trades, a face, an outfit, four facts and a habit. The other eight answers come into being when someone asks, and from then on they're true. The first identity is free, and you can keep three.
- **Going out.** Five outings a day, in eight places. Real residents ask about you or your trade, or wait to see how you behave. The file stays home while you're out; at most, there's a crib note up your sleeve.
- **Red threads.** If two people who know each other heard different stories, a countdown starts. Get to the one with the wrong version first. Matching stories make an identity more solid.
- **Getting recognized, getting burned.** Deny it, invent a cousin or tell the truth. At a hundred suspicion you have a day to vanish, confess or swear you're twins.
- **Invitations.** Twenty-four evenings, three a day, better paid and harder. Half of them expect a specific trade.
- **Wardrobe, habits, papers.** Twelve faces and eight disguises make ninety-six portraits, with ten outfits, a daily ritual and increasingly convincing documents.
- **Elsewhere.** The right trade makes you less noticeable at sites, more credible on the switchboard and safer at borders. If a visit goes wrong, the blame can stay with that name.
- **Two Faces.** Once a day, several people describe someone and two of the memories can't both be true. Find them, then warn that person or report them.

Records and 236 achievements included.

![The dressing room](docs/img/en-dressing-room.jpg)

![An evening at the corner bar](docs/img/en-outing.jpg)

![Eight places to be somebody else](docs/img/posti.png)

### The Logbook

How many steps, how many doors, how many credits: the Logbook tab keeps count, and turns it into a place to be. Nothing is made up: if there's a number, it happened. Counting starts on the day this version arrives.

- **The instrument room.** Ten spots on the wall and fourteen devices, from the needle gauge to the desk orrery. Choose what each one measures (twenty-five measures and seven live readings), over how long, in which of eight finishes and where it hangs. Three are free.
- **Calibration by ear.** After six days an instrument starts getting its sums wrong. Listen to two sounds: the further apart they are, the faster they beat. When the beat disappears, it's calibrated. You can read the beats by eye too.
- **Black boxes.** Every connection leaves a tape: the route on the world map, the monitor climbing back, and what you did, second by second. Pause it, scrub it, speed it up.
- **Trends and accounts.** Day by day and hour by hour, up to a year, with credits split by where they came from and where they went. Every chart works from the keyboard, opens as a table and exports to CSV.
- **Records and style.** Sixteen records, and eight directions that say what type you are.
- **Against myself.** Your opponent is your own average week. Plus three questions a day to answer by eye.
- **The bulletin.** It comes out on Monday: a headline, a few lines and the week's numbers next to the previous ones.
- **The Lattice.** The war, trust in the Watch, the stock market and everyone's connections over time, your place in four rankings, and a comparison with whoever you like.

140 achievements included.

![The instrument room](docs/img/en-logbook.jpg)

![A black box](docs/img/en-black-box.jpg)

![Fourteen instruments](docs/img/strumenti-registro.png)

### What the weather does

The Lattice has an atmosphere. Highs and lows travel around the world with their fronts, and every city gets the weather it's due. It isn't a backdrop: those who look before going out get there first.

- **The weather matters.** Snow, fog and storms slow trips and the van, each in its own way: fog holds up planes, wind holds up ships, snow holds up trains. Weather disturbs shortwave, brings listeners to pirate radio and changes the day of whoever is out on the street. Where there's a warning, systems are watched a little less.
- **The rooftop.** Twelve instruments to buy and keep in order, nests, ice and cobwebs included. They make your forecast sharper. And weather balloons, which then land on somebody.
- **The chart.** From yesterday to three days ahead: sky, pressure, degrees, rain and wind. Compare your forecast with the Office's.
- **Forecasts for sale.** Twenty-six clients, from brides to balloonists, with nine kinds of question. Say how sure you are, and they pay accordingly.
- **Look up.** Sixteen clouds to call by name and thirty-four sights to find, each with its own card.
- **Storms.** Chase them across a map of fields and roads: two probes to drop, three photos, and hail to avoid.
- **Warnings.** The residents get busy and so can you, with thirty-three things to do, some of them selfish. If nobody moves and the warning is red, the city goes dark.
- **The almanac.** Sixteen sayings to test against real data, thirty days of pen recordings and the world's records.
- **On the Lattice map**, the Weather button shows clouds, fronts, lightning and warnings.

188 achievements included.

![The rooftop](docs/img/en-weather.jpg)

![The weather chart](docs/img/en-weather-chart.jpg)

![Sixteen clouds and thirty-four sights](docs/img/figurine-cielo.png)

### The sky above

Twenty-one satellites travel over the cities of the Lattice, with real orbits and real schedules: the lower they fly the faster they go, and each one passes over your house when its time comes. All you need is a roof, an antenna made of two rods, and some patience.

- **The pass timetable.** Every city has its own: who's coming, when, how high, and whether you can see it with the naked eye. Travel, and you'll hear others.
- **Receive by hand.** Half a minute, horizon to horizon: the antenna follows the dot, the knob follows the sliding voice. What you catch, line by line, is what you see. Or book a recording and let the tape do it.
- **Ten pieces of gear**, from a V dipole to a pizzeria's old dish. Storms and a restless sun reach the antenna too.
- **Clouds** for the Weather Office, which also sharpen your own forecasts.
- **Photographs in strips** to put back together. Then you count what's there, in one of twelve places, and decide what to do: sell them, send them to the papers, warn whoever lives there, keep them.
- **Voices.** Radio amateurs on the other side of the planet, phone calls that dropped halfway, and the Belvedere: three people, six portholes and a lettuce.
- **The silent ones.** Five satellites nobody listens to any more. Read the telemetry, find the fault in what's left of the manual, send one command per pass. Whoever wakes one names it, for everybody.
- **The numbers.** On shortwave, eight voices take turns reading digits. You copy them in pencil, with or without sound. The codebook pages have ended up in the strangest places, and what the sheets say comes out one at a time.

160 achievements and two feats included.

![The roof at night](docs/img/en-orbits.jpg)

![Following a satellite across the dome of the sky](docs/img/en-orbits-antenna.jpg)

![The postcards of twenty-one satellites](docs/img/cartoline-satelliti.png)

### The robot

Under the bench there's a box: a can, two forks, some castors. Put together, it stands up. After that it needs a name, and from then on there's somebody at home.

- **Fifty-six parts** for seven slots: head, body, legs, arms, eyes, voice, battery. They turn up out exploring, in dumpsters, at the repair bench and at the League, in five grades and twelve paints. You see every one of them on the robot; they wear out, and you fix them.
- **Twelve quirks** you discover by living together: it limps, it hums, it gets spellbound. Each has a good side. You can remove them, but then you miss them.
- **It asks questions.** Where the light goes when you switch it off, whether stairs go more up or more down. The answers stay with it: its character, one of sixteen, comes from you.
- **Six errands**: guarding the gateway, where it slows down whoever breaks in and remembers their face; keeping a lookout in front of a building, and coming back with the patrol rounds; hunting for parts, visits, deliveries, walks. And stakeouts in the van.
- **Ten places where you don't fit**: air ducts, cellars, a museum at night, a decommissioned ferry. The floor plan changes every day and in every city. You queue up the commands, then watch: it carries them all out, even when it shouldn't.
- **The Tin League.** Three moves a round, chosen before you see the other side's. Eleven new opponents every week, eight styles to figure out, and other players' robots. The trophy is a colander.
- **A shelf** with forty keepsakes that are no use at all, twenty notes written for somebody else, a diary it keeps by itself. And a few memories it shouldn't have.

228 achievements and one feat included.

![At home](docs/img/en-robot-home.jpg)

![Out exploring, with a queue of commands](docs/img/en-robot-trip.jpg)

![The fifty-six parts](docs/img/robot-pezzi.png)

### The numbers stations

At night, on short wave, somebody reads out digits in groups of five. It really happens, it has for decades, and hardly anybody has ever explained why. The **Numbers** tab holds a room with a receiver: you start by turning the dial.

- **Forty networks on the air, never the same.** They appear, change and vanish by themselves, combining 18 voices, 12 languages, 10 signature tunes, eight ceremonies, 14 calendars and nine ways of changing frequency, in six grades of rarity. Whoever files one first may name it, for everybody.
- **Short wave behaves like short wave.** Low frequencies travel far at night, high ones by day; sun, season, storms and distance decide what you hear, and from where.
- **Copying is a gesture.** The signal drifts and your hand follows it. What gets away stays a dot, until the repeat comes round.
- **Predicting.** The calendar fills up with receptions: from those you work out the days, the time, the frequency. You set the recorder, and the next day you see who was right.
- **Finding where they speak from.** Every sheet gives a direction, with its margin of doubt. Borrow the ears of ten other cities and the bands begin to cross. Then there are the details that slipped past the microphone: a rooster, a train, a bell.
- **Making sense of the code.** There are seven ways in at the table, each a game of its own, all born of human error: a code used properly can't be broken. If you manage it you read the messages, go and see for yourself, and decide what to do about it.
- **A Circle of listeners** with notebooks, shifts and a bulletin, at work even when you play alone.
- **Twenty-four true cases** in a separate cabinet, each with what is known, what is believed, what is still open, and the source. The game stops there.

264 achievements and one feat included.

![The listening room](docs/img/en-numbers-room.jpg)

![Keeping a hand on the drifting signal](docs/img/en-numbers-copy.jpg)

![Every network has its own postcard, made from what is known about it](docs/img/numeri-schede.png)

![The cabinet of true cases](docs/img/en-numbers-archive.jpg)

### Slow-scan pictures

Some people transmit photographs with a whistle: one line at a time, a minute to a picture. It really happens, and has since the late Fifties. The **Pictures** tab holds a studio with a monitor, a light table, a camera and a line to hang the prints on.

- **Around forty stations at a time, never the same.** Sixteen kinds: private people, lighthouses, a polar base, a ship, a school, a press agency, an observatory, a cat collector. Each has its own hours, one of twelve formats, its own frame and one of 24 flaws.
- **Receiving is a gesture.** The picture comes down while the tone drifts: keep it between two brackets. The narrow filter takes away snow, and colour. What is missing comes back by merging another reception, and the monitor can stay on overnight.
- **The light table.** Pick the format, if the header wasn't heard; straighten the picture; put the edge back where it belongs.
- **Reading, in seven ways.** The light, the weather, the streets, the slant, the hands it went through, the redone patch, the tint that hides something else. The answers rule out cities one after another, until you can name the one they transmit from.
- **Transmitting.** A card made by hand, the sky, the street, your own room, the robot, a photo from the phone. First you ask whether the frequency is free. Whoever is watching answers and sends one back, and in time becomes a correspondent with tastes of their own. You also receive other players' pictures.
- **What you see is the game's own world:** 73 cities with their time and weather, shops, people, animals, plus 48 subjects drawn for the occasion.
- **Thirty sets** with certificates, a weekly exhibition, and the odd picture somebody would like back.
- **Twenty true cases** in a separate cabinet, each with its source.

268 achievements and one feat included.

![The studio](docs/img/en-pictures-studio.jpg)

![A picture coming in, and the tone to keep between the brackets](docs/img/en-pictures-receive.jpg)

![The correspondents](docs/img/en-pictures-pals.jpg)

![The forty-eight new subjects](docs/img/en-pictures-subjects.png)

### Air traffic

Every aircraft tells everyone its name, all the time: it really happens, and anyone who cares to can listen. The **Traffic** tab is an attic with a round screen, an aerial, a skylight and a notebook.

- **A sky that is always different, and comes back.** 64 models in 14 families, 40 airlines, 26 jobs, seven liveries. Thousands of machines grow from the seed, each with a life of its own: the code never changes, everything else does. You can follow one for years, on the blackboard.
- **Locking on is a gesture.** The aerial chases the aircraft while the messages overlap: you listen to one at a time, and you want code, name, altitude, heading and destination.
- **The skylight.** Whoever passes close by can really be seen, with the city's own time and weather. You recognise them by shape, or by sound in fog, and you photograph them.
- **The cases.** When the paper and the sky disagree, you open a file. Eight readings (the path, the register, the twin code, the delay between three roofs, the echo, the wind, the blot, the drawing) and six verdicts. It is nearly always a fault, and crying fake costs you trust.
- **Lights in the sky.** Now and then somebody says they saw something. Eight tests, a few hours of night, fourteen explanations. And “don't know”, which is an answer too.
- **The roofs.** You rent receivers near and far: three can measure, and one in another city lets you hear the sky over there. You can rent out your own.
- **Calls for help.** Sometimes somebody up there needs a calm voice. Everyone always ends up on the ground, in one piece.
- **It touches the rest of the world.** The Guard's helicopters, company deals and the Exchange, people who travel, people who live under the flight paths, the robot at the window.
- **Thirty sets**, ten pieces of gear, six ranks, and **thirty true cases** in the archive, ten of them about lights in the sky, each with its source.

308 achievements and one feat included. It is all invented: no real flight data, no links to outside services, and you only ever listen.

![The attic](docs/img/en-traffic-attic.jpg)

![Somebody passing the skylight](docs/img/en-traffic-window.jpg)

![The notebook](docs/img/en-traffic-notebook.jpg)

![A light in the sky](docs/img/en-traffic-light.jpg)

![The sixty-four models](docs/img/traffico-aerei.png)

### The listening room

Here plenty of people talk to each other, and they don't know anyone is listening. In the **Listening** tab the game isn't reading the words: it is working out who they are, and then telling somebody while knowing how sure you are.

- **The envelope.** Somebody wants to know who is talking in secret in a city, from where, what they are planning and when. Accept, refuse, or ask why. A short file takes ten minutes, a big one takes days.
- **The chain.** Six slots and 22 parts: aerials, cables, filters, receivers, recorders. There is no best combination: whatever hears far away is deaf up close.
- **The night.** A paper roll holding a whole night of marks. You pin the right ones, comparing them with the sample.
- **The hands.** Everyone keys in their own way: long dashes, wide pauses, a stumble. Names change, the hand stays.
- **The corkboard.** One string for every call, and the shape tells you who is in charge. On the map you cross the bearings taken from friends' balconies.
- **The useless story.** You tell a harmless one to a single person and wait to hear it come back. Sooner or later, though, they notice: they change names, go quiet, put on an act.
- **The report.** Four sentences, and next to each one of seven words, from “almost certain” to “almost ruled out”, with its number. A few hours later the world answers. It pays to be sure when you are right, and careful when you couldn't know. “I don't know” is always worth something.
- **The curve.** When you write “likely”, does it really happen seven times out of ten? The game remembers.
- **It is nearly always a funny story.** Twenty-four reasons to talk in secret, from smuggled cheese to a surprise party. And sometimes it is nobody at all: it is an oven.
- **Company.** Three people on duty who give their own estimate, a cat, a coffee pot, and one search a week for everybody. It works just as well alone.
- **Twelve lessons** in a case, **thirty sets** and **twenty true cases** in the archive, each with its sources.

312 achievements and one feat included. The nets and the people in them are invented: the game connects to no real radio, and never reads players' messages.

![The Listening Room](docs/img/en-listening-room.jpg)

![The room on a rainy night](docs/img/sala-notte.png)

![The corkboard: who calls whom](docs/img/en-listening-corkboard.jpg)

![The report, and how sure you are](docs/img/en-listening-report.jpg)

![The listening chain](docs/img/en-listening-chain.jpg)

![The twenty-two parts](docs/img/sala-pezzi.png)

Some of the ideas here, such as the chain you assemble and the full loop from request to answer, come from [Game_SIGINT](https://github.com/YD1RUH/Game_SIGINT) by YD1RUH (MIT licence): thank you. Code, text and drawings are all AETHER's own.

### On Site

There's a building behind every node, and now you can walk into it: **384 real buildings in 73 cities**, plus 66 computer halls underground. You see them from
above, with the rooms of their trade, guards with flashlights, cameras sweeping. Time only passes when you move: you can stop and think, close the page halfway through
and pick up the next day. Open it from On Site. It's all made up: nothing written here is of any use outside the game.

![Six buildings: a casino at night, a clinic by day, the stock exchange during a chase, a school, an underground computer hall, a hotel during a guard shift](docs/img/sedi.png)

- **Thirty trades, thirty different places.** The casino never turns off the lights, the library's wooden floor creaks, the power station's noise covers your steps, banks have
  beams across the hall and the pawnshop has a dog. Ten floor plans, fifteen kinds of room, 113 pieces of furniture. A building always keeps the same plan: come back and you already know it.
- **Night and day.** The hour is the city's real one. At night there are only the guards; by day the people you know are at work, and you get by with an excuse and the right outfit.
- **Seeing, hearing, hiding.** Whoever looks has a cone, whoever listens has a radius, and the dark halves everything. There are wardrobes, hampers and air ducts. The alert
  rises when something doesn't add up, and if the alarm goes off, help comes from outside.
- **Doors and locks.** Keys, badges, keypads to work out from the worn keys, three-dial safes to listen to. Or you wait for somebody else to open up.
- **Ten tools and five outfits.** Coins to roll, spray cans for the cameras, chamomile for the night shift, treats for the dog. An outfit opens some rooms and gives you away in others.
- **Talking.** Ten ways to strike up a conversation, and six ways out when they catch you: run, find an excuse, count on a friendship.
- **The prize piece.** Every trade has one, in a display case: thirty trophies, each with its story. Sell them, return them in an envelope, or keep them on the shelf.
- **Before going in.** Stake the place out, ask someone who works there, or look from the Lattice: you come back with the plan, the rounds, the shifts, a code or a badge.
- **Commissions.** Residents who want something of theirs back: a notebook, page four of a contract, a cat's health booklet.
- **Authorized tests.** A company asks you to try its security, with written permission. Note the flaws, then write the report with the right fixes.
- **Guard shifts.** A night on the other side, with the flashlight and the keys: someone got in, and you have to find them before dawn. Then it's up to you what to do about it.
- **The log.** Thirty-two entries, how you get in, how it ends, the cities, and your latest runs redrawn on the blueprint, step by step.

![A bank branch in Dhaka by day, with the right jacket](docs/img/en-site.jpg)

![A night on guard at Traffic Control](docs/img/ronda.jpg)

### Snapshots

The phone in your pocket has **Windowsill** on it, where people hang photos of their day: about 320 a day, from 73 cities. They aren't random pictures: whoever takes them is a resident
who really is there at that moment, at that hour, in that weather. Open it from Phone, from a city's street or from a person's card.

![Twelve photos from Windowsill: streets, tables, animals, a train window, four booth photos, rooftops, a bar](docs/img/davanzale.png)

- **The wall.** The whole world, people you follow, your city, your own. Leave hearts, comment in whatever tone feels right, and after a few kindnesses you really get to know each other:
  they end up in your contacts, with everything that follows.
- **What wasn't meant to be seen.** There are 38 objects on people's tables, and seven of them spell trouble: a password on a sticky note, a badge, the guard shifts. You find them with the lens.
  Then you choose: warn the photographer, take advantage, or pretend you saw nothing. Warning people pays at least as well as exploiting them.
- **The camera.** The viewfinder looks at a living scene: the tram goes by, the cat stops, the light changes. Five stars take the right moment, composition, hour and film. Shoot in the
  street, from the rooftops, in open shops, and from the windows of trains, ships and planes.
- **Eight films and a telephoto lens.** Black and white, sepia, night, slide, neon, infrared, instant: each one is at its best with a different subject or sky.
- **What to do with them.** Hang them (three a day), deliver them to someone looking for just that, or send one to the show of the week. Before posting you can cover the faces: people who
  recognize themselves sometimes write, and not always to say thank you.
- **Three cases a day.** Where it was taken, whether the story adds up, who's in the crowd, which photo doesn't belong, which is the lost animal, what was retouched. You solve them by looking.
  And not everyone who asks “where do they live?” deserves an answer.
- **Messages.** People you've met, people who'd like to meet you, and a few who are pretending: prizes you never won, old friends with no name, links with one wrong letter.
- **The registry.** Eighteen counters, your audience day by day, the hours you shoot, stars, light, skies, films, the things you've captured, and an album with twenty-seven animals.

![The same street on eight films](docs/img/pellicole.png)

![A case: the crowd, and the face to find](docs/img/en-phone.jpg)

![Twelve tables: breakfast, a record player, a chessboard, a circuit board, a suitcase, an iguana](docs/img/tavoli.png)

### Broken Things

You have a bench, a soldering iron and a door that opens. People come in with things that no longer work: a 1962 radio, an orange television, an answering machine holding a voice that's gone.
Open it from **Repairs**.

![The twenty-four devices, from 1961 to 1989](docs/img/apparecchi.png)

- **Twenty-four devices, each with its own circuit.** Ten to seventeen parts, wired for real: if no current gets past the rectifier, everything after it stays dark. You switch it on, see what's
  missing, and work your way back to the culprit. Thirty-one kinds of part, six ways to fail.
- **The instruments don't hand you the answer.** The lens shows marks, the multimeter voltage, the oscilloscope the shape of a signal, your hand and ear the rest, the thermal camera who's running hot.
  Every reading takes minutes, and the customer is watching the clock.
- **Hands.** Replace, clean, adjust, resolder. Solder is a gesture: hold, then let go at the right moment, which changes from part to part. If you'd rather not, let your hand do it, no rush.
  Five devices hold high voltage: drain first, touch later.
- **Four kinds of job.** Repair; recover a memory and decide whether to look inside; just say what broke; or rebuild a device in the color and with the mod somebody dreams of.
- **You set the bill.** Full price, parts only, or nothing at all. People who go home happy remember you, and become someone you know.
- **What was left inside.** A note, a ring, a bug, an ant colony: twenty-six forgotten things, and each one asks for a decision.
- **The square and the dump.** Every city has a flea market, busier on its market day, with sellers, browsers and the real weather. You haggle, and three rare editions wait for a good eye.
- **The shelf.** What you repair for yourself can be sold, given away, used every day, painted and modded: twelve colors, sixteen stickers, 48 mods. The bench can be furnished too, down to the mug and the company.
- **The weekly challenge.** The same device with the same three faults for everyone: the fastest wins.
- **The registry.** Stars, hours, faults, parts replaced, shocks, leftover screws, how well you know each model, and the job diary.

![On the bench: the television's board, with the multimeter probes](docs/img/en-bench.jpg)

![The flea market in snow, rain, fog and sun](docs/img/mercatino.png)

![Four of the twenty-four boards: a synthesizer, a radiation counter, a console, a record player](docs/img/schede.png)

When you come back after an hour or more, a summary tells you what happened: account and heat, trouble, people, turf,
news. You can also opt in to notifications, per device: encrypted, a few a day, never at night, with no details on the
lock screen.

Some things in the world can be unsettling: no blood, no jump scares. In the Feed tab, under “Atmosphere”, you choose how
much: “full” or “light”, whenever you like.

![While you were away](docs/img/en-away.jpg)

![The Chronicle: news, law and checks](docs/img/en-chronicle.jpg)

![The phone book, in People: your nemesis, long operations, who you know in the systems](docs/img/en-people.jpg)

Also: dial-up **BBSes** (and your own, as sysop), **LatticeNet** IRC with bots, a virus lab with antivirus and
signatures, a stock market, crews, duels and trades, a black market and a fence, 4864 achievements in 1216 series.

Every achievement and every feat has its own pixel art **icon**: 4889 in all, no two alike. The frame's shape tells you the category,
its metal the tier, and the next one fills with color from the bottom up as you get closer.

![The 4889 achievement and feat icons](docs/img/traguardi.png)

![Career: each series, with the next tier filling up](docs/img/en-career.jpg)

## The Red Thread

You have an agency on the third floor, a glass door and a sign that flickers. Someone knocks and tells you about a matter that takes days: a missing necklace, a blackmail, letters with no signature, a person who never came back.
Open it from **Agency**.

- **Twelve kinds of case, three levels.** Theft, blackmail, anonymous letters, a mole, a scam, a sabotage, a disappearance, a will, whoever sends the flowers, someone locked up by mistake, noises at night, a double life.
  Forty-eight stories, four to six people at a time, five to seven days to close them. You have ten working hours a day, plus a coffee.
- **The people are real.** Each of the 365 residents has their own marks, and they never change: which hand they write with, what shoes they wear, what they smoke, what they smell of, who waits for them at home. What you learn stays
  in the card index and helps with the next case. If they're asleep, you wait; if they're traveling, they aren't there.
- **On the street.** You tail someone by keeping your distance: too close and they recognize you, too far and you lose them. When they're about to turn, you stop at a newsstand, behind a tree, in a phone booth. The street is
  the one in their city, with the current hour, weather and crowd.
- **At the window.** Twelve lit windows, only one is right, and the address tells you which. From the dashboard you watch other people's evenings and shoot at the right moment. You have three shots.
- **In the dark.** You search the scene with a flashlight for as long as the battery lasts, looking for whatever doesn't belong in that room.
- **The thread.** A trace and a mark, what someone says and what turns out, a reason and a motive: touch two things and say whether they agree or contradict each other. The notebook fills itself in, and you have fresh eyes six times a day.
- **Leads run through the rest of the game.** A system to open, a site to visit, a voice to record, a photo to take, a device to repair. If you'd rather not, you can pay someone to do it.
- **If you get noticed, whoever did it works it out,** and time gets shorter. Stories move on by themselves too: something happens every day.
- **You choose the ending.** A name, a how, a why. Then you can tell everything, go to the police, find an agreement, keep quiet, or get paid. A wrong name locks up the wrong person, and they'll remember you.
- **When you have five minutes.** Three odd jobs a day: follow someone, watch a window, search in the dark, recognize one face out of five.
- **The cold case.** One file a week, the same for everyone, to be solved with the corkboard alone. The top three win a prize.
- **The red thread.** Someone sends you clients and never signs. Behind each note there's a line about whoever writes them, and the name is already in your card index.
- **The office and the records.** Ten tools, thirty-one furnishings, twelve signs, a cat that doesn't help. The records count cases, stars, meters walked, threads tied and lies uncovered, and the ranking has eight rival agencies.

![The corkboard: traces, people and the thread](docs/img/en-agency.jpg)

![The streets: Tokyo in the rain, Paris, Casablanca, Stockholm in the snow](docs/img/pedinamenti.png)

![Four façades, four evenings](docs/img/appostamenti.png)

![Four offices: signs, curtains, walls and company](docs/img/uffici.png)

## Quick start

Requires Node 26 or later.

```bash
git clone https://github.com/Indr1d-C0ld/Aether.git
cd Aether
npm install
npm run dev        # game server (port 7077, --watch) + Vite (port 5173)
```

Open `http://localhost:5173`. For multiplayer, open a second private window and register a handle on the other side.
Production: `npm run build && npm start` (one Node process on port 7077). On a Debian server with Apache, `sudo bash deploy/balthasar/installa.sh` installs and updates it: it copies the world to `/var/backups/aether` first, and goes back to the previous code and world by itself if the new version doesn't answer.
Tests: `scripts/test-all.sh` (87 smoke tests,
each on a fresh world) and `node scripts/collaudo.ts` (simulated weeks of play with every system running); `node scripts/load.ts 25,50,100` measures the server under many simulated players. The full documentation, rules and design notes are in Italian: [README.md](README.md),
[DESIGN.md](DESIGN.md).
Type checks, the client build and the smoke tests also run on GitHub at every push.

## License

AETHER is free software under the [GNU General Public License v3](LICENSE). It is a tribute to *Uplink*
(Introversion Software) and contains no code or material from that game.
