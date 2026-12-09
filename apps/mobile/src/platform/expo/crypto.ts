import * as ExpoCrypto from "expo-crypto";

import type { Crypto } from "../ports";

/** expo-crypto: the system's secure random source and SHA-256. */
export const expoCrypto: Crypto = {
  randomBytes: (count) => ExpoCrypto.getRandomBytes(count),
  uuid: () => ExpoCrypto.randomUUID(),
  async sha256(text) {
    const digest = await ExpoCrypto.digest(
      ExpoCrypto.CryptoDigestAlgorithm.SHA256,
      new TextEncoder().encode(text),
    );
    return new Uint8Array(digest);
  },
};
