/**
 * Barcodes for shop cards. A till reads a line of bars, not a QR code, so a
 * loyalty number is drawn the way the scanner at the counter expects it:
 * EAN-13 or EAN-8 when the digits are a real one, Code 128 for everything
 * else (letters, odd lengths, numbers that are not EAN).
 */

export type BarcodeKind = "ean13" | "ean8" | "code128";

export interface Bars {
  kind: BarcodeKind;
  /** Widths of the stripes, starting with a black one */
  widths: number[];
  /** How many of those widths make one module, for drawing the guards */
  total: number;
  /** Digits under the code, grouped the way the standard shows them */
  text: string;
}

// EAN: "0" is a space, "1" is a bar
const EAN_L = ["0001101","0011001","0010011","0111101","0100011","0110001","0101111","0111011","0110111","0001011"];
const EAN_G = ["0100111","0110011","0011011","0100001","0011101","0111001","0000101","0010001","0001001","0010111"];
const EAN_R = ["1110010","1100110","1101100","1000010","1011100","1001110","1010000","1000100","1001000","1110100"];
/** Which of the first six digits are drawn with the G set */
const PARITY = ["LLLLLL","LLGLGG","LLGGLG","LLGGGL","LGLLGG","LGGLLG","LGGGLL","LGLGLG","LGLGGL","LGGLGL"];

const digits = (value: string) => value.replace(/\D/g, "");

/** The last digit of an EAN is a sum of the others */
export function eanCheck(body: string): number {
  const sum = [...body]
    .reverse()
    .reduce((acc, ch, i) => acc + Number(ch) * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10;
}

const bitsOf = (value: string, kind: "ean13" | "ean8"): string => {
  if (kind === "ean8") {
    const left = value.slice(0, 4);
    const right = value.slice(4);
    return (
      "101" +
      [...left].map((d) => EAN_L[Number(d)]).join("") +
      "01010" +
      [...right].map((d) => EAN_R[Number(d)]).join("") +
      "101"
    );
  }
  const parity = PARITY[Number(value[0])];
  const left = [...value.slice(1, 7)]
    .map((d, i) => (parity[i] === "L" ? EAN_L : EAN_G)[Number(d)])
    .join("");
  const right = [...value.slice(7)].map((d) => EAN_R[Number(d)]).join("");
  return "101" + left + "01010" + right + "101";
};

// Code 128, sets B (printable ASCII) and C (pairs of digits)
const CODE128 = [
  "11011001100","11001101100","11001100110","10010011000","10010001100","10001001100","10011001000","10011000100","10001100100","11001001000",
  "11001000100","11000100100","10110011100","10011011100","10011001110","10111001100","10011101100","10011100110","11001110010","11001011100",
  "11001001110","11011100100","11001110100","11101101110","11101001100","11100101100","11100100110","11101100100","11100110100","11100110010",
  "11011011000","11011000110","11000110110","10100011000","10001011000","10001000110","10110001000","10001101000","10001100010","11010001000",
  "11000101000","11000100010","10110111000","10110001110","10001101110","10111011000","10111000110","10001110110","11101110110","11010001110",
  "11000101110","11011101000","11011100010","11011101110","11101011000","11101000110","11100010110","11101101000","11101100010","11100011010",
  "11101111010","11001000010","11110001010","10100110000","10100001100","10010110000","10010000110","10000101100","10000100110","10110010000",
  "10110000100","10011010000","10011000010","10000110100","10000110010","11000010010","11001010000","11110111010","11000010100","10001111010",
  "10100111100","10010111100","10010011110","10111100100","10011110100","10011110010","11110100100","11110010100","11110010010","11011011110",
  "11011110110","11110110110","10101111000","10100011110","10001011110","10111101000","10111100010","11110101000","11110100010","10111011110",
  "10111101110","11101011110","11110101110","11010000100","11010010000","11010011100","11000111010",
];
const STOP = "1100011101011";
const START_B = 104;
const START_C = 105;

function code128Bits(value: string): string {
  const useC = /^\d+$/.test(value) && value.length % 2 === 0 && value.length >= 4;
  const codes: number[] = [useC ? START_C : START_B];
  if (useC) {
    for (let i = 0; i < value.length; i += 2) codes.push(Number(value.slice(i, i + 2)));
  } else {
    for (const ch of value) {
      const code = ch.charCodeAt(0);
      // outside printable ASCII a space keeps the code readable
      codes.push(code >= 32 && code <= 126 ? code - 32 : 0);
    }
  }
  const sum = codes.reduce((acc, code, i) => acc + code * (i === 0 ? 1 : i), 0);
  codes.push(sum % 103);
  return codes.map((code) => CODE128[code]).join("") + STOP;
}

/** Bits to stripe widths: "11011" -> [2, 1, 2] starting with black */
function widthsOf(bits: string): number[] {
  const widths: number[] = [];
  let run = 0;
  let black = true;
  for (const bit of bits) {
    const isBar = bit === "1";
    if (isBar === black) run++;
    else {
      widths.push(run);
      black = isBar;
      run = 1;
    }
  }
  widths.push(run);
  return widths;
}

/**
 * The stripes of one value. `want` is the kind the network asks for in
 * socialNetworks.json; without it the right one is guessed. Never throws:
 * a value that does not fit the asked kind is drawn as Code 128, so a card
 * with a typo in it still shows something
 */
export function barcode(value: string, want?: BarcodeKind): Bars | null {
  const text = value.trim();
  if (!text) return null;
  const only = digits(text);

  const tries = want === "code128" ? [] : want ? [want] : (["ean13", "ean8"] as const);
  for (const kind of tries) {
    const size = kind === "ean13" ? 13 : 8;
    if (only.length !== size || only !== text.replace(/[\s-]/g, "")) continue;
    // a wrong last digit means it is not an EAN at all, Code 128 then
    if (eanCheck(only.slice(0, -1)) !== Number(only.slice(-1))) continue;
    const bits = bitsOf(only, kind);
    const widths = widthsOf(bits);
    return {
      kind,
      widths,
      total: widths.reduce((a, b) => a + b, 0),
      text:
        kind === "ean13"
          ? `${only[0]} ${only.slice(1, 7)} ${only.slice(7)}`
          : `${only.slice(0, 4)} ${only.slice(4)}`,
    };
  }

  const bits = code128Bits(text);
  const widths = widthsOf(bits);
  return {
    kind: "code128",
    widths,
    total: widths.reduce((a, b) => a + b, 0),
    text,
  };
}
