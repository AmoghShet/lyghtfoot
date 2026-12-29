# Lyghtfoot

A first-person movement game set in a fog-bound gothic city at night. You run, slide, wall-run and climb across streets and rooftops; momentum is the point. It runs in a browser with no install.

**Play:** https://amoghshet.github.io/lyghtfoot/

This is a prototype. There is no objective yet: the current build is a sandbox for testing how the movement feels and how the city should be laid out.

## Controls

The game picks up whatever you are using and shows the matching prompts.

| | Keyboard and mouse | Phone or tablet | Controller |
|---|---|---|---|
| Move | W A S D | left thumb, left half of the screen | left stick |
| Look | mouse | drag on the right half | right stick |
| Jump | Space | Jump button | left bumper, or bottom face button |
| Slide | Shift while running | hold Slide | left trigger held, or right face button |
| Sword | click | Sword button | right trigger, or left face button |
| Restart | R | Restart button | View / Create / Minus |
| Pause | Esc | Menu button | Menu / Options / Plus |

Wall moves:

- **Wall run:** run beside a wall and jump.
- **Run up:** look at a wall, hold forward, jump.
- **Wall kick:** jump again in the air next to a wall.
- **Climb a gap:** between two walls, keep tapping jump.
- **Pull up:** hold forward at an edge within reach.

## Run it locally

```bash
python3 serve.py
```

Then open http://localhost:5173. There is no build step; the page loads its one dependency (three.js) from a CDN.

## Tests

```bash
npm test
```

Plain Node, no dependencies. The tests drive the movement code with scripted input and check both the moves and the routes through the level.

## Where things are

| Path | What it holds |
|---|---|
| `index.html` | the page, start screen and on-screen controls |
| `src/tuning.js` | every number that affects how movement feels |
| `src/movement.js` | the player's physics |
| `src/street.js` | the level |
| `docs/` | design documents |
| `research/` | research reports the design draws on |
| `test/` | movement and level tests |

Start with [docs/01-vision.md](docs/01-vision.md).
