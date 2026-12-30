# Controls

The game is meant to be played on a desktop with keyboard and mouse, on a phone or tablet with touch, and with a controller on either. The player should never have to tell the game which one they are using.

## The actions

There are few of them, on purpose:

- move
- look
- jump
- slide (held)
- sword
- restart
- pause

Every wall move comes from combining these with where you are and where you look.

## Keyboard and mouse

| Action | Input |
|---|---|
| Move | W A S D |
| Look | mouse |
| Jump | Space |
| Slide | Shift or C: one press starts one slide; held to keep sliding |
| Sword | left click |
| Restart | R, pressed twice |
| Pause | Esc |

Clicking the page captures the mouse pointer so that moving the mouse turns the view. Esc gives the pointer back.

## Touch

- **Left half of the screen:** a movement stick that appears wherever the thumb lands.
- **Right half:** drag to look.
- **Buttons under the right thumb:** Jump, Slide (held), Sword. A thumb that has pressed one of them can keep dragging to steer the view without lifting; the first 16 px of movement are ignored so that a press alone never nudges the view.
- **Where they sit:** Jump is 88 px across, 100 px in from the right edge and 30% of the way up the screen, so a thumb on it has room to drag. Slide, the only held button, is nearest the middle. Sword is above Jump.
- **Stick:** full push at 56 px of travel; the first 10% is ignored; past full travel the base follows the thumb.
- **Look:** 0.0065 radians per px across, 0.7 of that up and down. No smoothing or acceleration.
- **Top corner:** Menu and Restart.
- The game asks for the phone to be turned sideways. On Android the first tap also goes full screen and holds the screen sideways. An iPhone gives a web page no full screen; adding the page to the home screen does.
- Jump gives a short buzz on phones that allow a page to vibrate (Android).

## Controller

Read through the browser's controller interface, using its standard button layout. Both thumbs stay on the sticks: jump, slide and sword sit on the shoulders, and the face buttons do the same jobs for anyone who prefers them. Jump is on the right bumper first, because slide is held with the left hand and a jump out of a slide should not need the same finger. The left bumper jumps too.

| Action | Xbox | PlayStation | Nintendo |
|---|---|---|---|
| Move | left stick | left stick | left stick |
| Look | right stick | right stick | right stick |
| Jump | RB or A (also LB) | R1 or Cross (also L1) | R or B (also L) |
| Slide (held) | LT or B | L2 or Circle | ZL or A |
| Sword | RT or X | R2 or Square | ZR or Y |
| Restart | View, twice | Create, twice | Minus, twice |
| Pause | Menu | Options | Plus |

The bottom face button also enters the game from the menu.

Stick handling (`src/gamepad.js`): the dead zone is taken off the stick as a whole, not each axis (20% for move, 15% for look, and full push is reached 5% short of the rim); look uses a squared curve so small movements are finer; turning is 220 degrees a second across and 150 up and down at full travel. Holding the look stick against its rim for more than a tenth of a second adds up to 120 degrees a second more, so turning right round does not take most of a second. Breaking a door gives a short rumble.

A controller always counts, whichever device the prompts are showing. A browser only reveals a controller once a button on it is pressed.

## Switching between them

- The device in use is the last one that did something deliberate: a key, a mouse press or captured mouse movement, a touch, a controller button, or a stick pushed past half way. A controller lying still with a drifting stick does not take over.
- Using a controller hides the on-screen touch buttons; touching the screen brings them back.
- Every prompt in the menu names the right button for the device in use, and changes the moment the device does.
- Controller prompts use the names printed on that controller (Xbox, PlayStation or Nintendo style), worked out from what the browser reports about it. An unrecognised controller gets plain descriptions ("left bumper").
- Going back to the mouse while the page does not hold the mouse pointer pauses the game, because the mouse cannot turn the view until the page is clicked.

How it is built: `src/input.js` gathers all three devices into one answer per frame (move, look, what was pressed) and owns the device in use. `src/prompts.js` holds the words for every device. Anything on the page that names a control is filled from that table. The player code never sees a device.

## Rules

- Nothing is automatic. One press does one thing.
- Restart throws away where you are, so it takes two presses within two seconds; the first shows a notice.
- Timing is forgiven in small ways (a jump pressed slightly early or late still counts), never performed for the player.
- The same moves must be possible on every device.

## Checking performance

Add `?stats` to the address to show frames per second, frame time and the number of draw calls in the corner.

## Settings

Two, in the pause menu, saved between visits (`src/settings.js`):

- **Look speed**, from 0.3 to 3 times, applied to mouse, stick and touch drag alike. Click or tap the buttons; on a controller, d-pad left and right.
- **Look up/down**, normal or inverted. On a controller, d-pad up.

## Not built yet

- The rest of a settings screen (field of view, switches for footstep bob, wall-run lean and speed widening, button layout).
- A rebinding screen. A controller that does not report the standard layout is read as if it did, so its buttons may be in the wrong places.
- Gyro aiming on phones.
