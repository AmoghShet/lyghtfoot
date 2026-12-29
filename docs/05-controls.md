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
| Slide | Shift or C, held |
| Sword | left click |
| Restart | R |
| Pause | Esc |

Clicking the page captures the mouse pointer so that moving the mouse turns the view. Esc gives the pointer back.

## Touch

- **Left half of the screen:** a movement stick that appears wherever the thumb lands.
- **Right half:** drag to look.
- **Buttons under the right thumb:** Jump, Slide (held), Sword. A thumb that has pressed one of them can keep dragging to steer the view without lifting.
- **Top corner:** Menu and Restart.
- The game asks for the phone to be turned sideways.

## Controller

Read through the browser's controller interface, using its standard button layout. Both thumbs stay on the sticks: jump and slide sit on the left shoulder, as they do in other first-person movement games, and the face buttons do the same jobs for anyone who prefers them.

| Action | Xbox | PlayStation | Nintendo |
|---|---|---|---|
| Move | left stick | left stick | left stick |
| Look | right stick | right stick | right stick |
| Jump | LB or A | L1 or Cross | L or B |
| Slide (held) | LT or B | L2 or Circle | ZL or A |
| Sword | RT or X | R2 or Square | ZR or Y |
| Restart | View | Create | Minus |
| Pause | Menu | Options | Plus |

The bottom face button also enters the game from the menu.

Stick handling (`src/gamepad.js`): the dead zone is taken off the stick as a whole, not each axis; look uses a curve so small movements are finer; turning is 3.8 rad/s across and 2.6 rad/s up and down at full travel.

## Switching between them

- The device in use is the last one that did something deliberate: a key, a mouse press or captured mouse movement, a touch, a controller button, or a stick pushed past half way. A controller lying still with a drifting stick does not take over.
- Using a controller hides the on-screen touch buttons; touching the screen brings them back.
- Every prompt in the menu names the right button for the device in use, and changes the moment the device does.
- Controller prompts use the names printed on that controller (Xbox, PlayStation or Nintendo style), worked out from what the browser reports about it. An unrecognised controller gets plain descriptions ("left bumper").
- Going back to the mouse while the page does not hold the mouse pointer pauses the game, because the mouse cannot turn the view until the page is clicked.

How it is built: `src/input.js` gathers all three devices into one answer per frame (move, look, what was pressed) and owns the device in use. `src/prompts.js` holds the words for every device. Anything on the page that names a control is filled from that table. The player code never sees a device.

## Rules

- Nothing is automatic. One press does one thing.
- Timing is forgiven in small ways (a jump pressed slightly early or late still counts), never performed for the player.
- The same moves must be possible on every device.
