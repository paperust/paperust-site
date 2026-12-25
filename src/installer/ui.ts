// The page of the web installer (src/components/Installer.astro).
import type { Device } from "./device";
import { checkImage, describe, findImage, suggestSlot } from "./flash";
import type { Board, Slot } from "./flash";

async function download(file: string): Promise<Response> {
  const response = await fetch(`/firmware/${file}`, { cache: "no-store" });
  if (!response.ok) throw new Error(`The download of ${file} failed (${response.status}).`);
  return response;
}

const latest = async (board: Board) =>
  findImage(await (await download("paperust-release.txt")).text(), board);

/** The words for a failure, with what to try next where that is known. */
function explain(error: unknown): string {
  const name = error instanceof Error ? error.name : "";
  const message = error instanceof Error ? error.message : String(error);
  if (name === "NotFoundError") {
    return "No reader was chosen. If the list was empty, wake the reader, check that the cable carries data, and try again.";
  }
  if (name === "InvalidStateError" || /failed to open/i.test(message)) {
    return "The port is in use. Close other programs and pages that use the reader, and try again.";
  }
  if (/device has been lost|stream stopped|disconnected/i.test(message)) {
    return "The connection to the reader broke off. Check the cable, connect it again and look at what the slots hold.";
  }
  if (/failed to connect|timeout|no serial data/i.test(message)) {
    return "The reader does not answer. Wake it, plug the cable in again and retry. Some readers have USB flashing locked; those take a firmware only from the SD card.";
  }
  return message;
}

export function start(root: HTMLElement) {
  const part = (name: string) => root.querySelector<HTMLElement>(`[data-part="${name}"]`)!;
  const label = (name: string) => root.querySelector<HTMLElement>(`[data-text="${name}"]`)!;
  const button = (name: string) => root.querySelector<HTMLButtonElement>(`[data-do="${name}"]`)!;
  const radios = [...root.querySelectorAll<HTMLInputElement>('input[name="slot"]')];
  const confirm = root.querySelector<HTMLInputElement>("[data-confirm]")!;
  const bar = root.querySelector("progress")!;

  if (!("serial" in navigator)) {
    part("unsupported").hidden = false;
    return;
  }
  part("connect").hidden = false;

  let device: Device | null = null;
  let busy = false;

  const status = (words: string) => (label("status").textContent = words);
  const log = (line: string) => {
    part("log").hidden = false;
    label("log").append(`${line}\n`);
  };
  const progress = (done: number, total: number) => (bar.value = done / total);
  const chosen = () => Number(radios.find((radio) => radio.checked)?.value ?? 0) as Slot;

  function refresh() {
    part("connect").hidden = device !== null;
    part("device").hidden = device === null;
    for (const control of root.querySelectorAll<HTMLButtonElement | HTMLInputElement>("button, input")) {
      control.disabled = busy;
    }
    button("install").disabled = busy || !confirm.checked;
    if (!device) return;
    const slot = chosen();
    const other = (1 - slot) as Slot;
    const kept = device.slots[other];
    const now = slot === device.boot ? ", the one that starts now," : "";
    label("consequence").textContent =
      kept.chipId === device.board.chipId
        ? `app${slot}${now} is overwritten. app${other} (${describe(kept)}) stays, and starts again if the new firmware does not.`
        : `app${slot}${now} is overwritten. app${other} holds no firmware for this reader, so there is nothing to go back to: save a backup first.`;
  }

  /** One operation at a time; whatever it throws ends up in the status line. */
  async function run(words: string, work: () => Promise<string>) {
    busy = true;
    delete root.dataset.failed;
    status(words);
    bar.removeAttribute("value");
    part("progress").hidden = false;
    refresh();
    try {
      status(await work());
    } catch (error) {
      log(String(error));
      root.dataset.failed = "";
      status(explain(error));
    } finally {
      busy = false;
      part("progress").hidden = true;
      refresh();
    }
  }

  /** Restarts the reader and says whether that worked; what was written stays written anyway. */
  async function letGo(): Promise<boolean> {
    const connected = device;
    device = null;
    try {
      await connected?.close();
      return true;
    } catch (error) {
      log(String(error));
      return false;
    }
  }
  const BY_HAND = "It did not restart by itself: connect it again and press Restart the reader.";

  /** After a failure in the middle of a transfer the reader needs a new connection. */
  async function transfer(work: (connected: Device) => Promise<string>): Promise<string> {
    try {
      return await work(device!);
    } catch (error) {
      await letGo();
      throw error;
    }
  }

  button("connect").addEventListener("click", () =>
    run("Choose the reader in the window of the browser.", async () => {
      // Loaded here, so that a reader of this page who installs nothing does not load esptool-js.
      const { Device } = await import("./device");
      device = await Device.connect(log);
      device.onLost = () => {
        if (busy) return; // The transfer reports it.
        device = null;
        status("The reader was disconnected.");
        refresh();
      };
      confirm.checked = false;
      const { board, boot, slots } = device;
      label("reader").textContent = `${board.readers} (${board.chip})`;
      slots.forEach((content, slot) => {
        const now = slot === boot ? ", starts now" : "";
        label(`slot${slot}`).textContent = `app${slot}: ${describe(content)}${now}`;
      });
      radios[suggestSlot(slots, boot)].checked = true;
      const other = (1 - boot) as Slot;
      button("start").hidden = slots[other].chipId !== board.chipId;
      button("start").textContent = `Start app${other} (${describe(slots[other])})`;
      label("confirm").textContent = board.confirm;
      label("version").textContent = (await latest(board)).version;
      return "The reader is connected. Nothing is written until you press a button.";
    }).then(() => {
      if (device) part("device").focus();
    }),
  );

  button("install").addEventListener("click", () =>
    run("Downloading the image…", async () => {
      const board = device!.board;
      // Read again: a release may have come out since the reader was connected.
      const wanted = await latest(board);
      const image = new Uint8Array(await (await download(wanted.file)).arrayBuffer());
      await checkImage(image, wanted, board);
      return transfer(async (connected) => {
        const slot = chosen();
        status("Writing. Keep the cable in and this page open.");
        await connected.install(image, slot, progress);
        const restarted = await letGo();
        return `Paperust ${wanted.version} is installed in app${slot}. ${restarted ? "The reader restarts into it. Leave it on for a minute: then it keeps the new firmware." : BY_HAND}`;
      });
    }),
  );

  button("backup").addEventListener("click", () =>
    run("Reading the flash. Keep the cable in and this page open.", () =>
      transfer(async (connected) => {
        const blob = await connected.backup(progress);
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = `xteink-flash-${new Date().toISOString().slice(0, 10)}.bin`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
        return `The backup is read. Check that ${link.download} (16 MB) is among your downloads before you go on. It holds everything in the flash, Wi-Fi passwords included: keep it to yourself.`;
      }),
    ),
  );

  button("start").addEventListener("click", () =>
    run("Selecting the slot…", () =>
      transfer(async (connected) => {
        const slot = (1 - connected.boot) as Slot;
        await connected.start(slot);
        return (await letGo()) ? `The reader restarts into app${slot}.` : `app${slot} is selected. ${BY_HAND}`;
      }),
    ),
  );

  button("close").addEventListener("click", () =>
    run("Restarting the reader…", async () => {
      return (await letGo()) ? "The reader restarts." : BY_HAND;
    }),
  );

  for (const control of [...radios, confirm]) control.addEventListener("change", refresh);
  addEventListener("beforeunload", (event) => {
    if (device) event.preventDefault();
  });
}
