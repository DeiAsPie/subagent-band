import type { AgentInfo, ModelEffort } from "claude-code";
import { expect, test } from "claude-code/testing";

const PLUGIN = "subagent-band";
const SESSION = { cwd: "/", surface: "terminal", isInteractive: true } as const;
const SURFACES = ["terminal", "desktop", "vscode", "mobile"] as const;
const VALUES =
  /claude-|Haiku|Sonnet|\((low|medium|high|xhigh|max|none sent)\)|pending/;
const BAND = {
  plugin: PLUGIN,
  component: "AbovePrompt",
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: true,
    maxRows: 6,
    bodyColumns: 80,
    scroll: { offset: 0, bodyRows: 5 },
    view: {},
  },
} as const;

function agent(over: Partial<AgentInfo>): AgentInfo {
  return {
    id: "a1",
    description: "a task",
    type: "Explore",
    status: "running",
    taskStatus: "running",
    kind: "local_agent",
    label: "a task",
    startTime: 1,
    cwd: "/",
    tokenCount: 0,
    tokenSamples: [],
    hasRow: true,
    ...over,
  };
}

// The props the engine gives an AgentRow: the agent as agent.list gives it, and the row's own fields.
// The body is 120 columns unless a test says otherwise.
function rowOf(a: AgentInfo, columns = 120) {
  return { ...a, rowIds: [a.id], isHidden: false, columns };
}

test("a running subagent row shows the model and the effort it carried, on every surface", async ($, on) => {
  on("agent.list", () => ({ value: [a] }));
  on("session.start", (_, e) => ({ cwd: e.cwd }));
  await $.session.start(SESSION);
  const a = agent({
    lastRequest: { at: 1, model: "claude-haiku-5-5", effort: "low" },
  });

  for (const surface of SURFACES) {
    const ui = await $.ui.mount({
      plugin: PLUGIN,
      surface: surface,
      component: "AgentRow",
      requestId: a.id,
      props: rowOf(a),
    });
    expect(
      (await ui.find({ type: "Text", text: /Haiku 5.5/ }))?.text?.trim(),
    ).toBe("Haiku 5.5 (low) |");
    expect(JSON.stringify(await ui.drawn())).toContain('"type":"engine"');
    await ui.unmount();
  }
});

test("two rows of one type each show their own pair, matched by agent id", async ($, on) => {
  on("agent.list", () => ({ value: [first, second] }));
  on("session.start", (_, e) => ({ cwd: e.cwd }));
  await $.session.start(SESSION);
  const first = agent({
    id: "a1",
    type: "general-purpose",
    startTime: 1,
    lastRequest: { at: 1, model: "claude-sonnet-5-5", effort: "max" },
  });
  const second = agent({
    id: "a2",
    type: "general-purpose",
    startTime: 2,
    lastRequest: { at: 2, model: "claude-haiku-5-5", effort: "low" },
  });

  const ui1 = await $.ui.mount({
    plugin: PLUGIN,
    surface: "terminal",
    component: "AgentRow",
    requestId: first.id,
    props: rowOf(first),
  });
  expect(
    (await ui1.find({ type: "Text", text: /Sonnet 5.5/ }))?.text?.trim(),
  ).toBe("Sonnet 5.5 (max) |");
  await ui1.unmount();

  const ui2 = await $.ui.mount({
    plugin: PLUGIN,
    surface: "terminal",
    component: "AgentRow",
    requestId: second.id,
    props: rowOf(second),
  });
  expect(
    (await ui2.find({ type: "Text", text: /Haiku 5.5/ }))?.text?.trim(),
  ).toBe(`${"Haiku 5.5 (low)".padEnd(16)} |`);
  await ui2.unmount();
});

test("a running subagent with no request yet reads pending, never unknown; a request with no effort reads as none sent", async ($, on) => {
  on("agent.list", () => ({ value: [unanswered, noEffort] }));
  on("session.start", (_, e) => ({ cwd: e.cwd }));
  await $.session.start(SESSION);
  const unanswered = agent({ id: "a1", type: "Explore" });
  const noEffort = agent({
    id: "a2",
    type: "Plan",
    lastRequest: { at: 1, model: "claude-haiku-5-5" },
  });

  const ui1 = await $.ui.mount({
    plugin: PLUGIN,
    surface: "terminal",
    component: "AgentRow",
    requestId: unanswered.id,
    props: rowOf(unanswered),
  });
  expect(
    (await ui1.find({ type: "Text", text: /pending/ }))?.text?.trim(),
  ).toBe(`${"pending".padEnd(21)} |`);
  expect(await ui1.find({ type: "Text", text: /unknown/ })).toBeUndefined();
  await ui1.unmount();

  const ui2 = await $.ui.mount({
    plugin: PLUGIN,
    surface: "terminal",
    component: "AgentRow",
    requestId: noEffort.id,
    props: rowOf(noEffort),
  });
  expect(
    (await ui2.find({ type: "Text", text: /Haiku 5.5/ }))?.text?.trim(),
  ).toBe("Haiku 5.5 (none sent) |");
  await ui2.unmount();
});

test("a row narrower than 100 columns drops the effort and keeps the model; the value is never cut at 100", async ($, on) => {
  on("agent.list", () => ({ value: [a] }));
  on("session.start", (_, e) => ({ cwd: e.cwd }));
  await $.session.start(SESSION);
  const a = agent({
    lastRequest: { at: 1, model: "claude-haiku-5-5", effort: "xhigh" },
  });

  const narrow = await $.ui.mount({
    plugin: PLUGIN,
    surface: "terminal",
    component: "AgentRow",
    requestId: a.id,
    props: rowOf(a, 80),
  });
  expect(
    (await narrow.find({ type: "Text", text: /Haiku 5.5/ }))?.text?.trim(),
  ).toBe("Haiku 5.5 |");
  expect(
    await narrow.find({
      type: "Text",
      text: /\((low|medium|high|xhigh|max|none sent)\)/,
    }),
  ).toBeUndefined();
  await narrow.unmount();

  const wide = await $.ui.mount({
    plugin: PLUGIN,
    surface: "terminal",
    component: "AgentRow",
    requestId: a.id,
    props: rowOf(a, 100),
  });
  expect(
    (await wide.find({ type: "Text", text: /Haiku 5.5/ }))?.text?.trim(),
  ).toBe("Haiku 5.5 (xhigh) |");
  await wide.unmount();
});

test("a finished subagent shows no model or effort", async ($, on) => {
  on("session.start", (_, e) => ({ cwd: e.cwd }));
  await $.session.start(SESSION);
  const done = agent({
    status: "completed",
    taskStatus: "completed",
    lastRequest: { at: 1, model: "claude-haiku-5-5", effort: "low" },
  });

  const ui = await $.ui.mount({
    plugin: PLUGIN,
    surface: "terminal",
    component: "AgentRow",
    requestId: done.id,
    props: rowOf(done),
  });
  expect(await ui.find({ type: "Text", text: VALUES })).toBeUndefined();
  await ui.unmount();
});

test("a failed subagent shows no model or effort", async ($, on) => {
  on("session.start", (_, e) => ({ cwd: e.cwd }));
  await $.session.start(SESSION);
  const failed = agent({
    status: "failed",
    taskStatus: "failed",
    lastRequest: { at: 1, model: "claude-haiku-5-5", effort: "low" },
  });

  const ui = await $.ui.mount({
    plugin: PLUGIN,
    surface: "terminal",
    component: "AgentRow",
    requestId: failed.id,
    props: rowOf(failed),
  });
  expect(await ui.find({ type: "Text", text: VALUES })).toBeUndefined();
  await ui.unmount();
});

test("a killed subagent shows no model or effort", async ($, on) => {
  on("session.start", (_, e) => ({ cwd: e.cwd }));
  await $.session.start(SESSION);
  const killed = agent({
    status: "killed",
    taskStatus: "killed",
    lastRequest: { at: 1, model: "claude-haiku-5-5", effort: "low" },
  });

  const ui = await $.ui.mount({
    plugin: PLUGIN,
    surface: "terminal",
    component: "AgentRow",
    requestId: killed.id,
    props: rowOf(killed),
  });
  expect(await ui.find({ type: "Text", text: VALUES })).toBeUndefined();
  await ui.unmount();
});

test("a teammate row shows no model or effort, running or idle", async ($, on) => {
  let listed: AgentInfo[] = [];
  on("agent.list", () => ({ value: listed }));
  on("session.start", (_, e) => ({ cwd: e.cwd }));
  await $.session.start(SESSION);

  for (const status of ["running", "idle"] as const) {
    const mate = agent({
      kind: "in_process_teammate",
      status,
      lastRequest: { at: 1, model: "claude-haiku-5-5", effort: "low" },
    });
    listed = [mate];
    const ui = await $.ui.mount({
      plugin: PLUGIN,
      surface: "terminal",
      component: "AgentRow",
      requestId: mate.id,
      props: rowOf(mate),
    });
    expect(await ui.find({ type: "Text", text: VALUES })).toBeUndefined();
    await ui.unmount();
  }
});

test("a running teammate does not widen the value field of a subagent row", async ($, on) => {
  const sub = agent({
    id: "a1",
    lastRequest: { at: 1, model: "claude-haiku-5-5", effort: "low" },
  });
  const mate = agent({
    id: "a2",
    kind: "in_process_teammate",
    lastRequest: { at: 1, model: "claude-sonnet-5-5", effort: "medium" },
  });
  on("agent.list", () => ({ value: [sub, mate] }));
  on("session.start", (_, e) => ({ cwd: e.cwd }));
  await $.session.start(SESSION);

  const ui = await $.ui.mount({
    plugin: PLUGIN,
    surface: "terminal",
    component: "AgentRow",
    requestId: sub.id,
    props: rowOf(sub),
  });
  expect(
    (await ui.find({ type: "Text", text: /Haiku 5.5/ }))?.text?.trim(),
  ).toBe("Haiku 5.5 (low) |");
  await ui.unmount();
});

test("a pending or waiting subagent row shows the model and the effort", async ($, on) => {
  let listed: AgentInfo[] = [];
  on("agent.list", () => ({ value: listed }));
  on("session.start", (_, e) => ({ cwd: e.cwd }));
  await $.session.start(SESSION);

  for (const status of ["pending", "waiting"] as const) {
    const a = agent({
      status,
      lastRequest: { at: 1, model: "claude-haiku-5-5", effort: "low" },
    });
    listed = [a];
    const ui = await $.ui.mount({
      plugin: PLUGIN,
      surface: "terminal",
      component: "AgentRow",
      requestId: a.id,
      props: rowOf(a),
    });
    expect(
      (await ui.find({ type: "Text", text: /Haiku 5.5/ }))?.text?.trim(),
      status,
    ).toBe("Haiku 5.5 (low) |");
    await ui.unmount();
  }
});

test("a subagent the engine drops leaves nothing above the prompt, and no No subagent line", async ($, on) => {
  let listed: AgentInfo[] = [
    agent({ lastRequest: { at: 1, model: "claude-haiku-5-5", effort: "low" } }),
  ];
  on("agent.list", () => ({ value: listed }));
  on("session.start", (_, e) => ({ cwd: e.cwd }));

  await $.session.start(SESSION);
  listed = [];

  const band = await $.ui.mount({ ...BAND, surface: "terminal" });
  expect(await band.find({ type: "Text", text: VALUES })).toBeUndefined();
  expect(
    await band.find({ type: "Text", text: /No subagent yet/ }),
  ).toBeUndefined();
  await band.unmount();
});

test("the value field takes the longest value among the rows on screen, so every row shows its type name in one column", async ($, on) => {
  on("session.start", (_, e) => ({ cwd: e.cwd }));
  on("agent.list", () => ({ value: rows }));
  await $.session.start(SESSION);
  const rows = [
    agent({
      id: "a1",
      lastRequest: { at: 1, model: "claude-haiku-5-5", effort: "low" },
    }),
    agent({
      id: "a2",
      lastRequest: { at: 1, model: "claude-haiku-5-5", effort: "medium" },
    }),
    agent({
      id: "a3",
      lastRequest: { at: 1, model: "claude-haiku-5-5", effort: "high" },
    }),
    agent({
      id: "a4",
      lastRequest: { at: 1, model: "claude-haiku-5-5", effort: "xhigh" },
    }),
    agent({
      id: "a5",
      lastRequest: { at: 1, model: "claude-sonnet-5-5", effort: "max" },
    }),
    agent({ id: "a6", lastRequest: { at: 1, model: "claude-sonnet-5-5" } }),
    agent({ id: "a8" }),
  ];

  for (const row of rows) {
    const wide = await $.ui.mount({
      plugin: PLUGIN,
      surface: "terminal",
      component: "AgentRow",
      requestId: row.id,
      props: rowOf(row),
    });
    expect(
      (await wide.find({ type: "Text", text: /Haiku|Sonnet|unknown|pending/ }))
        ?.text?.length,
    ).toBe(25);
    await wide.unmount();

    const narrow = await $.ui.mount({
      plugin: PLUGIN,
      surface: "terminal",
      component: "AgentRow",
      requestId: row.id,
      props: rowOf(row, 80),
    });
    expect(
      (
        await narrow.find({
          type: "Text",
          text: /Haiku|Sonnet|unknown|pending/,
        })
      )?.text?.length,
    ).toBe(13);
    await narrow.unmount();
  }
});

test("an empty model id reads unknown, and control characters in a model id or effort are dropped", async ($, on) => {
  on("agent.list", () => ({ value: [empty, escaped] }));
  on("session.start", (_, e) => ({ cwd: e.cwd }));
  await $.session.start(SESSION);
  const empty = agent({
    id: "a1",
    lastRequest: { at: 1, model: "", effort: "low" },
  });
  const escaped = agent({
    id: "a2",
    lastRequest: {
      at: 1,
      model: "claude-haiku-5-5\x1b[31m",
      // Not a ModelEffort on purpose: the row must drop the control byte.
      effort: "high\x07" as unknown as ModelEffort,
    },
  });

  const ui1 = await $.ui.mount({
    plugin: PLUGIN,
    surface: "terminal",
    component: "AgentRow",
    requestId: empty.id,
    props: rowOf(empty),
  });
  expect(
    (await ui1.find({ type: "Text", text: /unknown/ }))?.text?.trim(),
  ).toBe(`${"unknown (low)".padEnd(27)} |`);
  await ui1.unmount();

  const ui2 = await $.ui.mount({
    plugin: PLUGIN,
    surface: "terminal",
    component: "AgentRow",
    requestId: escaped.id,
    props: rowOf(escaped),
  });
  const shown =
    (await ui2.find({ type: "Text", text: /claude-haiku-5-5/ }))?.text ?? "";
  expect(shown.trim()).toBe("claude-haiku-5-5[31m (high) |");
  // Untrimmed on purpose: trim() would hide a control whitespace (tab, newline) at either end.
  expect(
    shown
      .split("")
      .some((char) => char.charCodeAt(0) < 0x20 || char.charCodeAt(0) === 0x7f),
  ).toBe(false);
  await ui2.unmount();
});

test("a C1 control character in a model id or effort is dropped, so the row keeps its label", async ($, on) => {
  on("agent.list", () => ({ value: [a] }));
  on("session.start", (_, e) => ({ cwd: e.cwd }));
  await $.session.start(SESSION);
  const a = agent({
    lastRequest: {
      at: 1,
      // Both ends of the C1 range and the one-byte escape introducer between them.
      model: "claude-haiku-5-5\x80\x9b\x9f",
      // Not a ModelEffort on purpose: the row must drop the control character.
      effort: "high\x9b" as unknown as ModelEffort,
    },
  });

  const ui = await $.ui.mount({
    plugin: PLUGIN,
    surface: "terminal",
    component: "AgentRow",
    requestId: a.id,
    props: rowOf(a),
  });
  expect((await ui.find({ type: "Text", text: /\|/ }))?.text?.trim()).toBe(
    "Haiku 5.5 (high) |",
  );
  await ui.unmount();
});

test("a model id with no minor number is shown as a display name", async ($, on) => {
  on("agent.list", () => ({ value: [a] }));
  on("session.start", (_, e) => ({ cwd: e.cwd }));
  await $.session.start(SESSION);
  const a = agent({
    lastRequest: { at: 1, model: "claude-opus-5", effort: "low" },
  });

  const ui = await $.ui.mount({
    plugin: PLUGIN,
    surface: "terminal",
    component: "AgentRow",
    requestId: a.id,
    props: rowOf(a),
  });
  expect((await ui.find({ type: "Text", text: /\|/ }))?.text?.trim()).toBe(
    "Opus 5 (low) |",
  );
  await ui.unmount();
});

test("a model id with a date suffix is shown as sent, and not cut", async ($, on) => {
  let listed: AgentInfo[] = [];
  on("agent.list", () => ({ value: listed }));
  on("session.start", (_, e) => ({ cwd: e.cwd }));
  await $.session.start(SESSION);

  for (const model of [
    "claude-haiku-5-5-20251001",
    "claude-sonnet-4-20250514",
  ]) {
    const dated = agent({ lastRequest: { at: 1, model, effort: "low" } });
    listed = [dated];
    const ui = await $.ui.mount({
      plugin: PLUGIN,
      surface: "terminal",
      component: "AgentRow",
      requestId: dated.id,
      props: rowOf(dated),
    });
    expect((await ui.find({ type: "Text", text: /\|/ }))?.text?.trim()).toBe(
      `${model} (low) |`,
    );
    await ui.unmount();
  }
});

test("one row alone shows a tight pipe: its value field is its own value's width, a finished row does not widen it", async ($, on) => {
  const alone = agent({
    id: "a1",
    lastRequest: { at: 1, model: "claude-haiku-5-5", effort: "low" },
  });
  const done = agent({
    id: "a2",
    status: "completed",
    taskStatus: "completed",
    lastRequest: { at: 2, model: "claude-sonnet-5-5", effort: "max" },
  });
  on("agent.list", () => ({ value: [alone, done] }));
  on("session.start", (_, e) => ({ cwd: e.cwd }));
  await $.session.start(SESSION);

  const ui = await $.ui.mount({
    plugin: PLUGIN,
    surface: "terminal",
    component: "AgentRow",
    requestId: alone.id,
    props: rowOf(alone),
  });
  expect(
    (await ui.find({ type: "Text", text: /Haiku 5.5/ }))?.text?.trim(),
  ).toBe("Haiku 5.5 (low) |");
  await ui.unmount();
});

test("two rows on one screen align: the value field takes the longer value's width", async ($, on) => {
  const haiku = agent({
    id: "a1",
    type: "general-purpose",
    lastRequest: { at: 1, model: "claude-haiku-5-5", effort: "low" },
  });
  const sonnet = agent({
    id: "a2",
    type: "general-purpose",
    startTime: 2,
    lastRequest: { at: 2, model: "claude-sonnet-5-5" },
  });
  on("agent.list", () => ({ value: [haiku, sonnet] }));
  on("session.start", (_, e) => ({ cwd: e.cwd }));
  await $.session.start(SESSION);

  const ui1 = await $.ui.mount({
    plugin: PLUGIN,
    surface: "terminal",
    component: "AgentRow",
    requestId: haiku.id,
    props: rowOf(haiku),
  });
  expect(
    (await ui1.find({ type: "Text", text: /Haiku 5.5/ }))?.text?.trim(),
  ).toBe(`${"Haiku 5.5 (low)".padEnd(22)} |`);
  await ui1.unmount();

  const ui2 = await $.ui.mount({
    plugin: PLUGIN,
    surface: "terminal",
    component: "AgentRow",
    requestId: sonnet.id,
    props: rowOf(sonnet),
  });
  expect(
    (await ui2.find({ type: "Text", text: /Sonnet 5.5/ }))?.text?.trim(),
  ).toBe("Sonnet 5.5 (none sent) |");
  await ui2.unmount();
});
