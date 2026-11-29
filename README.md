# Skincare routine tracker

A mobile-first checklist for a four week face and body routine, then an ongoing week. It is a static site. Nothing you check is uploaded.

## Use it on your phone

Live site: https://aneltaigweh.github.io/skincare-tracker/

Add it to an iPhone Home Screen:

1. Open the link in Safari.
2. Tap the Share button.
3. Tap Add to Home Screen.
4. Tap Add.

Open the icon when you do the routine. After one online visit it can also open offline.

Each product how-to includes a short video. It starts muted. Tap for sound when you want the voiceover. If your phone asks for less motion, the clip stays on its poster until you press Play.

## Open it on this computer

Open `index.html` in a browser. There is no build step and no server is required.

A local server works too:

```bash
python3 -m http.server 8080
```

Then visit http://localhost:8080/

## Your data stays on this device

Checks and toggles are saved in this browser only (localStorage). They are not sent to a server.

Export a JSON backup from the Saved tab, and a CSV if you want a spreadsheet. Import the JSON file to restore the history. Clearing the browser, switching browsers, or losing the phone removes the checks unless you exported them.

## Publish on GitHub Pages

This repo includes a GitHub Actions workflow that publishes the site when `main` is updated.

1. Open the repository on GitHub.
2. Go to Settings, then Pages.
3. Under Build and deployment, set Source to GitHub Actions.

If GitHub Actions cannot be selected, set Source to Deploy from a branch, choose branch `main`, and choose folder `/ (root)`.

The public address is https://aneltaigweh.github.io/skincare-tracker/

The workflow file has to be on the default branch before GitHub will run it. Merging this project to `main` is what turns the workflow on.

## How the weeks work

Weeks are seven days from the start date you choose. The night schedule follows weekdays.

Week 2 uses the SA wash and AmLactin on Monday, Wednesday, and Saturday. The source guide says 2 to 3 nights and does not name the days, so the tracker uses those three spaced nights.

Week 3 uses BHA on Monday and Saturday. From week 4, BHA is Monday, Wednesday, and Saturday, and the SA wash adds Friday.

Optional Differin stays off until you enable it under Saved. It then appears on Tuesday and Thursday starting in week 8, and never on a BHA night.

## Tests

```bash
node --test tests/routine.test.js
```

General cosmetic guidance, not medical advice.
