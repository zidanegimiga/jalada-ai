import { createHash } from "node:crypto";

import {
  base64Url,
  newSignInRequest,
  readSignInLink,
} from "@/features/auth/sign-in-request";

import { nodeCrypto } from "../support/fakes";

test("the challenge is the unpadded base64url SHA-256 of the verifier", async () => {
  const request = await newSignInRequest(nodeCrypto);

  const expected = createHash("sha256")
    .update(request.verifier)
    .digest("base64url");
  expect(request.challenge).toBe(expected);
  expect(request.challenge).toMatch(/^[A-Za-z0-9_-]{43}$/);
  expect(request.state).toMatch(/^[A-Za-z0-9_-]{32}$/);
});

test("base64url matches the standard encoding", () => {
  const bytes = new Uint8Array([251, 255, 0, 62, 63]);
  expect(base64Url(bytes)).toBe(Buffer.from(bytes).toString("base64url"));
});

test.each([
  ["jalada://signed-in?code=abc&state=xyz", { code: "abc", state: "xyz" }],
  [
    "  jalada://signed-in?state=xyz&code=a%2Bb  ",
    { code: "a+b", state: "xyz" },
  ],
])("reads %s", (link, answer) => {
  expect(readSignInLink(link)).toEqual(answer);
});

test.each([
  "https://evil.test/signed-in?code=abc&state=xyz",
  "jalada://other?code=abc&state=xyz",
  "jalada://signed-in?code=abc",
  `jalada://signed-in?code=${"a".repeat(101)}&state=xyz`,
])("refuses %s", (link) => {
  expect(readSignInLink(link)).toBeNull();
});
