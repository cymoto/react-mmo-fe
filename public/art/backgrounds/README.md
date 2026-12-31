# Screen backgrounds

Each screen (Home, Map, Inn, Quests, Expeditions, Mail, Barracks, Armory, Bazaar, Magic Academy, Temple, Info,
Settings, and Admin, which only the admin sees and which shares the Settings scene) shows a pixel-art scene behind its panel, dimmed so the text stays readable.

The drawn ones in this folder (`<name>.svg`) come from `scripts/draw-screen-backgrounds.mjs`
(each scene is in `scripts/screen-backgrounds/scenes.mjs`, the walls, floors and props they share in `pieces.mjs` there).
Don't edit them by hand: run `node scripts/draw-screen-backgrounds.mjs` after changing the script.

The code that picks each screen's picture is `src/ui/art/screenBackgrounds.ts` (and
`backgroundFiles.ts` beside it, which lists your custom PNGs). The tint and sizing are
`.screen-art` in `src/ui/page.css`. The fight card's backgrounds aren't here: it uses the
battle tile it's on (`public/art/tiles/`).

## Using your own picture

(Every other picture in the game is listed in [`../REPLACE-THE-ART.md`](../REPLACE-THE-ART.md).)

1. Draw a **PNG**, ideally **96 x 54 pixels** (any 16:9 size works). It's scaled up to the
   panel's width with hard pixel edges, keeping its shape, and sits at the top of the panel,
   so small pixel art looks right. On a long screen the rest of the panel below it is plain.
2. Name it after the screen, all lower case, spaces as dashes:

   | Screen | File |
   | --- | --- |
   | Home | `custom/home.png` |
   | Map | `custom/map.png` |
   | Inn | `custom/inn.png` |
   | Quests | `custom/quests.png` |
   | Expeditions | `custom/expeditions.png` |
   | Mail | `custom/mail.png` |
   | Barracks | `custom/barracks.png` |
   | Armory | `custom/armory.png` |
   | Bazaar | `custom/bazaar.png` |
   | Magic Academy | `custom/magic-academy.png` |
   | Temple | `custom/temple.png` |
   | Info | `custom/info.png` |
   | Settings | `custom/settings.png` |
   | Admin | `custom/admin.png` |

3. Put it in `public/art/backgrounds/custom/` (make the `custom` folder if it isn't there).
4. Run `npm run check-sprites`: it says OK, or WRONG if the name isn't a screen's, the file isn't a PNG or it isn't 16:9.
5. Run `npm run dev` and reload, or push to main for the live site. Your picture now shows
   instead of the drawn one. Delete it to go back.

Keep it fairly dark or low contrast: the game puts a dark tint over it, but a very bright
picture can still make text harder to read.
