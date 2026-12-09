import { fireEvent, screen, waitFor } from "@testing-library/react-native";

import { AskScreen } from "@/features/assistant/AskScreen";

import { json, signedInServices } from "../support/fakes";
import { renderWithServices } from "../support/render";

const THREAD = "3a4b5c6d-7e8f-4a1b-9c2d-3e4f5a6b7c8d";
const ACTION = "9f8e7d6c-5b4a-4c3d-8e2f-1a0b9c8d7e6f";
const AGREED = { required: true, given: true, notice: "Gemini" };

/** An answer that streams in, cut in awkward places, as it does over a phone network. */
function streamed(...events: [string, unknown][]): () => Response {
  return () => {
    const text = events
      .map(
        ([name, data]) => `event: ${name}\ndata: ${JSON.stringify(data)}\n\n`,
      )
      .join("");
    const encoder = new TextEncoder();
    const pieces = [text.slice(0, 17), text.slice(17, 60), text.slice(60)];
    return new Response(
      new ReadableStream({
        start(controller) {
          pieces.forEach((piece) => controller.enqueue(encoder.encode(piece)));
          controller.close();
        },
      }),
      { headers: { "Content-Type": "text/event-stream" } },
    );
  };
}

test("nothing is asked until the person allows reading with AI", async () => {
  // The first read finds no agreement; the next answer, to Allow, gives it.
  let reads = 0;
  const services = await signedInServices({
    "/v1/assistant/threads": () => json([]),
    "/v1/account/model-consent": () =>
      json({ required: true, given: reads++ > 0, notice: "Gemini" }),
  });
  await renderWithServices(<AskScreen />, services);

  expect(
    await screen.findByText("Allow reading with AI to ask about your records"),
  ).toBeOnTheScreen();
  expect(screen.queryByLabelText("Your question")).toBeNull();
  expect(
    services.calls.some((call) => call.url.endsWith("/v1/assistant/messages")),
  ).toBe(false);

  await fireEvent.press(screen.getByRole("button", { name: "Allow" }));

  expect(await screen.findByLabelText("Your question")).toBeOnTheScreen();
  const sent = services.calls.find(
    (call) =>
      call.init?.method === "POST" && call.url.endsWith("model-consent"),
  );
  expect(sent).toBeDefined();
});

test("a question is answered as the answer streams in, with a change to confirm", async () => {
  const services = await signedInServices({
    "/v1/assistant/threads": () => json([]),
    "/v1/account/model-consent": () => json(AGREED),
    "/v1/assistant/messages": streamed(
      [
        "progress",
        { stage: "looking_up", tool: "spend", label: "Adding up May" },
      ],
      [
        "answer",
        {
          thread_id: THREAD,
          text: "You spent Ksh 18,250 in May.",
          outcome: "answered",
          actions: [
            {
              id: ACTION,
              kind: "change_category",
              status: "proposed",
              summary: "Put MAMA NJERI KIOSK under Food",
              expires_at: "2026-12-10T08:00:00Z",
            },
          ],
        },
      ],
    ),
    [`/v1/assistant/actions/${ACTION}/confirm`]: () =>
      json({
        id: ACTION,
        kind: "change_category",
        status: "confirmed",
        summary: "Put MAMA NJERI KIOSK under Food",
        expires_at: "2026-12-10T08:00:00Z",
      }),
  });
  await renderWithServices(<AskScreen />, services);

  await fireEvent.press(
    await screen.findByRole("button", {
      name: "How much did I spend this month?",
    }),
  );

  expect(
    await screen.findByText("You spent Ksh 18,250 in May."),
  ).toBeOnTheScreen();
  expect(
    screen.getByText("How much did I spend this month?"),
  ).toBeOnTheScreen();
  const asked = services.calls.find((call) =>
    call.url.endsWith("/v1/assistant/messages"),
  );
  expect(JSON.parse(String(asked?.init?.body))).toEqual({
    question: "How much did I spend this month?",
    thread_id: null,
  });

  await fireEvent.press(screen.getByRole("button", { name: "Confirm" }));

  expect(await screen.findByText("Done")).toBeOnTheScreen();
  expect(screen.queryByRole("button", { name: "Confirm" })).toBeNull();
});

test("a refusal before the answer starts is explained, and the question stays in the box", async () => {
  const services = await signedInServices({
    "/v1/assistant/threads": () => json([]),
    "/v1/account/model-consent": () => json(AGREED),
    "/v1/assistant/messages": () =>
      json(
        {
          error: {
            code: "too_many_attempts",
            message: "Too many attempts. Wait a minute and try again.",
          },
        },
        429,
      ),
  });
  await renderWithServices(<AskScreen />, services);

  await fireEvent.changeText(
    await screen.findByLabelText("Your question"),
    "Where did my money go?",
  );
  await fireEvent.press(screen.getByRole("button", { name: "Ask" }));

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Too many attempts. Wait a minute and try again.",
  );
  await waitFor(() =>
    expect(screen.getByLabelText("Your question")).toHaveDisplayValue(
      "Where did my money go?",
    ),
  );
});

test("an earlier conversation opens with its messages", async () => {
  const services = await signedInServices({
    "/v1/assistant/threads": () =>
      json([
        {
          id: THREAD,
          title: "Spending in May",
          updated_at: "2026-12-01T09:00:00Z",
        },
      ]),
    "/v1/account/model-consent": () => json(AGREED),
    [`/v1/assistant/threads/${THREAD}`]: () =>
      json({
        id: THREAD,
        title: "Spending in May",
        messages: [
          {
            role: "person",
            text: "What did I spend in May?",
            at: "2026-12-01T09:00:00Z",
          },
          {
            role: "assistant",
            text: "Ksh 18,250, mostly food.",
            at: "2026-12-01T09:00:05Z",
            actions: [],
          },
        ],
      }),
  });
  await renderWithServices(<AskScreen />, services);

  await fireEvent.press(
    await screen.findByRole("button", { name: "Spending in May" }),
  );

  expect(await screen.findByText("Ksh 18,250, mostly food.")).toBeOnTheScreen();
  expect(
    screen.getByRole("button", { name: "New conversation" }),
  ).toBeOnTheScreen();
});
