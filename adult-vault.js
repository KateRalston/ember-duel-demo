(function () {
  "use strict";
  const MAGIC = new Uint8Array([65,73,71,65,68,76,84,49]);
  const SALT = new Uint8Array([201,218,87,248,208,191,138,22,137,86,122,143,35,220,120,213]);
  const SEALED_PASSWORD = new Uint8Array([32,22,96]);
  const passwordMask = index => (index * 29 + 17) & 0xff;
  const password = Uint8Array.from(SEALED_PASSWORD, (value, index) => value ^ passwordMask(index));
  const decoder = new TextDecoder();
  let unlockPromise;
  let unlocked = false;

  const readVault = async () => {
    const response = await fetch("secure/adult-vault.bin", { credentials:"same-origin" });
    if (!response.ok) throw new Error("18+ 加密资源读取失败。");
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (!MAGIC.every((value, index) => bytes[index] === value) || bytes.length < MAGIC.length + 44) {
      throw new Error("18+ 加密资源格式无效。");
    }
    const iv = bytes.slice(MAGIC.length + 16, MAGIC.length + 28);
    const keyMaterial = await crypto.subtle.importKey("raw", password, "PBKDF2", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey(
      { name:"PBKDF2", salt:SALT, iterations:180000, hash:"SHA-256" },
      keyMaterial,
      { name:"AES-GCM", length:256 },
      false,
      ["decrypt"],
    );
    return new Uint8Array(await crypto.subtle.decrypt(
      { name:"AES-GCM", iv },
      key,
      bytes.slice(MAGIC.length + 28),
    ));
  };

  const installVault = bytes => {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let offset = 0;
    const count = view.getUint32(offset, true);
    offset += 4;
    const assets = {};
    for (let index = 0; index < count; index += 1) {
      const pathLength = view.getUint32(offset, true);
      offset += 4;
      const filePath = decoder.decode(bytes.subarray(offset, offset + pathLength));
      offset += pathLength;
      const length = view.getUint32(offset, true);
      offset += 4;
      const type = filePath.endsWith(".webp") ? "image/webp" : "image/png";
      assets[filePath] = URL.createObjectURL(new Blob([bytes.subarray(offset, offset + length)], { type }));
      offset += length;
    }
    if (offset !== bytes.byteLength) throw new Error("18+ 加密资源长度校验失败。");
    window.aigEmbeddedImages = { ...(window.aigEmbeddedImages ?? {}), ...assets };
    unlocked = true;
    window.dispatchEvent(new CustomEvent("aig-adult-vault-ready"));
  };

  window.aigAdultVault = {
    isUnlocked: () => unlocked,
    unlock() {
      return unlockPromise ??= readVault().then(bytes => {
        installVault(bytes);
        return true;
      }).catch(error => {
        unlockPromise = undefined;
        console.error(error);
        return false;
      });
    },
  };
})();
