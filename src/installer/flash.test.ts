import { expect, test } from "bun:test";
import {
  BOARDS, OTADATA_SIZE, SECTOR, SLOT_HEADER_SIZE, bootSlot, checkImage, describe, findImage,
  hasXteinkLayout, imageWrites, readHeader, selectSlot, suggestSlot, trySlot,
} from "./flash";
import type { SlotContent } from "./flash";

const hex = (text: string) => Uint8Array.from(text.match(/../g) ?? [], (byte) => parseInt(byte, 16));

function table(slot1: number): Uint8Array {
  const data = new Uint8Array(0xc00).fill(0xff);
  const entries = [[1, 0, 0xe000, 0x2000], [0, 0x10, 0x10000, 0x640000], [0, 0x11, slot1, 0x640000]];
  entries.forEach(([type, subtype, offset, size], index) => {
    data.set([0xaa, 0x50, type, subtype], index * 32);
    new DataView(data.buffer).setUint32(index * 32 + 4, offset, true);
    new DataView(data.buffer).setUint32(index * 32 + 8, size, true);
  });
  return data;
}

function image(chipId: number, project: string, version: string): Uint8Array<ArrayBuffer> {
  const data = new Uint8Array(SLOT_HEADER_SIZE);
  data[0] = 0xe9;
  data[12] = chipId;
  data.set(hex("3254cdab"), 0x20);
  data.set(new TextEncoder().encode(version), 0x30);
  data.set(new TextEncoder().encode(project), 0x50);
  return data;
}

test("the partition table of the readers is told from others", () => {
  expect(hasXteinkLayout(table(0x650000))).toBe(true);
  expect(hasXteinkLayout(table(0x660000))).toBe(false);
  expect(hasXteinkLayout(new Uint8Array(0xc00).fill(0xff))).toBe(false);
});

test("boot data selects a slot, as tools/otadata.py of the firmware writes it", async () => {
  for (const slot of [0, 1] as const) {
    const file = Bun.file(`${import.meta.dir}/../../public/install/otadata-app${slot}.bin`);
    expect(selectSlot(slot)).toEqual(await file.bytes());
    expect(bootSlot(selectSlot(slot))).toBe(slot);
    expect(bootSlot(trySlot(slot))).toBe(slot);
  }
  expect(bootSlot(new Uint8Array(OTADATA_SIZE).fill(0xff))).toBe(0);
});

test("a new image that does not confirm itself gives way to the other slot", () => {
  for (const slot of [0, 1] as const) {
    for (const state of [1, 3, 4]) {
      const data = trySlot(slot);
      data[0x1000 + 24] = state;
      expect(bootSlot(data)).toBe(slot === 0 ? 1 : 0);
    }
  }
});

test("an image cut off at any write does not read as a firmware", () => {
  const whole = new Uint8Array(3 * SECTOR + 16).fill(7);
  whole.set(image(9, "paperust-x4pro", "0.1.2"));
  const flash = new Uint8Array(0x20000);
  flash.set(whole, 0x10000);
  const writes = imageWrites(whole, 0);
  writes.forEach(({ data, address }, index) => {
    flash.set(data, address);
    const { chipId } = readHeader(flash.subarray(0x10000));
    expect(chipId).toBe(index === writes.length - 1 ? 9 : null);
  });
  expect(flash.subarray(0x10000, 0x10000 + whole.length)).toEqual(whole);
});

test("a damaged entry does not count", () => {
  const data = selectSlot(1);
  data[28] ^= 1;
  expect(bootSlot(data)).toBe(0);
});

test("slots are named and the one with Paperust is offered", () => {
  const none: SlotContent = readHeader(new Uint8Array(SLOT_HEADER_SIZE).fill(0xff));
  const paperust = readHeader(image(9, "paperust-x4pro", "0.1.2"));
  const other = readHeader(image(9, "arduino-lib-builder", "8cabf2c"));
  expect([none, paperust, other].map(describe)).toEqual(["empty", "Paperust 0.1.2", "another firmware"]);
  expect(suggestSlot([other, paperust], 1)).toBe(1);
  expect(suggestSlot([other, paperust], 0)).toBe(1);
  expect(suggestSlot([other, none], 0)).toBe(1);
  expect(suggestSlot([other, other], 1)).toBe(0);
  expect(suggestSlot([paperust, paperust], 1)).toBe(0);
  // A lone Paperust stays until the new one runs.
  expect(suggestSlot([paperust, none], 0)).toBe(1);
});

test("text from the flash is reduced to printable characters", () => {
  expect(readHeader(image(9, "paperust-x4pro", "1\u0007")).version).toBe("1?");
});

test("the image is the one of the manifest and of the board", async () => {
  const [x4pro, c3] = BOARDS;
  const data = image(9, "paperust-x4pro", "0.1.2");
  const sha256 = new Bun.CryptoHasher("sha256").update(data).digest("hex");
  const manifest = `paperust release 1\nversion 0.1.2\nimage x4pro ${data.length} ${sha256} paperust-x4pro.bin\n`;
  const release = findImage(manifest, x4pro);
  expect(release).toEqual({ version: "0.1.2", size: data.length, sha256, file: "paperust-x4pro.bin" });
  await checkImage(data, release, x4pro);
  expect(() => findImage(manifest, c3)).toThrow();
  expect(() => findImage("<html>", x4pro)).toThrow();
  expect(checkImage(data, release, c3)).rejects.toThrow();
  const damaged = data.slice();
  damaged[200] ^= 1;
  expect(checkImage(damaged, release, x4pro)).rejects.toThrow();
});
