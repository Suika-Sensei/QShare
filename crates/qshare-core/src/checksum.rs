//! Невелика контрольна сума, щоб відрізнити зіпсований чи вручну підправлений
//! код від справжнього. НЕ криптографія: вона каже лише "це точно те, що ми
//! запакували" чи ні, а не хто саме зробив код - без сервера довести це
//! неможливо. 32 біти, а не 16: один випадково підправлений символ коду не
//! повинен випадково збігатися сумою частіше, ніж приблизно раз на 4 млрд спроб

/// CRC-32 (poly 0xEDB88320, reflected, init/xorout 0xFFFFFFFF - як у zlib/PNG)
pub fn crc32(data: &[u8]) -> u32 {
    let mut crc: u32 = 0xFFFF_FFFF;
    for &byte in data {
        crc ^= byte as u32;
        for _ in 0..8 {
            crc = if crc & 1 != 0 {
                (crc >> 1) ^ 0xEDB8_8320
            } else {
                crc >> 1
            };
        }
    }
    crc ^ 0xFFFF_FFFF
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn known_vector() {
        // усталений тестовий рядок для цього CRC
        assert_eq!(crc32(b"123456789"), 0xCBF4_3926);
    }

    #[test]
    fn one_flipped_bit_changes_it() {
        let a = crc32(b"hello world");
        let mut bytes = b"hello world".to_vec();
        bytes[3] ^= 1;
        assert_ne!(a, crc32(&bytes));
    }
}
