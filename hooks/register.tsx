import type { AgentInfo, Register } from "claude-code";

const UNKNOWN = "unknown";

// Shown while a running subagent has made no request yet: its values are not known, so none is guessed.
const PENDING = "pending";

// Below this many columns the row drops the effort and keeps the model. The model and the effort, padded,
// take 25 columns, so the type and task names give way first. Assumed, not measured on screen.
const FULL_ROW_COLUMNS = 100;

// The statuses of a subagent still at work. A finished, failed or killed one shows no values. 'idle' is a
// teammate's between-turns state (AgentStatus), so it is left out with the teammates below.
const RUNNING = new Set<string>(["pending", "running", "waiting"]);

// Drawn after the value. The whole added text is dim, as the status line's model is.
const SEPARATOR = " | ";

// Drawn after the effort when the last request did not carry the effort level set for the subagent.
const DIFFERS = "*";

// The value field is as wide as the longest value among the rows on screen now (see valueWidth), so one row
// alone gets a tight pipe and several rows line their type names up. A longer value is not cut: its type name moves right.

// A model id that is exactly claude-<family>-<major>, with or without -<minor>. Any other id is shown as sent.
// A number has at most two digits, so an eight-digit date suffix is never read as a minor number.
const MODEL_ID = /^claude-([a-z]+)-(\d{1,2})(?:-(\d{1,2}))?$/;

// Control characters, escape bytes included: C0, DEL and C1. A model or effort from the API must not colour or move
// the row, and the engine refuses a tree that holds one, so the row would lose its label.
// A code point is one item here, so a surrogate pair is kept whole and only the control code points go.
function stripControl(text: string): string {
  return [...text]
    .filter((char) => {
      const code = char.charCodeAt(0);
      return code >= 0x20 && (code < 0x7f || code > 0x9f);
    })
    .join("");
}

// 'claude-haiku-5-5' becomes 'Haiku 5.5', and 'claude-opus-5' becomes 'Opus 5'. An id with a date suffix, or any
// other id, is returned unchanged.
function displayName(model: string): string {
  const match = MODEL_ID.exec(model);

  if (match === null) {
    return model;
  }

  const [, family = "", major = "", minor] = match;
  const version = minor === undefined ? major : `${major}.${minor}`;
  return `${family.charAt(0).toUpperCase() + family.slice(1)} ${version}`;
}

// The text a row shows in the value field, before padding: the model that answered the last request, as a
// display name, then on a wide row the effort it carried in parentheses. Never the values a subagent was set to
// run on: an effort level set for it only decides the marker.
function valueText(agent: AgentInfo, narrow: boolean): string {
  const request = agent.lastRequest;

  if (request === undefined) {
    return PENDING;
  }

  const model = displayName(stripControl(request.model ?? "")) || UNKNOWN;

  if (narrow) {
    return model;
  }

  const effort =
    request.effort === undefined
      ? "none sent"
      : stripControl(String(request.effort));
  // An effort set as a number is not compared: a request can leave it out, as a run on 2.1.355 showed.
  const differs =
    typeof agent.effort === "string" && agent.effort !== request.effort;
  return `${model} (${effort}${differs ? DIFFERS : ""})`;
}

// Only a running subagent with a row shows a value, so only its value counts toward the width.
function isShowingValue(agent: AgentInfo): boolean {
  return (
    agent.kind === "local_agent" && agent.hasRow && RUNNING.has(agent.status)
  );
}

// The width of the value field: the longest value among the rows on screen, the row itself included. One
// row alone takes its own width; several rows share the longest, so every type name starts in one column.
function valueWidth(
  self: AgentInfo,
  agents: AgentInfo[],
  narrow: boolean,
): number {
  let width = valueText(self, narrow).length;

  for (const agent of agents) {
    if (isShowingValue(agent)) {
      width = Math.max(width, valueText(agent, narrow).length);
    }
  }

  return width;
}

// Padded to the width of the value field, so a short value gets spaces, not a shift.
function labelOf(agent: AgentInfo, width: number, narrow: boolean): string {
  return valueText(agent, narrow).padEnd(width) + SEPARATOR;
}

// The engine draws each row; a running subagent's row gets its model and effort before the engine's columns.
// The engine asks per agent (requestId is its id), so two rows of one type never mix. Nothing is kept
// between draws, so a finished, dropped or cleared subagent leaves nothing behind.
export const register: Register = (on) => {
  on("ui.render", { component: "AgentRow" }, async ($, e, next) => {
    const engine = await next(e);

    if (e.props.kind !== "local_agent" || !RUNNING.has(e.props.status)) {
      return engine;
    }

    const { Box, Text } = $.ui.resolve(e);
    const narrow =
      e.props.columns !== undefined && e.props.columns < FULL_ROW_COLUMNS;

    // Read at each draw and kept nowhere: the engine lists every row, so this row sees the others' values.
    const width = valueWidth(e.props, await $.agent.list(), narrow);

    // The added text keeps its full width (flexShrink 0); the engine's own columns take the shrink instead.
    return (
      <Box flexDirection="row">
        <Box flexShrink={0}>
          <Text dimColor wrap="clip">
            {labelOf(e.props, width, narrow)}
          </Text>
        </Box>
        {engine}
      </Box>
    );
  });
};
