# C0074 – MAX Enhancement: IRP Registration Alert Messaging

A clickable prototype of the MAX Check-In alerts for vehicles that have an IRP (apportioned) registration. Use the **View** menu at the top to switch between the three versions:

| View | What it shows |
|---|---|
| **Before – MAX today** | How MAX works today. Use the **Path** menu to choose the service and whether the vehicle has an ARO/SPI record. |
| **After – proposed, with decision tree** | The proposed alerts. A decision tree on the left shows where you are as you click. Pick one of the four paths at the bottom of the tree. |
| **After – improved wording** | The same flow and decision tree, with shorter, clearer alert wording and button labels. |

## Run it

Open `index.html` through any web server, for example GitHub Pages: Settings → Pages → deploy from the branch root. Opening the file directly from disk may block the inner pages in some browsers.

Test data only: a sample customer and sample VIN `SAMPLEVIN00000001`.

## Files

- `index.html`: the View and Path menus. It loads one of the three pages below.
- `before.html`: MAX today.
- `after.html`: the proposed flow with the decision tree.
- `improved.html`: the same flow with improved alert wording.
- `dc-lite.js`: the small script that makes the pages clickable. No other dependencies, apart from Google Fonts.
