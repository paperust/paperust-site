#!/usr/bin/env python3
"""Makes the interface screenshots of the site with the Paperust PC simulator.

Usage: python3 tools/screens.py [PAPERUST_CHECKOUT]   (default: ../paperust)

Builds `paperust-sim` (`cargo build -p paperust-sim` in the firmware checkout, with the sibling
repositories next to it), fills a card directory with sample books, runs one headless script per
screen and converts the last frame of each run from PGM to an 8-bit grayscale PNG in
public/screens/. Only the Python standard library is used.

The sample book is generated here: three chapters of lorem ipsum as an EPUB with a drawn
cover. The other books come from the test data of
paperust-formats (testdata/books) when that checkout is present.
"""

import json
import math
import os
import shutil
import struct
import subprocess
import sys
import tempfile
import zipfile
import zlib

SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FIRMWARE = os.path.abspath(
    sys.argv[1] if len(sys.argv) > 1 else os.path.join(SITE, "..", "paperust")
)
TEST_BOOKS = os.path.join(
    os.path.dirname(FIRMWARE), "paperust-formats", "testdata", "books"
)
OUT = os.path.join(SITE, "public", "screens")

# Tap points on the X4 Pro (portrait, 480 x 800): the home buttons and the rows of the lists.
HOME_LIBRARY, HOME_APPS, HOME_SETTINGS = "tap:180:775", "tap:297:775", "tap:415:775"


def row(y):
    return "tap:60:%d" % y


# name -> (board, starting card, script, extra arguments)
#   "fresh": the books only; "open": dolor.epub open on page 1 (the device starts in the book);
#   "home": as "open", but no book is reopened at start, so the device starts on the home screen.
SHOTS = {
    "home": ("x4pro", "home", "", []),
    "library": ("x4pro", "open", "power," + row(115), []),
    "reader": ("x4pro", "open", "", []),
    "reader-images": ("x4pro", "fresh", HOME_LIBRARY + ",down,down,power,idle", []),
    "book-menu": ("x4pro", "open", "power", []),
    "go-to": ("x4pro", "open", "power," + row(185) + ",idle", []),
    "statistics": ("x4pro", "open", "down,down,power," + row(220), []),
    "settings": ("x4pro", "home", HOME_SETTINGS, []),
    # The clock group, "Time zone": the list of the fixed offsets, the regions, Europe.
    "settings-time-zone": (
        "x4pro",
        "home",
        HOME_SETTINGS + ",down,down,power,power,back,down,power",
        [],
    ),
    "apps": ("x4pro", "home", HOME_APPS, []),
    "2048": ("x4pro", "home", HOME_APPS + "," + row(105), []),
    "network-mode": ("x4pro", "home", HOME_APPS + "," + row(140), []),
    "network-list": (
        "x4pro",
        "home",
        HOME_APPS + "," + row(140) + "," + row(105) + ",idle",
        [],
    ),
    "keyboard": (
        "x4pro",
        "home",
        HOME_APPS + "," + row(140) + "," + row(105) + ",idle," + row(113) + ",idle",
        [],
    ),
    "web-server": (
        "x4pro",
        "home",
        HOME_APPS + "," + row(140) + "," + row(105) + ",idle," + row(148) + ",idle",
        [],
    ),
    "sleep-cover": ("x4pro", "open", "power-hold", []),
    # 2026-12-15 12:00 UTC, external power connected: holding Power shows the clock.
    "clock": ("x4pro", "open", "power-hold", ["--plugged", "1797336000"]),
    "x3-reader": ("x3", "open", "", []),
}


def png(width, height, pixels):
    """An 8-bit grayscale PNG from rows of bytes."""
    raw = b"".join(b"\x00" + bytes(r) for r in pixels)

    def chunk(kind, data):
        return (
            struct.pack(">I", len(data))
            + kind
            + data
            + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF)
        )

    header = struct.pack(">IIBBBBB", width, height, 8, 0, 0, 0, 0)
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", header)
        + chunk(b"IDAT", zlib.compress(raw, 9))
        + chunk(b"IEND", b"")
    )


def pgm_to_png(src, dst):
    data = open(src, "rb").read()
    fields, i = [], 0
    while len(fields) < 4:
        while data[i : i + 1].isspace():
            i += 1
        if data[i : i + 1] == b"#":
            while data[i : i + 1] != b"\n":
                i += 1
            continue
        j = i
        while not data[j : j + 1].isspace():
            j += 1
        fields.append(data[i:j])
        i = j
    i += 1
    assert fields[0] == b"P5", src
    width, height = int(fields[1]), int(fields[2])
    pixels = data[i : i + width * height]
    open(dst, "wb").write(
        png(width, height, [pixels[y * width : (y + 1) * width] for y in range(height)])
    )


def cover():
    """A drawn 280 x 400 cover: a title plate over concentric rings."""
    width, height = 280, 400
    rows = []
    for y in range(height):
        line = bytearray()
        for x in range(width):
            value = 235 - int(120 * y / height)
            distance = math.hypot(x - width / 2, y - height * 0.58)
            if distance < 120 and int(distance / 12) % 2 == 0:
                value = 40 + int(distance / 3)
            if distance < 26:
                value = 10
            if x < 10 or x >= width - 10 or y < 10 or y >= height - 10:
                value = 20
            if 22 <= x < width - 22 and 40 <= y < 100:
                value = 20 if (48 <= y < 51 or 89 <= y < 92) else 250
            line.append(max(0, min(255, value)))
        rows.append(line)
    return png(width, height, rows)


LOREM = (
    "lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut "
    "labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris "
    "nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse "
    "cillum fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui "
    "officia deserunt mollit anim id est laborum"
).split()


def lorem(seed, count):
    """`count` words of lorem ipsum, picked by a hash of the seed: the same text on every run."""
    import hashlib

    picked = [
        LOREM[int(hashlib.sha256(("%s:%d" % (seed, i)).encode()).hexdigest(), 16) % len(LOREM)]
        for i in range(count)
    ]
    text, length = [], 0
    for i, word in enumerate(picked):
        if length == 0:
            word = word.capitalize()
        length += 1
        end = length >= 7 + (i % 5) or i == count - 1
        text.append(word + ("." if end else ("," if i % 9 == 4 else "")))
        if end:
            length = 0
    return " ".join(text)


CHAPTERS = [
    ("Chapter I. Lorem Ipsum", [lorem("one:%d" % n, 40 + 17 * (n % 4)) for n in range(6)]),
    ("Chapter II. Dolor Sit Amet", [lorem("two:%d" % n, 45) for n in range(2)]),
    ("Chapter III. Consectetur Adipiscing", [lorem("three", 35)]),
]


def write_epub(path):
    book = zipfile.ZipFile(path, "w")
    book.writestr(zipfile.ZipInfo("mimetype"), "application/epub+zip")
    book.writestr(
        "META-INF/container.xml",
        '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">'
        '<rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>',
        zipfile.ZIP_DEFLATED,
    )
    book.writestr("OEBPS/cover.png", cover())
    items, spine, points = [], [], []
    for number, (title, paragraphs) in enumerate(CHAPTERS, 1):
        name = "ch%d.xhtml" % number
        body = "".join("<p>%s</p>" % p for p in paragraphs)
        book.writestr(
            "OEBPS/" + name,
            '<?xml version="1.0" encoding="utf-8"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>%s</title></head>'
            "<body><h2>%s</h2>%s</body></html>" % (title, title, body),
            zipfile.ZIP_DEFLATED,
        )
        items.append(
            '<item id="ch%d" href="%s" media-type="application/xhtml+xml"/>'
            % (number, name)
        )
        spine.append('<itemref idref="ch%d"/>' % number)
        points.append(
            '<navPoint id="n%d" playOrder="%d"><navLabel><text>%s</text></navLabel><content src="%s"/></navPoint>'
            % (number, number, title, name)
        )
    book.writestr(
        "OEBPS/toc.ncx",
        '<?xml version="1.0" encoding="utf-8"?><ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1"><head/>'
        "<docTitle><text>Lorem Ipsum</text></docTitle><navMap>%s</navMap></ncx>"
        % "".join(points),
        zipfile.ZIP_DEFLATED,
    )
    book.writestr(
        "OEBPS/content.opf",
        '<?xml version="1.0" encoding="utf-8"?><package xmlns="http://www.idpf.org/2007/opf" version="2.0" unique-identifier="id">'
        '<metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">lorem-sample</dc:identifier>'
        "<dc:title>Lorem Ipsum Dolor</dc:title><dc:creator>Sit Amet</dc:creator><dc:language>en</dc:language>"
        '<meta name="cover" content="cover"/></metadata><manifest><item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>'
        '<item id="cover" href="cover.png" media-type="image/png"/>%s</manifest><spine toc="ncx">%s</spine></package>'
        % ("".join(items), "".join(spine)),
        zipfile.ZIP_DEFLATED,
    )
    book.close()


def main():
    subprocess.run(
        ["cargo", "build", "-q", "-p", "paperust-sim"], cwd=FIRMWARE, check=True
    )
    target = subprocess.run(
        ["cargo", "metadata", "--format-version", "1", "--no-deps"],
        cwd=FIRMWARE,
        check=True,
        capture_output=True,
        text=True,
    ).stdout

    sim = os.path.join(json.loads(target)["target_directory"], "debug", "paperust-sim")
    os.makedirs(OUT, exist_ok=True)
    work = tempfile.mkdtemp(prefix="paperust-screens-")
    # The page cache of a book is keyed by its path on the host, so every run uses the same card
    # path; the starting cards are copied there with their times kept.
    card = os.path.join(work, "card")

    def run(board, start, script, extra, out):
        if os.path.exists(card):
            shutil.rmtree(card)
        shutil.copytree(start, card)
        subprocess.run(
            [sim, "--board", board, "--sd", card, "--out", out, "--script", script]
            + extra,
            check=True,
            stdout=subprocess.DEVNULL,
        )
        frames = sorted(f for f in os.listdir(out) if f.endswith(".pgm"))
        return os.path.join(out, frames[-1])

    fresh = os.path.join(work, "fresh")
    os.makedirs(os.path.join(fresh, "books", "Samples"))
    write_epub(os.path.join(fresh, "books", "dolor.epub"))
    for name, folder in [
        ("images.epub", ""),
        ("reference.epub", ""),
        ("scripts.fb2", ""),
        ("features.md", "Samples"),
        ("reference.fb2", "Samples"),
    ]:
        source = os.path.join(TEST_BOOKS, name)
        if os.path.exists(source):
            shutil.copy2(source, os.path.join(fresh, "books", folder, name))

    # Open dolor.epub (the second row after the Samples folder) and let it lay out and make its cover.
    run(
        "x4pro",
        fresh,
        HOME_LIBRARY + ",down,power,idle",
        [],
        os.path.join(work, "frames-open"),
    )
    opened = os.path.join(work, "open")
    shutil.copytree(card, opened)
    home = os.path.join(work, "home")
    shutil.copytree(card, home)
    os.remove(os.path.join(home, ".config", "paperust", "last-book.txt"))
    starts = {"fresh": fresh, "open": opened, "home": home}

    for name, (board, start, script, extra) in SHOTS.items():
        frame = run(
            board, starts[start], script, extra, os.path.join(work, "frames-" + name)
        )
        pgm_to_png(frame, os.path.join(OUT, name + ".png"))
        print("%-14s %-5s %s %s" % (name, board, script or "(start)", " ".join(extra)))
    shutil.rmtree(work)


if __name__ == "__main__":
    main()
