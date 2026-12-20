//! Протокол QShare для QR-кодів. Опис формату - у README.md поруч.
//!
//! Формат уже роздано людям: таблиці можна лише доповнювати В КІНЦІ
//! (і збільшувати `MINOR`). Позиція елемента - це те, що записано в коді.

mod bits;
mod checksum;
mod pictures;
mod tables;

use bits::{BitReader, BitWriter, Truncated};
use checksum::crc32;
pub use pictures::picture_type;
use tables::*;

const MAJOR: u64 = 2;
const MINOR: u64 = 0;
/// Мережа з номером 125 і більше: далі varint із рештою номера. Так таблиця
/// більше не впирається в 126 елементів, а перші 125 мереж, як і раніше,
/// займають рівно 7 бітів
const WIDE_NETWORK: u64 = 125;
const EXTENSION: u64 = 126;
const NAMED_NETWORK: u64 = 127;
const PROFILE_EXTENSION: u64 = 1;
const PHOTO_EXTENSION: u64 = 2;
const BANNER_EXTENSION: u64 = 3;
/// Контрольна сума (CRC-16) над усіма байтами, що йдуть після неї. Завжди
/// перше розширення коду, коли воно є. Старий застосунок його не знає і
/// пропускає як звичайне розширення; новий - перевіряє і відмовляється
/// читати код, якщо сума не збігається
const INTEGRITY_EXTENSION: u64 = 4;
/// Скільки символів поля читаємо: чужий QR не повинен вмістити роман
const PROFILE_MAX: usize = 400;
/// Значення, яке замінює невідомий префікс чи суфікс
const MISSING_PART: &str = "\u{2026}";

#[derive(Debug, Clone, Default, PartialEq)]
pub struct Entry {
    pub id: String,
    pub value: String,
    pub title: Option<String>,
}

/// Поля автора в порядку PROFILE_FIELDS: ім'я, вік, посада, компанія,
/// місто, про себе
pub type Profile = [Option<String>; 6];

#[derive(Debug, Default)]
pub struct Share {
    pub entries: Vec<Entry>,
    pub profile: Profile,
    /// Байти WebP або JPEG
    pub photo: Option<Vec<u8>>,
    pub banner: Option<Vec<u8>>,
    /// Частину даних зрозуміє тільки новіша версія застосунку
    pub partial: bool,
}

#[derive(Debug)]
pub enum Decoded {
    Ok(Share),
    /// Код зроблений новішою головною версією, прочитати його неможливо
    Newer,
}

/// `trim` із JavaScript: коди мають збігатися з тими, що вже роздані
fn js_trim(text: &str) -> &str {
    text.trim_matches(|c: char| (c.is_whitespace() && c != '\u{85}') || c == '\u{feff}')
}

fn write_index(out: &mut BitWriter, index: usize, bits: u32) {
    let escape = (1usize << bits) - 1;
    out.write(index.min(escape) as u64, bits);
    if index >= escape {
        out.varint(index - escape);
    }
}

fn read_index(input: &mut BitReader, bits: u32) -> Result<usize, Truncated> {
    let escape = (1usize << bits) - 1;
    let index = input.read(bits)? as usize;
    Ok(if index == escape {
        escape + input.varint()?
    } else {
        index
    })
}

fn write_entry(out: &mut BitWriter, entry: &Entry) {
    match NETWORK_CODES.iter().position(|code| *code == entry.id) {
        Some(code) if (code as u64) < WIDE_NETWORK => out.write(code as u64, 7),
        Some(code) => {
            out.write(WIDE_NETWORK, 7);
            out.varint(code - WIDE_NETWORK as usize);
        }
        None => {
            out.write(NAMED_NETWORK, 7);
            out.text(&entry.id, &VALUE_SETS);
        }
    }

    // Відрізаємо знайомі початок і кінець, пакувати лишається тільки середину
    let mut rest = entry.value.as_str();
    let prefix = PREFIXES.iter().position(|p| rest.starts_with(p));
    if let Some(i) = prefix {
        rest = &rest[PREFIXES[i].len()..];
    }
    let suffix = SUFFIXES.iter().position(|s| rest.ends_with(s));
    if let Some(i) = suffix {
        rest = &rest[..rest.len() - SUFFIXES[i].len()];
    }
    let title = entry.title.as_deref().filter(|t| !t.is_empty());

    out.write(title.is_some() as u64, 1);
    out.write(prefix.is_some() as u64, 1);
    if let Some(i) = prefix {
        write_index(out, i, 5);
    }
    out.write(suffix.is_some() as u64, 1);
    if let Some(i) = suffix {
        write_index(out, i, 4);
    }
    out.text(rest, &VALUE_SETS);
    if let Some(title) = title {
        out.text(title, &TITLE_SETS);
    }
}

fn profile_bytes(profile: &Profile) -> Option<Vec<u8>> {
    let values: Vec<&str> = profile
        .iter()
        .map(|v| js_trim(v.as_deref().unwrap_or("")))
        .collect();
    if values.iter().all(|v| v.is_empty()) {
        return None;
    }
    let mut out = BitWriter::default();
    for value in &values {
        out.write(!value.is_empty() as u64, 1);
    }
    for value in values.iter().filter(|v| !v.is_empty()) {
        let short: String = value.chars().take(PROFILE_MAX).collect();
        out.text(&short, &PROFILE_SETS);
    }
    Some(out.bytes())
}

fn read_profile(bytes: &[u8]) -> Result<Profile, Truncated> {
    let mut input = BitReader::new(bytes);
    let mut present = [false; 6];
    for flag in &mut present {
        *flag = input.read(1)? == 1;
    }
    let mut profile = Profile::default();
    for (field, present) in profile.iter_mut().zip(present) {
        if present {
            *field = Some(input.text(&PROFILE_SETS)?);
        }
    }
    Ok(profile)
}

fn write_extension(out: &mut BitWriter, kind: u64, bytes: &[u8]) {
    out.write(EXTENSION, 7);
    out.varint(kind as usize);
    out.varint(bytes.len());
    for byte in bytes {
        out.write(*byte as u64, 8);
    }
}

/// Байти -> текст: кожні 2 байти стають 3 символами, останній один - двома
fn to_base41(bytes: &[u8]) -> String {
    let mut text = String::new();
    for chunk in bytes.chunks(2) {
        let mut n = chunk.iter().fold(0usize, |n, b| n * 256 + *b as usize);
        for _ in 0..chunk.len() + 1 {
            text.push(BASE41[n % 41] as char);
            n /= 41;
        }
    }
    text
}

/// Текст -> байти. `None` на зіпсованому тексті
fn from_base41(text: &str) -> Option<Vec<u8>> {
    let mut bytes = Vec::new();
    for chunk in text.as_bytes().chunks(3) {
        if chunk.len() < 2 {
            return None;
        }
        let mut n = 0u32;
        for c in chunk.iter().rev() {
            n = n * 41 + BASE41.iter().position(|b| b == c)? as u32;
        }
        if n > if chunk.len() == 3 { 0xffff } else { 0xff } {
            return None;
        }
        if chunk.len() == 3 {
            bytes.push((n >> 8) as u8);
        }
        bytes.push(n as u8);
    }
    Some(bytes)
}

/// Профіль, картинки й записи - усе, крім заголовка версії і суми
fn write_body(out: &mut BitWriter, share: &Share) {
    if let Some(about) = profile_bytes(&share.profile) {
        write_extension(out, PROFILE_EXTENSION, &about);
    }
    for (kind, picture) in [
        (PHOTO_EXTENSION, &share.photo),
        (BANNER_EXTENSION, &share.banner),
    ] {
        if let Some(bytes) = picture {
            write_extension(out, kind, bytes);
        }
    }
    for entry in &share.entries {
        write_entry(out, entry);
    }
}

/// Дані коду (base41, без "QS:" і адреси сайту)
pub fn encode(share: &Share) -> String {
    // окремий прохід лише для суми: довжина тіла в байтах тут не має
    // значення, бо звірка на читанні рахує точно ту саму кількість бітів
    let mut scratch = BitWriter::default();
    write_body(&mut scratch, share);
    let checksum = crc32(&scratch.bytes());

    let mut out = BitWriter::default();
    out.write(MAJOR, 3);
    out.write(MINOR, 5);
    write_extension(&mut out, INTEGRITY_EXTENSION, &checksum.to_be_bytes());
    write_body(&mut out, share);
    to_base41(&out.bytes())
}

/// `Some(сума)`: розширення із сумою є (саму суму ще не звірено з тілом).
/// `None`: суми немає (старий код) - `input` лишається неторкнутим
fn read_integrity(input: &mut BitReader) -> Option<u32> {
    let mut probe = *input;
    let code = probe.read(7).ok()?;
    if code != EXTENSION {
        return None;
    }
    let kind = probe.varint().ok()? as u64;
    if kind != INTEGRITY_EXTENSION {
        return None;
    }
    let length = probe.varint().ok()?;
    if length != 4 {
        return None;
    }
    let mut bytes = [0u8; 4];
    for byte in &mut bytes {
        *byte = probe.read(8).ok()? as u8;
    }
    *input = probe;
    Some(u32::from_be_bytes(bytes))
}

fn read_share(input: &mut BitReader, minor: u64, major: u64) -> Result<Share, Truncated> {
    let mut share = Share {
        // "додаткова версія новіша" стосується лише своєї головної: код
        // версії 1 ми читаємо повністю, хоч би яка в ньому додаткова
        partial: major == MAJOR && minor > MINOR,
        ..Share::default()
    };
    let wide = major >= MAJOR;

    while input.left() >= 8 {
        let code = input.read(7)?;

        if code == EXTENSION {
            let kind = input.varint()? as u64;
            let length = input.varint()?;
            if length.saturating_mul(8) > input.left() {
                return Err(Truncated);
            }
            let bytes = (0..length)
                .map(|_| input.read(8).map(|b| b as u8))
                .collect::<Result<Vec<u8>, _>>()?;
            // зіпсоване розширення не заважає читати контакти
            let picture = || picture_type(&bytes).map(|_| bytes.clone());
            match kind {
                PROFILE_EXTENSION => {
                    if let Ok(profile) = read_profile(&bytes) {
                        share.profile = profile;
                    }
                }
                PHOTO_EXTENSION => share.photo = picture(),
                BANNER_EXTENSION => share.banner = picture(),
                _ => share.partial = true,
            }
            continue;
        }

        let number = if wide && code == WIDE_NETWORK {
            WIDE_NETWORK as usize + input.varint()?
        } else {
            code as usize
        };
        let id = if code == NAMED_NETWORK {
            input.text(&VALUE_SETS)?
        } else if let Some(name) = NETWORK_CODES.get(number) {
            name.to_string()
        } else {
            share.partial = true;
            format!("unknown-{number}")
        };

        let has_title = input.read(1)? == 1;
        let prefix = if input.read(1)? == 1 {
            Some(read_index(input, 5)?)
        } else {
            None
        };
        let suffix = if input.read(1)? == 1 {
            Some(read_index(input, 4)?)
        } else {
            None
        };
        let rest = input.text(&VALUE_SETS)?;
        let title = if has_title {
            Some(input.text(&TITLE_SETS)?)
        } else {
            None
        };

        // Незнайомий шматок заміняємо на "…": запис не зникає, але видно,
        // що він неповний
        let mut part = |table: &[&'static str], index: Option<usize>| match index {
            None => "",
            Some(i) => table.get(i).copied().unwrap_or_else(|| {
                share.partial = true;
                MISSING_PART
            }),
        };
        let value = format!(
            "{}{rest}{}",
            part(&PREFIXES, prefix),
            part(&SUFFIXES, suffix)
        );
        share.entries.push(Entry { id, value, title });
    }
    Ok(share)
}

/// `None`: це не наш код або він пошкоджений. Відсканованим даним не можна
/// довіряти: QR міг зробити хто завгодно
pub fn decode(data: &str) -> Option<Decoded> {
    let bytes = from_base41(data)?;
    let mut input = BitReader::new(&bytes);
    let major = input.read(3).ok()?;
    let minor = input.read(5).ok()?;
    if major > MAJOR {
        return Some(Decoded::Newer);
    }
    // Коди версії 1 читаються й далі: запис у них той самий, тільки номер
    // 125 там означав звичайну мережу, а не утечу на varint
    if major == 0 {
        return None;
    }
    let expected = read_integrity(&mut input);
    let body_start = input;
    let share = read_share(&mut input, minor, major).ok()?;
    if let Some(expected) = expected {
        let bits = input.bits_since(&body_start);
        let mut reader = body_start;
        if crc32(&reader.take_bits_as_bytes(bits)) != expected {
            return None;
        }
    }
    Some(Decoded::Ok(share))
}
