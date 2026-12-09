import { readEvents } from "@/features/assistant/assistant-api";

test("complete events are read and the start of the next one is kept", () => {
  const { events, rest } = readEvents(
    'event: progress\ndata: {"stage":"thinking","tool":null,"label":null}\n\n' +
      'event: answer\ndata: {"thread_',
  );

  expect(events).toEqual([
    {
      event: "progress",
      data: { stage: "thinking", tool: null, label: null },
    },
  ]);
  expect(rest).toBe('event: answer\ndata: {"thread_');
});

test("line endings from any server are read the same", () => {
  const { events } = readEvents(
    'event: error\r\ndata: {"code":"failed","message":"Try again."}\r\n\r\n',
  );

  expect(events).toEqual([
    { event: "error", data: { code: "failed", message: "Try again." } },
  ]);
});

test("a broken event is skipped rather than ending the conversation", () => {
  const { events } = readEvents("event: answer\ndata: {nope\n\n");

  expect(events).toEqual([]);
});
