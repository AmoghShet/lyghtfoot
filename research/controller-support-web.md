# Accept every device, let prompts follow

Compiled 2026-12-30 from two research note files. **Verified** means the researcher read the source; **reported** means secondhand; **inferred** means reasoning. The conclusions are sourced in the sections below.

## Conclusions

- The Gamepad API works in every target browser with no permission prompt or HTTPS rule. No browser reports a controller until a button is pressed on the focused page, so the start screen must take a controller press.
- Trust `mapping === "standard"` for positions. Xbox, DualShock 4, DualSense and Switch Pro get it in current Chrome, Firefox and Safari (Switch Pro on iOS: not confirmed). Anything else needs a rebind screen.
- Rumble is optional. iPhone, iPad and Firefox have none.
- **An open WebKit bug stops buttons 4–7 reporting on iPad in fullscreen.** Those are Lyghtfoot's shoulder bindings for jump, slide and sword; the face-button bindings the game already has are unaffected. Don't use the Fullscreen API on iPad.
- Family detection needs the vendor ID *and* name matching, because Chrome on macOS, Chrome on Windows (Xbox-type pads) and Safari report no vendor ID. Fall back to position names, and offer a manual button style.
- Sticks: scaled radial dead zone, a power curve on the overall magnitude, and look as degrees per second × frame time. Never multiply the mouse by frame time.
- The active device is the last one used on purpose. It switches prompts, cursor and touch overlay in the same frame, with a flicker brake. It never gates gameplay.

## The API works everywhere, after the first press

The core API has been Baseline since 2017 ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API), verified). The November 2026 spec has no secure-context rule ([W3C TR](https://www.w3.org/TR/gamepad/), verified); Firefox dropped its HTTPS restriction in 125 ([bugzilla 1870037](https://bugzilla.mozilla.org/show_bug.cgi?id=1870037), reported). `getGamepads()` stays empty until a button press or stick movement while the page has the user's attention, so a pad paired before load is invisible until its first press ([W3C TR](https://www.w3.org/TR/gamepad/), verified). The only events are connect and disconnect, so poll every frame ([web.dev](https://web.dev/articles/gamepad), verified).

| Platform | "standard" for | Rumble | Bugs that matter |
|---|---|---|---|
| Chrome desktop | Xbox, DS4, DualSense, Switch Pro via vendor tables; macOS uses Apple's GameController for Xbox and PlayStation ([Chromium](https://chromium.googlesource.com/chromium/src/+/main/device/gamepad/public/cpp/gamepad_features.cc), verified) | dual from 68, trigger from 126 ([BCD](https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/GamepadHapticActuator.json), verified) | macOS takes Home unless Chrome disables system gestures, which it does by default (same, verified) |
| Firefox desktop | Xbox, DS4, Switch Pro; DualSense from 152.0.2; no 8BitDo ([remap source](https://raw.githubusercontent.com/mozilla-firefox/firefox/main/dom/gamepad/GamepadRemapping.cpp), [bug 1849039](https://bugzilla.mozilla.org/show_bug.cgi?id=1849039), verified) | none shipped ([bug 680289](https://bugzilla.mozilla.org/show_bug.cgi?id=680289), verified) | older DualSense D-pad on `axes[4]` (verified) |
| Safari macOS | GameController "extended" pads ([WebKit](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/WebCore/platform/gamepad/cocoa/GameControllerGamepad.mm), verified) | dual from 16.4 ([BCD](https://raw.githubusercontent.com/mdn/browser-compat-data/main/api/Gamepad.json), verified) | no touchpad click or Share ([WebKit 288840](https://bugs.webkit.org/show_bug.cgi?id=288840), verified) |
| Safari iPhone/iPad | as macOS | none (BCD, verified) | **iPad fullscreen drops buttons 4–7, iPadOS 26.4–26.5, open** ([WebKit 311151](https://bugs.webkit.org/show_bug.cgi?id=311151), verified) |
| Chrome Android | tested list plus XInput Xbox types ([Chromium](https://chromium.googlesource.com/chromium/src/+/main/device/gamepad/gamepad_platform_data_fetcher_android.cc), verified) | Android 12+, two motors ([GamepadDevice.java](https://chromium.googlesource.com/chromium/src/+/main/device/gamepad/android/java/src/org/chromium/device/gamepad/GamepadDevice.java), verified) | B can trigger browser Back ([Medium](https://medium.com/@diekus/ready-set-gamepad-27ab8d1d25e6), reported) |

Browsers convert hat-switch D-pads and trigger axes only for pads in their tables ([remap source](https://raw.githubusercontent.com/mozilla-firefox/firefox/main/dom/gamepad/GamepadRemapping.cpp), verified), so one pad can be standard in one browser and `""` in another (inferred). For `""`, show a "press the button for Jump" screen saved in `localStorage` by `id` (inferred). An SDL-database remap library exists ([gamepad_standardizer](https://www.npmjs.org/package/gamepad_standardizer), reported) but adds weight and misses clones (inferred). Feature-detect rumble through `vibrationActuator.effects` ([web.dev](https://web.dev/articles/gamepad), verified).

## The id string names the family only sometimes

No controller-type API exists. W3C issue #199 proposes `vendorId`/`productId`/`name`; it is open, unimplemented and has no type field ([w3c/gamepad#199](https://github.com/w3c/gamepad/issues/199), verified). Chrome's generic id is `Name (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)`. Its macOS path gives `<name> (STANDARD GAMEPAD)`, and on Windows every XInput pad becomes `Xbox 360 Controller (XInput STANDARD GAMEPAD)`, both without IDs ([Chromium WGI](https://chromium.googlesource.com/chromium/src/+/main/device/gamepad/wgi_data_fetcher_win.cc), [Chromium mac](https://chromium.googlesource.com/chromium/src/+/main/device/gamepad/game_controller_gamepad.mm), verified). Firefox gives `054c-09cc-Wireless Controller`, not always zero-padded ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Gamepad/id), verified). Safari gives `<name> Extended Gamepad`, no IDs ([WebKit](https://raw.githubusercontent.com/WebKit/WebKit/main/Source/WebCore/platform/gamepad/cocoa/GameControllerGamepad.mm), verified). Vendors: Microsoft `045e`, Sony `054c`, Nintendo `057e` ([Chromium](https://chromium.googlesource.com/chromium/src/+/main/device/gamepad/gamepad_standard_mappings_mac.mm), verified). A DualShock 4 is often just "Wireless Controller", which only the vendor ID catches ([w3c archive](https://lists.w3.org/Archives/Public/public-webapps-github/2024Apr/0277.html), verified).

Babylon.js matches "xbox", "xinput", `045e` or `054c` ([Babylon](https://raw.githubusercontent.com/BabylonJS/Babylon.js/master/packages/dev/core/src/Gamepads/gamepadManager.ts), verified), so it misses ID-less PlayStation pads (inferred). Phaser does no detection ([Phaser](https://raw.githubusercontent.com/phaserjs/phaser/master/src/input/gamepad/configs/index.js), verified). Reliability: vendor IDs are reliable when present; names are fair for first-party pads on Apple; XInput clones read as Xbox, usually the right label (inferred, medium confidence). Players can remap buttons in iOS Settings ([Apple](https://support.apple.com/en-us/111099), verified), so a manual override is needed.

## Dead zone on the vector, curve on the magnitude, rate × frame time

Use a scaled radial dead zone: zero the stick below magnitude D, then stretch D…(1 − outer) onto 0…1 ([Microsoft](https://learn.microsoft.com/en-us/windows/win32/xinput/getting-started-with-xinput), [Sutphin](https://www.gamedeveloper.com/business/doing-thumbstick-dead-zones-right), verified). Per-axis dead zones snap to cardinals (Sutphin, verified). Inner sizes: 0.1–0.2 typical, with an OUYA pad needing 0.25 (Sutphin, verified); Unity 0.125 inner, 0.925 outer ([Unity](https://docs.unity3d.com/Packages/com.unity.inputsystem@1.11/api/UnityEngine.InputSystem.InputSettings.html), verified); Godot 0.2 against 0.062 drift ([Godot](https://docs.godotengine.org/en/stable/tutorials/inputs/controllers_gamepads_joysticks.html), verified); XInput 0.24/0.265 (Microsoft, verified). Drift varies per unit (Microsoft, verified), so expose a slider. The usual curve raises the post-dead-zone magnitude to a power of 2–3 ([Minimuino](https://github.com/Minimuino/thumbstick-deadzones), verified); Call of Duty's default is reportedly one ([Dot Esports](https://dotesports.com/call-of-duty/news/modern-warfare-aim-response-curve-types-explained), reported). Curving each axis separately bends diagonals (inferred).

Measured console turn rates near default run **70–273°/s**; Call of Duty ramps to full over 0.2 s, Halo roughly doubles over 0.4–1 s, Battlefield 3 has no ramp ([drstrangevolt, 2012](https://drstrangevolt.blogspot.com), reported). Community Apex setups use yaw 300–320, pitch 200–260, ramp off ([Dot Esports](https://dotesports.com/apex-legends/news/best-controller-settings-for-apex-legends), reported). Pitch at 0.7× yaw is one published choice ([PuniTy](https://www.gamedeveloper.com/design/punity-and-controller-support-getting-thumbsticks-to-feel-good), verified). Sensitivity should adjust by at least ±50% ([XAG 107](https://learn.microsoft.com/en-us/gaming/accessibility/xbox-accessibility-guidelines/107), verified). Modern AAA defaults in °/s: not found. A stick is a rate, so multiply by frame time; a mouse delta is a displacement, so don't ([Unity issue](https://issuetracker.unity3d.com/issues/mouse-look-script-is-frame-rate-dependent-in-the-urp-template-project), reported).

## The last deliberate input wins, with a brake on flicker

Unity switches when a device "receives input on a non-noisy, non-synthetic control", not when plugged in ([Unity](https://docs.unity3d.com/Packages/com.unity.inputsystem@1.11/api/UnityEngine.InputSystem.PlayerInput.html), verified). Unreal CommonUI adds thrashing protection (limit, window, cooldown), with no published defaults ([UE API](https://dev.epicgames.com/documentation/en-us/unreal-engine/API/Plugins/CommonInput/UCommonInputSettings), verified). Flicker comes from virtual cursors, trackpads acting as mice and spurious mouse moves ([UE forum](https://forums.unrealengine.com/t/how-to-stop-virtual-gamepad-cursor-rapidly-swapping-between-input-modes-with-common-ui/2016657), reported). Steam Deck review requires glyphs to match the input in use ([Steamworks](https://partner.steamgames.com/doc/steamdeck/compat), verified), so prompts change at once (inferred). Official thresholds: not found.

## Prompts without licensed art, a pause screen, a phone

Kenney Input Prompts (CC0, 1,500+ icons: Xbox, PlayStation, Switch, generic) ([itch.io](https://kenney-assets.itch.io/input-prompts), verified) and Xelu's prompts (CC0) ([thoseawesomeguys](https://thoseawesomeguys.com/prompts/), verified) are free. One mirror drops PlayStation shapes over trademark caution ([OpenGameArt](https://opengameart.org/content/free-keyboard-and-controllers-prompts-pack), reported); plain text names carry the least risk (inferred, not legal advice). Map by position ([W3C](https://w3c.github.io/gamepad/), verified); Nintendo prints B bottom, A right ([SDL3](https://wiki.libsdl.org/SDL3/SDL_GamepadButton), verified).

Pause: confirm on the bottom face button, back on the right (SDL3, verified); pause on Start, as in Mirror's Edge ([guide](https://www.magicgameworld.com/mirrors-edge-controls-guide-pc-xbox/), reported); single presses only (XAG 107, verified). Controllers don't auto-repeat ([Godot](https://docs.godotengine.org/en/stable/tutorials/inputs/controllers_gamepads_joysticks.html), verified): repeat after 0.4 s, then every 0.1 s, on D-pad and left stick, with one item always focused (inferred). Items: Resume, Restart, Settings, Controls. Never require buttons 16+ (Home, touchpad, Share), which the OS keeps or Safari hides (inferred).

Phones: iOS Safari and Android Chrome both expose Bluetooth pads ([WebKit 269292](https://bugs.webkit.org/show_bug.cgi?id=269292), [GamepadDevice.java](https://chromium.googlesource.com/chromium/src/+/main/device/gamepad/android/java/src/org/chromium/device/gamepad/GamepadDevice.java), verified). Xbox cloud hides touch layouts while a controller is in use ([Microsoft Learn](https://learn.microsoft.com/gaming/gdk/_content/gc/system/overviews/game-streaming/game-streaming-getting-started-with-touch), verified). So hide touch controls on controller input and restore them on the next touch (inferred). On Android, a `history.pushState` guard stops B leaving the page (Medium, reported).

## What this means for Lyghtfoot

All **inferred**. Thinnest: the dead-zone split, exact turn rates, turn-boost values and every switching threshold (no official figures exist). Strongest: dead-zone and curve shape, frame-time scaling, the switching rule, the iPad bug.

**iPad.** The build does not call the Fullscreen API (checked in `src/`); keep it so on iPad. A home-screen web app or full-viewport layout gives the space (whether home-screen mode hits the bug: not found). No runtime check works, because a dead button reads as unpressed. The face-button bindings already in the layout keep every action reachable if the bug strikes.

**Start and touch.** Show "Click, tap or press any controller button". A controller press reveals the pad and enters without pointer lock. The load-time touch check only seeds the device; then the overlay follows the active device.

**Sticks.**

| | Move | Look |
|---|---|---|
| Inner dead zone (scaled radial) | 0.20 | 0.15 |
| Outer dead zone | 0.05 | 0.05 |
| Curve | linear | exponent 2 on the magnitude, not per axis |
| Slider | 0.05–0.30 | 0.05–0.30 |

Dead zones enforce "nothing automatic": drift is a camera turning by itself. **Yaw 220°/s, pitch 150°/s**, close to today's 3.8 and 2.6 rad/s; multiplier 0.5×–2×; separate invert-Y. **Turn boost on, with an off switch:** +120°/s yaw only while the look stick is in its outer zone, starting 0.1 s after it arrives, ramping over 0.25 s, gone the frame it leaves. A 180° turn drops from 0.82 s to about 0.61 s. It doesn't break the rule: it scales a turn the player is already holding at full tilt and outputs nothing when the stick is centred. Aim assist or turning toward walls would break it.

**Switching.** Controller: a new press at value ≥ 0.5, or raw stick magnitude > 0.5. Keyboard and mouse: any key or button, or ≥ 8 px captured mouse movement within 100 ms. Touch: any touch. Prompts, cursor and overlay change that frame. Brake: more than 3 switches in 1 s holds the device for 1 s. Gameplay reads all devices every frame; today `src/input.js` ignores the controller unless it is active, so a gentle stick push under 0.5 does nothing.

**Layout and names.** Keep the current layout in `docs/05-controls.md` and `src/gamepad.js`: jump, slide and sword each on a shoulder and a face button. Jump/slide and menu confirm/back never share a context, so the duplicate costs nothing, and it already covers the iPad bug. Hold-to-restart and toggle slide are options only.

| Action (index) | Xbox | PlayStation | Nintendo | Unknown |
|---|---|---|---|---|
| Move / Look (axes 0–3) | Left / Right stick | Left / Right stick | Left / Right stick | Left / Right stick |
| Jump (4 or 0) | LB or A | L1 or Cross | L or B | Left bumper or bottom button |
| Slide, held (6 ≥ 0.5, or 1) | LT or B | L2 or Circle | ZL or A | Left trigger or right button |
| Sword (7 or 2) | RT or X | R2 or Square | ZR or Y | Right trigger or left button |
| Restart (8) | View | Create (DS4: Share) | − | Select |
| Pause (9) | Menu | Options | + | Start |
| Enter (0) / Back (1) | A / B | Cross / Circle | B / A | Bottom / Right button |

Detect in order: vendor ID from either format, allowing unpadded hex (`45e`, `54c`, `57e`; today's `padFamily` needs zero-padding); then names (`xbox|xinput`, `dualsense|dualshock|playstation`, `pro controller|joy-con|nintendo`); then Unknown. A "button style" setting (Auto, Xbox, PlayStation, Nintendo, Generic) overrides it. Whether every browser puts the Switch Pro's printed A at index 1: not found, so test on hardware. Rumble never carries information.
