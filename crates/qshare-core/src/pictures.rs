//! Чужа картинка: лише справжній WebP чи JPEG і лише невеликий, бо мала вага
//! не означає малий розмір після розпакування

const MAX_SIDE: u32 = 256;

fn size(bytes: &[u8]) -> Option<(u32, u32, &'static str)> {
    let at = |i: usize| bytes[i] as u32;

    if bytes.len() >= 16 && &bytes[..4] == b"RIFF" && &bytes[8..12] == b"WEBP" {
        return match &bytes[12..16] {
            b"VP8 " if bytes.len() >= 30 => Some((
                (at(26) | at(27) << 8) & 0x3fff,
                (at(28) | at(29) << 8) & 0x3fff,
                "webp",
            )),
            b"VP8L" if bytes.len() >= 25 => {
                let bits = at(21) | at(22) << 8 | at(23) << 16 | at(24) << 24;
                Some(((bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1, "webp"))
            }
            _ => None,
        };
    }

    if !bytes.starts_with(&[0xff, 0xd8]) {
        return None;
    }
    let mut i = 2;
    while i + 9 <= bytes.len() && bytes[i] == 0xff {
        if (0xc0..=0xc2).contains(&bytes[i + 1]) {
            return Some((at(i + 7) << 8 | at(i + 8), at(i + 5) << 8 | at(i + 6), "jpeg"));
        }
        i += 2 + (at(i + 2) << 8 | at(i + 3)) as usize;
    }
    None
}

/// "webp" або "jpeg", якщо картинку можна показати
pub fn picture_type(bytes: &[u8]) -> Option<&'static str> {
    let (width, height, kind) = size(bytes)?;
    let fits = |side| side > 0 && side <= MAX_SIDE;
    (fits(width) && fits(height)).then_some(kind)
}
