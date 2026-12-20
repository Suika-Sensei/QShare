# Why this copy exists

Copy of tauri-plugin-barcode-scanner 2.4.2. Changed in
`android/.../BarcodeScannerPlugin.kt` and `android/build.gradle.kts`:

- frames are analysed at 1920x1080 instead of 1280x720
- ML Kit zoom suggestions zoom in on a code that is too small (needs 18.3+)
- exposure is metered in the middle of the frame, so a bright monitor does
  not blur the code

Drop the copy and the `[patch.crates-io]` entry once the plugin offers these.
