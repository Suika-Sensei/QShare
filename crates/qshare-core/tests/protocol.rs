use qshare_core::{decode, encode, Decoded, Entry, Share};

fn entry(id: &str, value: &str, title: Option<&str>) -> Entry {
    Entry {
        id: id.into(),
        value: value.into(),
        title: title.map(Into::into),
    }
}

#[test]
fn round_trip() {
    let mut share = Share {
        entries: vec![
            entry("number", "+380501234567", None),
            entry("brandnew", "Ab C?=1", Some("Мій плейлист, ранок!")),
            entry("spotify", "😀", Some("")),
        ],
        ..Share::default()
    };
    share.profile[0] = Some("Ann".into());
    let Some(Decoded::Ok(read)) = decode(&encode(&share)) else {
        panic!("not read")
    };
    share.entries[2].title = None;
    assert_eq!(read.entries, share.entries);
    assert_eq!(read.profile, share.profile);
    assert!(!read.partial);
}

#[test]
fn tampered_code_is_rejected() {
    let share = Share {
        entries: vec![
            entry("number", "+380501234567", None),
            entry("telegram", "durov", None),
        ],
        ..Share::default()
    };
    let text = encode(&share);
    assert!(matches!(decode(&text), Some(Decoded::Ok(_))));

    // кожен символ тіла (не заголовка й не самої суми - там зіпсований байт
    // може випадково перетворити новий код на щось, що виглядає як старий,
    // без суми взагалі, і це не те, що тут перевіряється) по черзі
    // замінюємо на щось інше й перевіряємо, що пошкоджений код ніколи не
    // читається як справжній (ні панікою, ні, гірше, як інші дані)
    let alphabet: Vec<char> = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ$*+-:"
        .chars()
        .collect();
    for i in 12..text.len() {
        for &replacement in &alphabet {
            if replacement == text.as_bytes()[i] as char {
                continue;
            }
            let mut bytes = text.clone().into_bytes();
            bytes[i] = replacement as u8;
            let tampered = String::from_utf8(bytes).unwrap();
            if tampered == text {
                continue;
            }
            match decode(&tampered) {
                None => {}
                Some(Decoded::Newer) => {}
                Some(Decoded::Ok(read)) => assert_eq!(
                    read.entries, share.entries,
                    "tampered code {tampered} decoded to different data"
                ),
            }
        }
    }
}

#[test]
fn broken_input_never_panics() {
    let alphabet = b"0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ$*+-:";
    let mut seed = 0x2545_f491_4f6c_dd1du64;
    for _ in 0..20_000 {
        let mut next = || {
            seed ^= seed << 13;
            seed ^= seed >> 7;
            seed ^= seed << 17;
            seed
        };
        let text: String = (0..next() % 80)
            .map(|_| alphabet[(next() % 41) as usize] as char)
            .collect();
        // the first byte of a real code, so that the records are reached
        decode(&format!("91{text}"));
        decode(&text);
    }
}

