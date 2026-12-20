const COMMANDS: &[&str] = &[
    "status",
    "request_permissions",
    "advertise",
    "stop_advertising",
    "scan",
    "stop_scan",
    "fetch",
];

fn main() {
    tauri_plugin::Builder::new(COMMANDS)
        .android_path("android")
        .build();
}
