# Frost City

![Night drive through downtown](docs/night.jpg)

An open-world 3D crime game set in a snowed-in city, running entirely in the browser. Steal cars, rob shops, fight gangs, lose the police and follow a story from one cutscene to the next. The whole game builds into a single self-contained HTML file.

| Menu | Driving |
| --- | --- |
| ![Main menu](docs/menu.jpg) | ![Driving through the city](docs/drive.jpg) |

## Features

- Open downtown with districts, traffic, a pedestrian crowd, a day and night cycle and changing weather.
- Cars with opening doors, damage and entry animations; police pursuits with a wanted level, roadblocks and a helicopter.
- A weapon wheel with firearms, melee weapons and explosives; fist fights, shoves and baton hits from police and street thugs.
- Shops with interiors, robberies, gas station hold-ups, jobs and gang turf.
- A story with cutscenes, dialogue and missions.
- Keyboard and mouse, or touch controls on phones.

## Build and play

Node 18 or newer is enough, the build has no dependencies.

```
npm run build
```

Open `dist/index.html` in a browser. Three.js (r128) and the Barlow fonts are loaded from a CDN, so the first start needs a connection.

## Controls

| Action | Keyboard and mouse |
| --- | --- |
| Move and drive | W A S D or arrow keys |
| Look | Mouse |
| Run | Shift |
| Jump, handbrake | Space |
| Enter cars and shops, start missions | E |
| Fire or throw | Left mouse button or G |
| Aim and zoom | Hold right mouse button, or Z; mouse wheel changes the zoom |
| Weapon wheel | Tab |
| Change weapon | 1 to 8, Q or mouse wheel |
| Camera distance in a car | Mouse wheel, + and - |
| Dance, horn, map | B, H, M |
| Cutscenes | Click or Space for the next line, Esc to skip |
| Menu | Esc or P |

## Project layout

```
src/
  index.html    page markup
  styles.css    interface styles
  core.js       renderer, helpers, materials
  city.js       city layout and buildings
  actors.js     characters, animation and car models
  game.js       player, pedestrians, traffic, crowd
  weapons.js    weapons, explosions, melee
  world.js      gangs, police, shops
  heat.js       wanted level and escalation
  story.js      cutscenes and missions
  hud.js        radar and on-screen display
  post.js       post-processing and atmosphere
  ui.js         menus, input and the main loop
assets/textures/   photographic detail maps used by roads, walls and snow
docs/              screenshots
scripts/build.js   assembles everything into dist/index.html
```

The scripts in `src` are not ES modules. The build concatenates them in the order listed in `scripts/build.js` and wraps the result in one function, so a declaration in one file is visible in the files after it, and the top-level `return` statements in `core.js` are intentional.

`npm run format` formats the sources with Prettier.

## Credits

- [three.js](https://threejs.org) r128, MIT license.
- Barlow and Barlow Condensed, SIL Open Font License, via Google Fonts.
- Textures are CC0 scans from [ambientCG](https://ambientcg.com) (Bricks051, Concrete034) and [Poly Haven](https://polyhaven.com) (clean_asphalt, snow_02, plaster_grey_04), resized to 512 px.
