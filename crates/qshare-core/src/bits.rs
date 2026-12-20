//! Числа потрібної кількості бітів одне за одним, без вирівнювання, і рядки,
//! запаковані як одне велике число

use num_bigint::BigUint;
use num_traits::{ToPrimitive, Zero};

/// Даних забракло або вони неправильні
#[derive(Debug)]
pub struct Truncated;

/// Набір 3 - це завжди UTF-8 (8 бітів на байт)
const UTF8: u64 = 3;

#[derive(Default)]
pub struct BitWriter {
    bytes: Vec<u8>,
    bits: usize,
}

impl BitWriter {
    fn push(&mut self, bit: bool) {
        if self.bits % 8 == 0 {
            self.bytes.push(0);
        }
        if bit {
            self.bytes[self.bits / 8] |= 1 << (7 - self.bits % 8);
        }
        self.bits += 1;
    }

    pub fn write(&mut self, value: u64, count: u32) {
        for i in (0..count).rev() {
            self.push((value >> i) & 1 == 1);
        }
    }

    /// Число змінної довжини: групи по 3 біти + біт "є ще"
    pub fn varint(&mut self, mut value: usize) {
        loop {
            let rest = value / 8;
            self.write((rest > 0) as u64, 1);
            self.write((value % 8) as u64, 3);
            value = rest;
            if value == 0 {
                break;
            }
        }
    }

    /// Набір (2 біти), довжина і самі символи, кожен - "цифра" з основою,
    /// рівною розміру набору
    pub fn text(&mut self, text: &str, sets: &[&str; 3]) {
        let set = sets
            .iter()
            .position(|set| text.chars().all(|c| set.contains(c)));
        let Some(set) = set else {
            self.write(UTF8, 2);
            self.varint(text.len());
            for byte in text.bytes() {
                self.write(byte as u64, 8);
            }
            return;
        };

        let chars: Vec<char> = sets[set].chars().collect();
        let base = chars.len() as u32;
        let mut number = BigUint::zero();
        let mut length = 0;
        for c in text.chars() {
            let digit = chars.iter().position(|x| *x == c).unwrap_or(0);
            number = number * base + digit as u32;
            length += 1;
        }
        self.write(set as u64, 2);
        self.varint(length);
        for i in (0..packed_bits(length, base)).rev() {
            self.push(number.bit(i));
        }
    }

    pub fn bytes(self) -> Vec<u8> {
        self.bytes
    }
}

/// Скільки бітів займають `length` символів набору з `base` знаків
fn packed_bits(length: usize, base: u32) -> u64 {
    if length == 0 {
        return 0;
    }
    (BigUint::from(base).pow(length as u32) - 1u32).bits()
}

#[derive(Clone, Copy)]
pub struct BitReader<'a> {
    data: &'a [u8],
    position: usize,
}

impl<'a> BitReader<'a> {
    pub fn new(data: &'a [u8]) -> Self {
        Self { data, position: 0 }
    }

    pub fn left(&self) -> usize {
        self.data.len() * 8 - self.position
    }

    fn bit(&mut self) -> bool {
        let bit = (self.data[self.position / 8] >> (7 - self.position % 8)) & 1 == 1;
        self.position += 1;
        bit
    }

    /// До 64 бітів
    pub fn read(&mut self, count: u32) -> Result<u64, Truncated> {
        if count as usize > self.left() {
            return Err(Truncated);
        }
        Ok((0..count).fold(0, |value, _| (value << 1) | self.bit() as u64))
    }

    pub fn varint(&mut self) -> Result<usize, Truncated> {
        let mut value = 0;
        for group in 0..5 {
            let more = self.read(1)? == 1;
            value += (self.read(3)? as usize) << (3 * group);
            if !more {
                return Ok(value);
            }
        }
        Err(Truncated)
    }

    /// Скільки бітів прочитано з часу, коли була зроблена копія `start`
    pub fn bits_since(&self, start: &BitReader) -> usize {
        self.position - start.position
    }

    /// Рівно `bits` бітів, запаковані так само, як це зробив би `BitWriter`
    /// (старший біт перший, останній неповний байт - нулями знизу). Для
    /// звірки контрольної суми: щоб байти по обидва боки завжди збігалися,
    /// а не залежали від того, скільки "зайвих" бітів лишилось у потоці
    pub fn take_bits_as_bytes(&mut self, bits: usize) -> Vec<u8> {
        let mut out = BitWriter::default();
        for _ in 0..bits {
            out.write(self.bit() as u64, 1);
        }
        out.bytes()
    }

    pub fn text(&mut self, sets: &[&str; 3]) -> Result<String, Truncated> {
        let set = self.read(2)?;
        let length = self.varint()?;
        // Перевірка до обчислень з великими числами: вигадана величезна
        // довжина в чужому QR інакше підвісила б застосунок
        if length > self.left() {
            return Err(Truncated);
        }

        if set == UTF8 {
            let bytes = (0..length)
                .map(|_| self.read(8).map(|b| b as u8))
                .collect::<Result<Vec<u8>, _>>()?;
            let text = String::from_utf8_lossy(&bytes);
            return Ok(text.strip_prefix('\u{feff}').unwrap_or(&text).to_string());
        }

        let chars: Vec<char> = sets[set as usize].chars().collect();
        let base = chars.len() as u32;
        let bits = packed_bits(length, base);
        if bits > self.left() as u64 {
            return Err(Truncated);
        }
        let mut number = BigUint::zero();
        for _ in 0..bits {
            number <<= 1;
            if self.bit() {
                number += 1u32;
            }
        }
        let mut text = vec![' '; length];
        for slot in text.iter_mut().rev() {
            *slot = chars[(&number % base).to_usize().unwrap_or(0)];
            number /= base;
        }
        Ok(text.into_iter().collect())
    }
}
