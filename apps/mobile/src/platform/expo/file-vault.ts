import { Directory, File, Paths } from "expo-file-system";

import type { FileVault } from "../ports";

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

let made = 0;

/** expo-file-system: a `receipts` folder in the app's own documents folder. */
export function expoFileVault(): FileVault {
  const folder = new Directory(Paths.document, "receipts");
  const ready = () => {
    if (!folder.exists) folder.create({ idempotent: true });
  };
  return {
    keep(file) {
      ready();
      made += 1;
      const name = `${Date.now()}-${made}.${EXTENSIONS[file.type] ?? "bin"}`;
      const copy = new File(folder, name);
      new File(file.uri).copySync(copy);
      return copy.uri;
    },
    read: (uri) => new File(uri).bytes(),
    keepOnly(uris) {
      if (!folder.exists) return;
      const keep = new Set(uris);
      for (const item of folder.list()) {
        if (item instanceof File && !keep.has(item.uri)) item.delete();
      }
    },
  };
}
