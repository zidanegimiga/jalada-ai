import { loadConfig } from "@/shared/config/config";

test("development on Android uses the computer the emulator runs on", () => {
  expect(loadConfig({}, true, "android")).toEqual({
    apiOrigin: "http://10.0.2.2:8000",
    webOrigin: "http://10.0.2.2:3000",
  });
});

test("development on iOS uses the Mac the simulator runs on", () => {
  expect(loadConfig({}, true, "ios")).toEqual({
    apiOrigin: "http://localhost:8000",
    webOrigin: "http://localhost:3000",
  });
});

test("a release build uses the live service over HTTPS", () => {
  expect(loadConfig({}, false, "ios").apiOrigin).toMatch(/^https:\/\//);
});

test("settings win, and are reduced to their origin", () => {
  const config = loadConfig(
    {
      EXPO_PUBLIC_API_URL: "https://api.example.test/",
      EXPO_PUBLIC_WEB_URL: "https://example.test",
    },
    false,
    "android",
  );
  expect(config).toEqual({
    apiOrigin: "https://api.example.test",
    webOrigin: "https://example.test",
  });
});

test.each([
  "http://api.example.test",
  "https://api.example.test/v1",
  "not an address",
])("refuses %s", (address) => {
  expect(() =>
    loadConfig({ EXPO_PUBLIC_API_URL: address }, false, "android"),
  ).toThrow();
});
