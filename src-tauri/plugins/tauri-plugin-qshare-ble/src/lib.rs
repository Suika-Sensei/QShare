//! Hands the QShare card to a phone nearby over Bluetooth LE.
//!
//! Android only. The phone showing a card advertises a service of its own
//! and serves the card from it; the phone scanning sees the others around
//! and pulls the card straight off the chosen one. No pairing, nothing
//! leaves the room, and nobody needs the other's network.

#![cfg(mobile)]

use tauri::{
    plugin::{Builder, PluginHandle, TauriPlugin},
    Manager, Runtime,
};

#[cfg(target_os = "android")]
const PLUGIN_IDENTIFIER: &str = "app.qshare.ble";

pub struct QshareBle<R: Runtime>(PluginHandle<R>);

pub trait QshareBleExt<R: Runtime> {
    fn qshare_ble(&self) -> &QshareBle<R>;
}

impl<R: Runtime, T: Manager<R>> QshareBleExt<R> for T {
    fn qshare_ble(&self) -> &QshareBle<R> {
        self.state::<QshareBle<R>>().inner()
    }
}

pub fn init<R: Runtime>() -> TauriPlugin<R> {
    Builder::new("qshare-ble")
        .setup(|app, api| {
            #[cfg(target_os = "android")]
            let handle = api.register_android_plugin(PLUGIN_IDENTIFIER, "QshareBlePlugin")?;
            #[cfg(not(target_os = "android"))]
            let handle = api.register_ios_plugin(|_| std::ptr::null_mut())?;
            app.manage(QshareBle(handle));
            Ok(())
        })
        .build()
}
