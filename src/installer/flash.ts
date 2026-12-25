// The flash layout of the Xteink readers and the files of a release, without any I/O: what the web
// installer reads from the device, and what it writes. The layout is that of
// firmware/paperust-fw/partitions.csv, the boot slot that of tools/otadata.py in the firmware
// repository, the manifest that of its docs/RELEASE.md.

export const FLASH_SIZE = 0x1000000;
export const TABLE_OFFSET = 0x8000;
export const TABLE_SIZE = 0xc00;
export const OTADATA_OFFSET = 0xe000;
export const OTADATA_SIZE = 0x2000;
export const SLOT_SIZE = 0x640000;
export const SLOT_OFFSETS = [0x10000, 0x650000] as const;
/** The image header, the first segment header and the application descriptor. */
export const SLOT_HEADER_SIZE = 0x120;
export const SECTOR = 0x1000;

export type Slot = 0 | 1;

export interface Board {
  /** The name of the board in the manifest. */
  id: "x4pro" | "xteink_c3";
  chip: string;
  chipId: number;
  readers: string;
  /** What the user confirms: the chip alone does not tell the boards apart. */
  confirm: string;
}

export const BOARDS: readonly Board[] = [
  {
    id: "x4pro",
    chip: "ESP32-S3",
    chipId: 9,
    readers: "Xteink X4 Pro",
    confirm:
      "This is an X4 Pro, the model with a touch screen. It is not an X4 v2 Classic, which has the same chip and which this image may damage.",
  },
  {
    id: "xteink_c3",
    chip: "ESP32-C3",
    chipId: 5,
    readers: "Xteink X3 or X4",
    confirm:
      "This is an X3 or X4. I know that Paperust has never run on one, and I can recover it over USB.",
  },
];

const view = (data: Uint8Array) => new DataView(data.buffer, data.byteOffset, data.byteLength);

function text(data: Uint8Array): string {
  const end = data.indexOf(0);
  const bytes = end < 0 ? data : data.subarray(0, end);
  // The text comes from the flash of the device: only printable ASCII is shown.
  return String.fromCharCode(...bytes).replace(/[^\x20-\x7e]/g, "?");
}

/** Whether a partition table has the boot data and the two application slots where Paperust needs them. */
export function hasXteinkLayout(table: Uint8Array): boolean {
  const found = new Set<string>();
  for (let at = 0; at + 32 <= table.length; at += 32) {
    if (table[at] !== 0xaa || table[at + 1] !== 0x50) break;
    const entry = view(table.subarray(at, at + 32));
    const [type, subtype] = [table[at + 2], table[at + 3]];
    found.add([type, subtype, entry.getUint32(4, true), entry.getUint32(8, true)].join());
  }
  return [
    [1, 0x00, OTADATA_OFFSET, OTADATA_SIZE],
    [0, 0x10, SLOT_OFFSETS[0], SLOT_SIZE],
    [0, 0x11, SLOT_OFFSETS[1], SLOT_SIZE],
  ].every((wanted) => found.has(wanted.join()));
}

/** CRC-32 of the sequence number with a zero initial register, as the bootloader computes it. */
function sequenceCrc(sequence: number): number {
  let crc = 0;
  for (let shift = 0; shift < 32; shift += 8) {
    crc ^= (sequence >>> shift) & 0xff;
    for (let bit = 0; bit < 8; bit++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  }
  return ~crc >>> 0;
}

const STATE_NEW = 0;
const STATE_VALID = 2;
const STATE_UNDEFINED = 0xffffffff;

/** The slot the bootloader starts next. Without a usable entry it is app0. */
export function bootSlot(otadata: Uint8Array): Slot {
  let best = 0;
  for (const at of [0, SECTOR]) {
    const entry = view(otadata.subarray(at, at + 32));
    const sequence = entry.getUint32(0, true);
    const state = entry.getUint32(24, true);
    if (sequence === 0 || sequence === 0xffffffff) continue;
    if (entry.getUint32(28, true) !== sequenceCrc(sequence)) continue;
    // An image that never confirmed itself (1), or was marked bad (3, 4), is not started again.
    if (state === 1 || state === 3 || state === 4) continue;
    best = Math.max(best, sequence);
  }
  return best === 0 ? 0 : (((best - 1) % 2) as Slot);
}

function entry(sequence: number, state: number): Uint8Array {
  const data = new Uint8Array(32).fill(0xff);
  view(data).setUint32(0, sequence, true);
  view(data).setUint32(24, state, true);
  view(data).setUint32(28, sequenceCrc(sequence), true);
  return data;
}

/** Boot data that starts `slot`. */
export function selectSlot(slot: Slot): Uint8Array {
  const data = new Uint8Array(OTADATA_SIZE).fill(0xff);
  data.set(entry(slot + 1, STATE_UNDEFINED));
  return data;
}

/**
 * Boot data that tries a new image in `slot`: if it does not confirm itself, the bootloader
 * returns to the image in the other slot.
 */
export function trySlot(slot: Slot): Uint8Array {
  const data = new Uint8Array(OTADATA_SIZE).fill(0xff);
  const other = 1 - slot;
  data.set(entry(other + 1, STATE_VALID));
  data.set(entry(slot === 1 ? 2 : 3, STATE_NEW), SECTOR);
  return data;
}

export interface SlotContent {
  /** The chip id of an application image, or null if the slot holds none. */
  chipId: number | null;
  project: string;
  version: string;
}

/**
 * The writes that put an image into a slot, in order: the first sector is erased first and written
 * last, so that a slot whose writing was cut off reads as empty, not as a firmware to start.
 */
export function imageWrites(image: Uint8Array, slot: Slot): { data: Uint8Array; address: number }[] {
  const address = SLOT_OFFSETS[slot];
  return [
    { data: new Uint8Array(SECTOR).fill(0xff), address },
    { data: image.subarray(SECTOR), address: address + SECTOR },
    { data: image.subarray(0, SECTOR), address },
  ];
}

/** What the start of a slot or of an image file says about the application in it. */
export function readHeader(header: Uint8Array): SlotContent {
  const data = view(header);
  if (header.length < SLOT_HEADER_SIZE || header[0] !== 0xe9) {
    return { chipId: null, project: "", version: "" };
  }
  const chipId = data.getUint16(12, true);
  if (data.getUint32(0x20, true) !== 0xabcd5432) return { chipId, project: "", version: "" };
  return {
    chipId,
    version: text(header.subarray(0x30, 0x50)),
    project: text(header.subarray(0x50, 0x70)),
  };
}

export const isPaperust = (content: SlotContent) => content.project.startsWith("paperust-");

export function describe(content: SlotContent): string {
  if (content.chipId === null) return "empty";
  if (isPaperust(content)) return `Paperust ${content.version}`;
  // PapyriX and other Arduino firmwares carry the name of the build tool, not their own.
  return "another firmware";
}

/**
 * The slot to offer first: the one that holds Paperust if the other one holds another firmware,
 * else the one that does not start now.
 */
export function suggestSlot(contents: readonly SlotContent[], boot: Slot): Slot {
  const paperust = contents.map(isPaperust);
  if (paperust[0] !== paperust[1] && contents.every((content) => content.chipId !== null)) {
    return paperust[0] ? 0 : 1;
  }
  return (1 - boot) as Slot;
}

export interface ReleaseImage {
  version: string;
  size: number;
  sha256: string;
  file: string;
}

/** The image for a board in `paperust-release.txt`. */
export function findImage(manifest: string, board: Board): ReleaseImage {
  const lines = manifest.split("\n");
  if (lines[0] !== "paperust release 1") throw new Error("The list of the release is not readable.");
  const version = lines.find((line) => line.startsWith("version "))?.slice(8) ?? "";
  for (const line of lines) {
    const match = /^image (\S+) (\d+) ([0-9a-f]{64}) ([a-z0-9-]+\.bin)$/.exec(line);
    if (match?.[1] !== board.id) continue;
    return { version, size: Number(match[2]), sha256: match[3], file: match[4] };
  }
  throw new Error(`The release has no image for the ${board.readers}.`);
}

/** Throws unless `image` is the file of the release and fits the board. */
export async function checkImage(image: Uint8Array<ArrayBuffer>, release: ReleaseImage, board: Board) {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", image));
  const sha256 = Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join("");
  if (image.length !== release.size || sha256 !== release.sha256) {
    throw new Error("The downloaded image is not the one of the release. Try again in a few minutes.");
  }
  const header = readHeader(image);
  if (image.length > SLOT_SIZE || header.chipId !== board.chipId || header.project !== `paperust-${board.id}`) {
    throw new Error(`The downloaded image is not for the ${board.readers}.`);
  }
}
