import { fireEvent, screen, waitFor } from "@testing-library/react-native";

import { AddPhoto } from "@/features/evidence/AddPhoto";

import { json, signedInServices } from "../support/fakes";
import { NodeDatabases } from "../support/node-databases";
import { renderWithServices } from "../support/render";

const PICKED = {
  outcome: "picked" as const,
  file: { uri: "file:///cache/ImagePicker/abc.jpg", type: "image/jpeg" },
};

async function opened(
  routes: Record<string, () => Response> = {},
  databases?: NodeDatabases,
) {
  const services = await signedInServices(routes, databases);
  await renderWithServices(<AddPhoto />, services);
  await waitFor(() => expect(services.ledger.status().updating).toBe(false));
  return services;
}

test("offline, a photo is kept in the app's folder and saved to send later", async () => {
  const services = await opened();
  services.photos.answer = PICKED;

  await fireEvent.press(screen.getByRole("button", { name: "Take a photo" }));

  expect(await screen.findByText(/Saved on this phone/)).toBeOnTheScreen();
  expect(services.ledger.unsent()).toBe(1);
  expect([...services.files.kept.keys()]).toEqual(services.ledger.filesInUse());
});

test("once the server has the photo, the copy on the phone is deleted", async () => {
  const services = await opened({
    "/v1/evidence": () => json({ id: "e1" }, 201),
  });
  services.photos.answer = PICKED;

  await fireEvent.press(screen.getByRole("button", { name: "Choose a photo" }));

  await waitFor(() =>
    expect(services.ledger.changes()[0]?.state).toBe("confirmed"),
  );
  await waitFor(() => expect(services.files.kept.size).toBe(0));
});

test("without the camera, it says how to allow it or choose a photo", async () => {
  const services = await opened();
  services.photos.answer = { outcome: "denied" };

  await fireEvent.press(screen.getByRole("button", { name: "Take a photo" }));

  expect(await screen.findByRole("alert")).toHaveTextContent(
    /allow it in the phone's settings, or choose a photo/,
  );
  expect(services.ledger.unsent()).toBe(0);
});

const PHOTO = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);

async function online(answer: () => Response) {
  const services = await signedInServices(
    { "/v1/evidence": answer },
    new NodeDatabases(false),
  );
  services.files.outside.set(PICKED.file.uri, PHOTO);
  await renderWithServices(<AddPhoto />, services);
  services.photos.answer = PICKED;
  await waitFor(() => expect(services.ledger.status().updating).toBe(false));
  await fireEvent.press(screen.getByRole("button", { name: "Choose a photo" }));
  return services;
}

test("where records are not kept on the phone, the photo's bytes go straight to the server", async () => {
  const services = await online(() => json({ id: "e1" }, 201));

  expect(await screen.findByText(/Jalada AI is reading it/)).toBeOnTheScreen();
  const sent = services.calls.find((c) => c.url.endsWith("/v1/evidence"));
  const type = new Headers(sent?.init?.headers).get("Content-Type") ?? "";
  expect(type).toMatch(/^multipart\/form-data; boundary=jalada-/);
  const body = new TextDecoder("latin1").decode(sent?.init?.body as Uint8Array);
  expect(body).toContain('name="file"; filename="receipt.jpg"');
  expect(body).toContain("Content-Type: image/jpeg");
  expect(services.files.kept.size).toBe(0);
});

test("when the server turns a photo down, it says why instead of blaming the connection", async () => {
  await online(() =>
    json(
      {
        error: {
          code: "unsupported_file",
          message: "Send a photo (JPEG, PNG or WebP) or a PDF.",
        },
      },
      415,
    ),
  );

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Send a photo (JPEG, PNG or WebP) or a PDF.",
  );
  expect(screen.queryByText(/Could not reach/)).toBeNull();
});

test("only a photo that never got an answer blames the connection", async () => {
  await online(() => {
    throw new TypeError("Network request failed");
  });

  expect(await screen.findByRole("alert")).toHaveTextContent(
    /Could not reach Jalada AI/,
  );
});
