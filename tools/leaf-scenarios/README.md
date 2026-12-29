# LEAF scenarios

These are the seven test scenarios that passed in Lens Studio's preview on 2026-12-29, with their helper `TestUser.ts` and the list `LeafIndex.ts`. The results are in `docs/TESTING.md`.

They were taken out of the Lens before publishing, because they need the Leaf package. They do nothing from this folder.

## Put them back

1. In Lens Studio, install **Leaf** from the Asset Library (4.0.1 was used). It also installs Bitmoji 3D.
2. Copy the `.ts` files in this folder to `Assets/Scripts/Tests`.
3. Add a scene object called "LeafIndex" and put the `LeafIndex` script on it.
4. Tick **Run On Start** on it. **Only** can hold part of a test name; empty runs all seven.
5. Refresh the preview and look for `[LeafIndex]` in the log. All seven take about 6 minutes.

The LEAF editor plugin is not needed. Remove everything again before publishing.
