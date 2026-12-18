# Løkka Rush

Open LokkaRush.html in a WebGL 2 browser. No server or internet connection is needed. Race through ten lime gates in order. The timer starts with the first throttle or reverse input. Each arrow shows the turn to take at that intersection. Slow down before the gate and steer as it registers. Best times are stored locally in the browser.

Drive with WASD or the arrow keys. Hold Space to brake and turn more sharply. R returns you to the last gate while the timer keeps running. Escape or P pauses the game and lets you restart. On touchscreens use the on-screen arrows, R, and pause button.

## Development

Run `npm ci` and `npm run dev` for local development. Run `npm run build` to rebuild dist/ and the standalone HTML file.

## Geography

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/). The derived database is included as map.json under the same license. To regenerate it, download the [OSM XML extract](https://api.openstreetmap.org/api/0.6/map?bbox=10.749,59.917,10.77,59.93) and run `python3 extract.py map.osm > map.json`.

The map uses approximate local metres east and south of 59.924° N, 10.760° E. Roads, parks and building outlines follow the mapped geometry. Street widths, heights where missing, trees and façades are stylized. The closed-course game ignores traffic restrictions and elevation.

## Two players

Choose **Two players → Split screen** in the offline file or browser game to race on one keyboard. Red uses WASD, Space, and R. Blue uses the arrows, Enter, and M. The last two keys for each driver brake and reset the car. Escape pauses both views.

For two devices on the same trusted network, run `npm start` on the host computer and open [the local game](http://localhost:8080). Choose **Two players → Host race** and send the Wi-Fi invite URL to the other driver. If several addresses appear, use the host's address on the shared network. A localhost link works only on the host computer. The second driver can open the invite directly or visit the host’s IP address on port 8080, choose **Two players**, enter the six-letter code and select **Join race**. Uppercase and lowercase work. Red chooses **Start race** once Blue joins. Both players use the standard solo controls or touch controls on their own device.

The cars can pass through each other. The network race clock continues while the menu is open. The server records finish order when it receives the finish messages. Once both finish, Red can start a rematch. Leaving or refreshing closes the room for both players. Hosting is intended for trusted local players, with no public matchmaking or anti-cheat. Stop the server with Ctrl+C.

Run `npm test` to check room capacity, finish results, rematches and disconnects. After changing the game, rebuild it with `npm run build` and restart the server.

## Grünerløkka skole

In solo mode, pause and select **View school** or open the game with `#school` appended to the URL. Switch between the front on Toftes gate and an aerial view of the courtyard. Escape or **Back to race** returns to your car.

The custom landmark in school.js approximates the wings of [OpenStreetMap relation 13803838](https://www.openstreetmap.org/relation/13803838) and the four corner towers. Its procedural brickwork, slate roofs, vents and windows use [the school’s profile and photo](https://grunerlokka.osloskolen.no/om-skolen/om-oss/var-profil/) as reference. Heights, landscaping and play equipment are artistic approximations.

## Dælenenga and Grünerhallen

From the solo pause menu, choose **Dælenenga** for the pitch and aerial view or **Grünerhallen** for the rink and exterior. Direct links use `#daelenenga` and `#grunerhallen`. Use Escape or **Back to race** to resume.

The [football pitch](https://www.oslo.kommune.no/natur-kultur-og-fritid/idrett/idrettsanlegg/dalenenga-idrettsplass/) and [ice hall](https://www.oslo.kommune.no/natur-kultur-og-fritid/idrett/idrettsanlegg/grunerhallen/) follow their OpenStreetMap footprints. The seating, lighting, neighbouring multi-sport hall and rink interior are stylized. The glowing doors at Grünerhallen lead to a playable rink.

### Play hockey

Park at Grünerhallen, press **E** to get out and walk into a marked entrance. For a shortcut use the hockey option in the solo pause menu or open [the entrance](http://localhost:8080/#hockey). Walk forward or press **E** at the door.

Walk down the stairs with **W**. Press **E** beside the lime key card to unlock flight until the race restarts. Hold **Space** to rise and release to descend. Move with **WASD**. Walk to the bottom, land on the ice or choose **Play hockey** to start a match. Use **Escape** to go outside and fly around Oslo. Fly above a roof and release **Space** to land on it. Walk or crawl across the roof and hold **Space** to lift off again. Split-screen player two uses **O** to pick up the card and **Enter** to fly.

The same pickup gives you a rifle, a minigun and a grenade. Press **U** to throw the grenade and clear all three targets. It recharges in 1.6 seconds. Tap **A** for a rifle shot or hold **Y** for rapid fire. Hold **A** to move left as usual. On the stairs, shots automatically aim at the highlighted plate. One rifle shot or five minigun hits clears it. Outdoor shots are visual effects. Weapons stay holstered during hockey and driving. Split-screen player two uses **J** for the rifle, **I** for the minigun and **K** for grenades.

The card also unlocks the X3. Go outside and press **R** to return to the car. Hold **Space** to take off, steer with **WASD** and release **Space** to land on a nearby road. **Shift** brakes once flight is unlocked. Split-screen player two flies with **Enter** and brakes with **Right Shift**. Gates count only on the ground.

Choose **Easy**, **Medium**, **Hard**, **Extreme**, **Death** or **Hacker** before each match. Medium keeps the original opponent. Higher levels skate faster, anticipate your movement and shoot more accurately. **Play again** lets you pick a new difficulty.

On **Hacker**, hit the force field on the right goal three times. All three shots bounce back without scoring. Once the field breaks a slow rookie goalie takes over for the rest of the match. Aim for the corners.

You play in blue and attack the goal on the right. Skate with **WASD** or **arrow keys** and press **Space** to shoot or steal. The first to three goals wins. Choose a rematch or leave with **Escape**, **E** or **Leave ice**. Back outside, **R** returns you to your parked car.

Each player gets an independent match against the computer. In split screen use **WASD** and **Space** on the left, **arrows** and **Enter** on the right. Player two uses **O** to enter and leave. The solo race clock pauses on the ice. Multiplayer races continue.

## Drive to Blå

Pause solo play and choose **Drive to Blå** or open `#drive-blaa` for a separate four-gate drive from Markveien. Turn right onto Nordre gate, cross Akerselva and turn left onto Brenneriveien. The finish is at the street end of the pedestrian approach to [Blå](https://www.blaaoslo.no/kontakt-oss). Arrival opens the entrance and riverside views. **Back to race** returns to the original time trial. To preview the venue directly, use **View Blå** or `#blaa`.

The extended street network is also open in multiplayer. The venue footprint, riverbanks and streets are based on OpenStreetMap. The façade artwork and decorations are original, stylized interpretations.

## BMW X3

The car uses the BMW X3 mesh and textures supplied in martin-game/assets/bmw-x3.glb. The source project's README credits [CadNav model 11112](https://www.cadnav.com/3d-models/model-11112.html) and marks the model for non-commercial use. The model is embedded in LokkaRush.html. The solo car is graphite, with red and blue variants in two-player races. The original arcade handling is unchanged.

## Exploring on foot

Press **E** or tap **Exit car**. A moving X3 brakes before the driver steps out. Use W/S or Up/Down to walk forward and backward, A/D or Left/Right to turn, and hold Shift to run. Walk back beside the car and press E to enter. Hold **V** on foot or in flight to see the driver from the front. The compass shows the distance and direction to the parked car. R returns you directly to your X3 from anywhere on foot. In split screen, Red uses E, left Shift and R. Blue uses O, right Shift and L on foot. M still resets the blue car while driving.

Press **M** to get down on your hands and knees. Hold **Up** or **W** to crawl forward and press **M** again to stand. Press **B** to dab. In split screen Red uses **C** and **B** for crawl and dab, and Blue uses **M** and **N**.

Walking is available in solo, split-screen and network play. Gates only count in a car, and a race clock that has already started keeps running. Entering a car or returning to it keeps your gate progress.
