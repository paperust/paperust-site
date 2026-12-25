// The reader on the USB port, through esptool-js and Web Serial.
import { ESPLoader, Transport } from "esptool-js";
import {
  BOARDS, FLASH_SIZE, OTADATA_OFFSET, OTADATA_SIZE, SECTOR, SLOT_HEADER_SIZE, SLOT_OFFSETS, TABLE_OFFSET,
  TABLE_SIZE, bootSlot, hasXteinkLayout, imageWrites, readHeader, selectSlot, trySlot,
} from "./flash";
import type { Board, Slot, SlotContent } from "./flash";

export type Progress = (done: number, total: number) => void;

/** Espressif: the USB port of the ESP32-S3 and the ESP32-C3 themselves. */
const FILTERS = [{ usbVendorId: 0x303a }];
const BAUD = 921600;
const BACKUP_STEP = 0x40000;

export class Device {
  /** Called once if the reader goes away while it is connected. */
  onLost: () => void = () => {};
  private closing = false;
  // esptool-js waits up to 100 seconds for a reader that is gone, so every transfer races this.
  private readonly lost: Promise<never>;

  private constructor(
    private readonly loader: ESPLoader,
    private readonly transport: Transport,
    readonly board: Board,
    readonly boot: Slot,
    readonly slots: readonly [SlotContent, SlotContent],
    port: SerialPort,
  ) {
    this.lost = new Promise((_, reject) => {
      port.addEventListener("disconnect", () => {
        if (this.closing) return;
        reject(new Error("The reader was disconnected."));
        this.onLost();
      });
    });
    this.lost.catch(() => {});
  }

  /** Asks for the port, restarts the reader into its bootloader and reads what it holds. */
  static async connect(log: (line: string) => void): Promise<Device> {
    const port = await navigator.serial.requestPort({ filters: FILTERS });
    const transport = new Transport(port);
    const loader = new ESPLoader({
      transport,
      baudrate: BAUD,
      romBaudrate: BAUD,
      terminal: { clean() {}, write: log, writeLine: log },
    });
    try {
      await loader.main();
      const board = BOARDS.find((known) => known.chip === loader.chip.CHIP_NAME);
      if (!board) throw new Error(`This is an ${loader.chip.CHIP_NAME}, not the chip of an Xteink reader.`);
      if (!hasXteinkLayout(await loader.readFlash(TABLE_OFFSET, TABLE_SIZE))) {
        throw new Error(
          "The flash of this device is not laid out like that of an Xteink reader with two " +
            "firmware slots, or it is encrypted. Nothing was written.",
        );
      }
      const boot = bootSlot(await loader.readFlash(OTADATA_OFFSET, OTADATA_SIZE));
      const first = readHeader(await loader.readFlash(SLOT_OFFSETS[0], SLOT_HEADER_SIZE));
      const second = readHeader(await loader.readFlash(SLOT_OFFSETS[1], SLOT_HEADER_SIZE));
      return new Device(loader, transport, board, boot, [first, second], port);
    } catch (error) {
      // Without this the reader would stay in its bootloader, with the last picture on the screen.
      await loader.after("hard_reset").catch(() => {});
      await transport.disconnect().catch(() => {});
      throw error;
    }
  }

  /** The whole flash, read in steps: one long read would copy all of it again for every packet. */
  async backup(progress: Progress): Promise<Blob> {
    const parts: Uint8Array<ArrayBuffer>[] = [];
    for (let at = 0; at < FLASH_SIZE; at += BACKUP_STEP) {
      parts.push(new Uint8Array(await this.alive(this.loader.readFlash(at, BACKUP_STEP))));
      progress(at + BACKUP_STEP, FLASH_SIZE);
    }
    return new Blob(parts, { type: "application/octet-stream" });
  }

  /** Writes an image that was checked, and only then selects its slot. */
  async install(image: Uint8Array, slot: Slot, progress: Progress) {
    for (const { data, address } of imageWrites(image, slot)) {
      await this.write(data, address, data.length > SECTOR ? progress : undefined);
    }
    const other = this.slots[1 - slot];
    const back = other.chipId === this.board.chipId;
    await this.write(back ? trySlot(slot) : selectSlot(slot), OTADATA_OFFSET);
  }

  async start(slot: Slot) {
    await this.write(selectSlot(slot), OTADATA_OFFSET);
  }

  /** Restarts the reader and lets go of the port. */
  async close() {
    this.closing = true;
    try {
      await this.loader.after("hard_reset");
    } finally {
      await this.transport.disconnect();
    }
  }

  private alive<T>(work: Promise<T>): Promise<T> {
    return Promise.race([work, this.lost]);
  }

  // `writeFlash` compares the MD5 of the flash with that of the data afterwards.
  private async write(data: Uint8Array, address: number, progress?: Progress) {
    const work = this.loader.writeFlash({
      fileArray: [{ data, address }],
      flashMode: "keep",
      flashFreq: "keep",
      flashSize: "keep",
      eraseAll: false,
      compress: true,
      reportProgress: (_, written, total) => progress?.(written, total),
    });
    await this.alive(work);
  }
}
