# Microban I–IV for mobile

[Play Microban I–IV](https://jimmyzzt.github.io/microban-mobile/) in your browser. Open [the single HTML file](index.html) from a static web server. No browser extension or userscript is needed.

The page loads the PuzzleScript Plus engine and fetches each collection from its original source as needed. The original game supplies the levels, artwork, and rules. You'll need an internet connection when you first open the page or load a new collection.

## Controls

- On touch screens, each level opens fitted to the screen. Swipe and release to move one tile. Pinch or pan with two fingers, then tap **Reset Zoom** to restore the fitted view.
- Tap a box to reveal reachable tiles. Green dots mark reachable floor tiles and gold diamonds mark reachable targets. Tap a marked tile to push the box there automatically. **Undo** reverses the whole route.
- With no box selected, tap a reachable floor tile to walk there without pushing. Or press and hold an empty tile to highlight the boxes that can reach it, then tap a highlighted box to push it there. **Undo** reverses either route in one step.
- Tap the player to preview walking routes. Green dots are reachable on foot, and purple rings require a crossing. During a crossing, the player briefly pushes a box aside, walks around it, then pushes it back to its original tile. Tap a box after selecting the player to include crossings around other boxes in its push routes. Crossing is off when you select a box directly.
- The toolbar sits below the board in portrait and to its right in landscape. Tap **D-pad** to show the floating controls. Hold **Drag** in the center to move the pad, use **Lock** at top left to fix its position, and tap **Size** at bottom right to cycle through three sizes. **Undo** is at bottom left and **Restart** is at top right.
- **Select Level** shows each collection in a scrollable grid with five thumbnails per row, level numbers, and completion marks. Switch collections using the tabs.
- The label above the board shows the collection and level, such as **1-13** for Microban I, level 13.
- After completing a level, press **X** or **Space**, tap the board away from the controls, or choose **Next Level**.
- On a keyboard, use the arrows or WASD to move, Z or U to undo, R to restart, and Esc to open level selection.
- On a desktop, scroll up over the board to undo and down to redo. A new move clears the redo history.

Completed levels, the last open level, and the D-pad position and size are saved in your browser for this site. Reloading starts the current level from its initial board.

[Original release](https://au-voleur.itch.io/microban-1) · [PuzzleScript Plus](https://auroriax.github.io/PuzzleScript)
