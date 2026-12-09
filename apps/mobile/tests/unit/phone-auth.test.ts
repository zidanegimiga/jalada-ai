import {
  PhoneAuth,
  SIGN_IN_WAIT_MS,
  SignInFailed,
} from "@/features/auth/phone-auth";
import { SessionStore } from "@/features/auth/session-store";

import {
  ACCOUNT,
  CONFIG,
  FakeBrowser,
  fakeFetch,
  json,
  MemoryStorage,
  nodeCrypto,
  stateOf,
} from "../support/fakes";

function setUp(browser = new FakeBrowser(), now = () => 0) {
  const storage = new MemoryStorage();
  const network = fakeFetch({
    "/v1/auth/device/token": () =>
      json({ token: "device-token", user: ACCOUNT }),
    "/v1/auth/logout": () => new Response(null, { status: 204 }),
  });
  const auth = new PhoneAuth({
    ...CONFIG,
    sessions: new SessionStore(storage),
    browser,
    crypto: nodeCrypto,
    fetch: network.fetch,
    now,
  });
  return { auth, storage, calls: network.calls, browser };
}

const answering = () =>
  new FakeBrowser(
    (page) => `jalada://signed-in?code=one-time&state=${stateOf(page)}`,
  );

test("signs in through the web app and keeps the session in secure storage", async () => {
  const { auth, storage, calls, browser } = setUp(answering());

  const account = await auth.signIn();

  expect(browser.pages[0]).toMatch(
    /^https:\/\/web\.test\/phone\/sign-in\?challenge=/,
  );
  expect(account).toEqual({
    id: ACCOUNT.id,
    email: ACCOUNT.email,
    name: "Wanjiru Kamau",
  });
  const exchange = JSON.parse(String(calls[0]?.init?.body));
  expect(exchange.code).toBe("one-time");
  expect(exchange.verifier).toHaveLength(64);
  expect(auth.token()).toBe("device-token");
  expect([...storage.values.values()][0]).toContain("device-token");
});

test("a link for another request is refused", async () => {
  const browser = new FakeBrowser(
    () => "jalada://signed-in?code=one-time&state=someone-else",
  );
  const { auth, calls } = setUp(browser);

  await expect(auth.signIn()).rejects.toThrow(SignInFailed);
  expect(calls).toHaveLength(0);
});

test("closing the browser leaves the sign-in waiting for a pasted link", async () => {
  const { auth, browser } = setUp();

  expect(await auth.signIn()).toBeNull();
  expect(auth.waiting()).toBe(true);

  const state = stateOf(browser.pages[0] ?? "");
  await auth.finish(`jalada://signed-in?code=one-time&state=${state}`);
  expect(auth.current()?.email).toBe(ACCOUNT.email);
});

test("a link that comes too late is refused", async () => {
  let time = 0;
  const { auth, browser } = setUp(new FakeBrowser(), () => time);
  await auth.signIn();
  time = SIGN_IN_WAIT_MS + 1;

  const state = stateOf(browser.pages[0] ?? "");
  await expect(
    auth.finish(`jalada://signed-in?code=c&state=${state}`),
  ).rejects.toThrow("took too long");
});

test("signing out forgets the session here and ends it on the server", async () => {
  const { auth, storage, calls } = setUp(answering());
  await auth.signIn();

  await auth.signOut();

  expect(storage.values.size).toBe(0);
  expect(auth.current()).toBeNull();
  expect(calls.at(-1)?.url).toBe("https://api.test/v1/auth/logout");
});

test("a saved session is read back on the next start", async () => {
  const first = setUp(answering());
  await first.auth.signIn();
  const again = new PhoneAuth({
    ...CONFIG,
    sessions: new SessionStore(first.storage),
    browser: new FakeBrowser(),
    crypto: nodeCrypto,
    fetch: fakeFetch({}).fetch,
  });

  expect((await again.restore())?.name).toBe("Wanjiru Kamau");
});
