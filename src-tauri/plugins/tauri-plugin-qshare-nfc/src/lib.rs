//! Shows the QShare card to another phone over NFC.
//!
//! Android only: the phone pretends to be an NDEF tag holding the share
//! link (host card emulation), so anything that reads tags - any other
//! phone with NFC on - opens the card without an app of its own.

#![cfg(mobile)]

use tauri::{
    plugin::{Builder, PluginHandle, TauriPlugin},
    Manager, Runtime,
};

#[cfg(target_os = "android")]
const PLUGIN_IDENTIFIER: &str = "app.qshare.nfc";

/// Access to the NFC sharing API
pub struct QshareNfc<R: Runtime>(PluginHandle<R>);

pub trait QshareNfcExt<R: Runtime> {
    fn qshare_nfc(&self) -> &QshareNfc<R>;
}

impl<R: Runtime, T: Manager<R>> QshareNfcExt<R> for T {
    fn qshare_nfc(&self) -> &QshareNfc<R> {
        self.state::<QshareNfc<R>>().inner()
    }
}

pub fn init<R: Runtime>() -> TauriPlugin<R> {
    Builder::new("qshare-nfc")
        .setup(|app, api| {
            #[cfg(target_os = "android")]
            let handle = api.register_android_plugin(PLUGIN_IDENTIFIER, "QshareNfcPlugin")?;
            #[cfg(not(target_os = "android"))]
            let handle = api.register_ios_plugin(|_| std::ptr::null_mut())?;
            app.manage(QshareNfc(handle));
            Ok(())
        })
        .build()
}
