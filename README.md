# WoWsim99

WoWsim99 is the frontend for a World of Warcraft armory. Each visit opens a world picker. Midnight is retail, and Forever is classic progression from levels 1-60. After a world is chosen, the page loads that world's default character from the API and shows them on a cinematic sheet. If the live profile is unavailable, the sheet falls back to a labeled sample. An Ask panel answers gear questions for the chosen world and cites the guide it used.

Live app: https://www.wowsim99.app

API: https://github.com/themikeross-cyber/wowsim-server

## Features

- Midnight and Forever. The opening picker and the header switch both set the world. Midnight loads Digikaz on Thunderhorn. Forever loads Xaryu and hides the realm field. Search looks up a typed name in the current world. Midnight includes the selected realm slug. Forever sends the region and name only.
- Realm combobox. On Midnight, the realm field loads the realm list for US or EU. It shows realm names in a dropdown, filters as you type, and keeps the realm slug. Clicking or the keyboard can select a realm. Thunderhorn is preselected. If the list fails to load, typed text is turned into a slug so the field still has a value.
- Character sheet. The stage shows the character render returned by the API, which comes from Blizzard. The sheet also shows level, race, class, active spec, item level, stats, and specs.
- Gear. Equipped items sit beside the render, with item icons and quality-colored names and borders. Weapons sit below the stage.
- Ask the Armory. A question is sent with the current world. When a character is loaded, the question also includes that character's gear, stats, and latest sim, and the panel offers three one-click critiques. The answer includes a source line naming the guide document and section. If the guides do not cover the question, the panel says so.
- Accounts. Sign in is optional. The header has email sign-in and Battle.net sign-in. Search, the sheet, sim, and Ask work the same way without an account. A signed-in Battle.net account can open My Characters and load a Midnight or Forever character. Forever names use the character slug when one is present. History lists that account's recent searches and past sims. Signed-in character lookups and finished sims are saved to that history. Create account passwords are 10 to 128 characters. The account menu can delete that WoWsim99 account. The footer has a contact form and a short non-affiliation note.

## Components

- `src/App.jsx` owns the world picker, the header (region, realm, name, game switch, account, and API status), loading the default character, and the Ask panel.
- `src/Account.jsx` owns the Sign in modal, the account menu, the My Characters list, the History modal, the contact form, and delete account.
- `src/CharacterSheet.jsx` owns the sheet: identity, render stage, gear, stats, specs, and the shared gold frame.
- `src/RealmCombobox.jsx` owns the realm dropdown: loading the list, type-to-filter, selection, and the slug stored for the form.

## Design

The page is a dark, gold-framed armory. Cinzel is used for the wordmark and Inter for the body. The backdrop is a fixed image with a slow drift, a vignette, fog, and drifting embers. Gear and the sheet use a gold frame with SVG corner filigree, and the character stands on a rotating rune ring.

`prefers-reduced-motion` turns off animations and transitions, including the backdrop, the rune ring, and the realm dropdown.

Below 1024px the render stacks above two gear columns. At 900px and below, the header search wraps onto its own row. Below 640px the header and the gear stack into one column.

## Run locally

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env` and set `VITE_API_URL` to the API origin. The name of the variable is `VITE_API_URL`. No other frontend env vars are required.

`vercel.json` sends security headers on every route: HSTS, `nosniff`, frame denial, a strict referrer policy, a locked-down permissions policy, and a content security policy for this app, `https://api.wowsim99.app`, local API origins, Blizzard and Wowhead images, and Google fonts.

Other scripts:

```bash
npm run build
npm run preview
npm run lint
```

## Roadmap

Planned, not built yet:

- Item tooltips
- Gear swapping
- Sim result charts. Run Sim works for Midnight and Forever. Charts are not built yet.

## Screenshots

TODO: add screenshots of the Midnight sheet, the Forever sheet, and the realm combobox.

## Credits

Character data, item icons, and character renders come from Blizzard's official API. WoWsim99 is an unaffiliated fan project and is not endorsed by Blizzard Entertainment.
