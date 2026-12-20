//! Тонка обгортка для JavaScript: дані ходять рядками JSON

use qshare_core::{Decoded, Entry, Profile, Share};
use serde::{Deserialize, Serialize};
use wasm_bindgen::prelude::*;

#[derive(Deserialize, Serialize, Default)]
struct About {
    #[serde(skip_serializing_if = "Option::is_none")]
    name: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    age: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    role: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    company: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    city: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    about: Option<String>,
}

#[derive(Deserialize)]
struct Input {
    /// [network id, value, title?]
    entries: Vec<Vec<Option<String>>>,
    profile: Option<About>,
    photo: Option<Vec<u8>>,
    banner: Option<Vec<u8>>,
}

#[derive(Serialize)]
struct Output {
    kind: &'static str,
    #[serde(skip_serializing_if = "Option::is_none")]
    entries: Option<Vec<Vec<String>>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    partial: Option<bool>,
    #[serde(skip_serializing_if = "Option::is_none")]
    profile: Option<About>,
    #[serde(skip_serializing_if = "Option::is_none")]
    photo: Option<Vec<u8>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    banner: Option<Vec<u8>>,
}

/// JSON with the contacts -> the base41 data of a code
#[wasm_bindgen]
pub fn encode(json: &str) -> Result<String, JsError> {
    let input: Input = serde_json::from_str(json)?;
    let about = input.profile.unwrap_or_default();
    let profile: Profile = [
        about.name,
        about.age,
        about.role,
        about.company,
        about.city,
        about.about,
    ];
    let entries = input
        .entries
        .into_iter()
        .map(|parts| {
            let mut parts = parts.into_iter();
            Entry {
                id: parts.next().flatten().unwrap_or_default(),
                value: parts.next().flatten().unwrap_or_default(),
                title: parts.next().flatten(),
            }
        })
        .collect();
    Ok(qshare_core::encode(&Share {
        entries,
        profile,
        photo: input.photo,
        banner: input.banner,
        partial: false,
    }))
}

/// The base41 data of a code -> JSON; nothing if it is not ours or is broken
#[wasm_bindgen]
pub fn decode(data: &str) -> Option<String> {
    let output = match qshare_core::decode(data)? {
        Decoded::Newer => Output {
            kind: "newer",
            entries: None,
            partial: None,
            profile: None,
            photo: None,
            banner: None,
        },
        Decoded::Ok(share) => {
            let [name, age, role, company, city, about] = share.profile;
            let has_profile = [&name, &age, &role, &company, &city, &about]
                .iter()
                .any(|v| v.is_some());
            Output {
                kind: "ok",
                entries: Some(
                    share
                        .entries
                        .into_iter()
                        .map(|e| [Some(e.id), Some(e.value), e.title].into_iter().flatten().collect())
                        .collect(),
                ),
                partial: Some(share.partial),
                profile: has_profile.then_some(About {
                    name,
                    age,
                    role,
                    company,
                    city,
                    about,
                }),
                photo: share.photo,
                banner: share.banner,
            }
        }
    };
    serde_json::to_string(&output).ok()
}
