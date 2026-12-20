//! Updates the Android app straight from the QShare website.
//!
//! There is no store in the way, so the app has to be its own store: it
//! reads a small manifest from the site, checks that it was signed with
//! our key, downloads the APK named there, checks its hash, and hands it
//! to Android's installer. A subscription does the checking on its own in
//! the background and puts up a notification when something new is out.
//!
//! Everything that matters for safety lives on the Kotlin side, where the
//! web page cannot reach it: the address of the site, the public key, and
//! the rule that nothing is installed unless both the manifest signature
//! and the file hash check out.

#![cfg(mobile)]

use tauri::{
    plugin::{Builder, PluginHandle, TauriPlugin},
    Manager, Runtime,
};

#[cfg(target_os = "android")]
const PLUGIN_IDENTIFIER: &str = "app.qshare.update";

/// Access to the updater
pub struct QshareUpdate<R: Runtime>(PluginHandle<R>);

pub trait QshareUpdateExt<R: Runtime> {
    fn qshare_update(&self) -> &QshareUpdate<R>;
}

impl<R: Runtime, T: Manager<R>> QshareUpdateExt<R> for T {
    fn qshare_update(&self) -> &QshareUpdate<R> {
        self.state::<QshareUpdate<R>>().inner()
    }
}

pub fn init<R: Runtime>() -> TauriPlugin<R> {
    Builder::new("qshare-update")
        .setup(|app, api| {
            #[cfg(target_os = "android")]
            let handle = api.register_android_plugin(PLUGIN_IDENTIFIER, "QshareUpdatePlugin")?;
            #[cfg(not(target_os = "android"))]
            let handle = api.register_ios_plugin(|_| std::ptr::null_mut())?;
            app.manage(QshareUpdate(handle));
            Ok(())
        })
        .build()
}
