const COMMANDS: &[&str] = &[
    "current",
    "check",
    "download",
    "install",
    "cancel",
    "subscribe",
    "unsubscribe",
    "subscription",
];

fn main() {
    tauri_plugin::Builder::new(COMMANDS)
        .android_path("android")
        .build();
}
