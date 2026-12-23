---
title: Book catalogs
description: Browse and search OPDS catalogs on the reader and download books straight to the card.
---

Paperust opens OPDS catalogs, the lists of books that book servers and some online libraries offer
to reading apps. You browse folders, search, and download a book to the card without a computer.

:::note
The catalogs are tested on an X4 Pro with Project Gutenberg over HTTPS: the feeds, the formats and the
downloads. They have not been tried on an X3 or X4. The search of Project Gutenberg answers with error 404,
as its feeds name a search description that the site no longer has.
:::

## Add a catalog

1. On the reader, open **Apps → Book catalogs → Add**.
2. Type the address and choose **Confirm**.
3. Type the user name, or leave it empty if the catalog needs none, and then the password.

Without `http://` or `https://` the reader picks one: `http` for an IP address, a name without a
dot or in `.local`, and an address with a port of its own; `https` for the others. The X3 and X4
always pick `http`.

Addresses to start from:

| Server | Address |
| --- | --- |
| Project Gutenberg (X4 Pro) | `https://www.gutenberg.org/ebooks/search.opds/` |
| Calibre content server | `http://<ip>:8080/opds` |
| calibre-web | `http://<ip>:8083/opds` |

A long address is easier to write on a computer. The catalogs are in
`/.config/paperust/catalogs.txt`, one per line, up to 16:

```text
catalog=http://192.168.1.5:8080/opds
```

The file must be plain text in UTF-8. The reader keeps your comments and any line it does not
understand, and says `Cannot read catalogs.txt` if the file is in another encoding.

The user name and the password follow the address in base64, separated by spaces. Base64 is not
encryption: whoever has the card can read them.

## Browse and download

1. Choose the catalog, then **Open**, and join a network as for
   [file transfer](/guides/wifi-file-transfer/).
2. A row with `›` is a folder. **More** and **Next page** go on through a long list, and **Search**,
   the last row, asks the catalog for the words you type. Back returns to the page before.
3. Choose a book, then one of its formats.

The reader offers the formats it opens: EPUB, FB2, HTML, TXT and Markdown, FB2, HTML and TXT also in a
ZIP archive. The book is saved in your books folder as `Author - Title`, with a number if the name is
taken, and only when all of it has arrived.

Wi-Fi stays on until you leave the catalog. The device may fall asleep while a list is on the
screen; it stays awake while a page or a book is loading.

## Limits

- **HTTPS works on the X4 Pro only.** The X3 and X4 have no memory for it and say
  `This address needs HTTPS`. Catalogs over plain HTTP, such as a server at home, open on every board.
- Over `http` the password crosses the network readable, and it is sent only to the catalog's own
  server. The reader does not check the dates of certificates, so an expired one is accepted.
- A feed may have up to 4 MiB and a book up to 100 MiB. The card must have 20 MiB free to open a
  catalog, and a book that would leave less than 16 MiB is refused. A server must tell the length of its answer or send it in chunks.
- OPDS 2.0, covers, filters, and books for sale or on loan are not supported.

## If it does not work

| Message | What to check |
| --- | --- |
| `Could not reach the catalog` | the address and the port, and that the server runs |
| `The catalog wants another user name or password` | **Edit** of the catalog. The reader signs in with HTTP Basic; for the Calibre content server choose `basic` under its authentication settings |
| `No OPDS catalog at this address` | the end of the address: most servers want `/opds` |
| `The server sent something else instead of the book` | the server may want you to sign in on its site |
| `No format the reader opens` | the book is there only as PDF, MOBI or another format |
