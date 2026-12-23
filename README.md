# subagent-band

subagent-band is a Claude Code mod. It shows the model and the effort of each running subagent. The values appear on the subagent's row in the agent list, under the status line. The Claude Code mod docs show the agent row in the terminal and in the VS Code Focus view. Desktop and mobile are not tested.

For a subagent that runs on Haiku 5.5 with medium effort, the row starts with:

```
Haiku 5.5 (medium) |
```

![Agent list showing a subagent row with model and effort, for example Haiku 5.5 (high)](assets/agent-row.png)

The image shows the row of a subagent in the agent list.

## Requirement

- Claude Code 2.1.326 or newer (first version with AgentRow).
- Tested with Claude Code 2.1.347. The author checked the live display on a screen. See the known limits below.

Check your version:

```bash
claude --version
```

## Install

In Claude Code, run these two commands:

```
/plugin marketplace add DeiAsPie/subagent-band
/plugin install subagent-band@subagent-band
```

Or run these commands in a shell:

```bash
claude plugin marketplace add DeiAsPie/subagent-band --scope user
claude plugin install subagent-band@subagent-band --scope user
```

The flag `--scope user` sets the scope of the install to your user account.

## Update

At this time, an update can fail with the message `GitHub didn't say whether this is still the same repository`. The cause is a [known bug in Claude Code](https://github.com/anthropics/claude-code/issues/117873) with repositories that use SHA-256 commit ids, as this one does. Auto-update can fail for the same reason. Until the bug is fixed, remove the mod and install it again to get a new version. Run these commands in a shell:

```bash
claude plugin marketplace remove subagent-band
claude plugin marketplace add DeiAsPie/subagent-band --scope user
claude plugin install subagent-band@subagent-band --scope user
```

The first command also uninstalls the mod. Restart Claude Code after the last command.

When the bug is fixed, use the steps below.

Auto-update is off for this mod unless you turn it on. To turn it on, run `/plugin` in a session, go to the **Marketplaces** tab, select `subagent-band`, and turn on auto-update.

To update by hand, run this command in a session:

```
/plugin marketplace update subagent-band
```

Or run this command in a shell:

```bash
claude plugin update subagent-band@subagent-band
```

Restart Claude Code to apply the update.

## Uninstall

Run these commands in a shell:

```bash
claude plugin uninstall subagent-band@subagent-band --scope user
claude plugin marketplace remove subagent-band
```

The flag `--scope user` names the scope of the install that you remove.

## How the values are read

- **Model**: the model that answered the subagent's last request. The model id is shown as a display name. For example, `claude-haiku-5-5` is shown as `Haiku 5.5`, and `claude-opus-5` is shown as `Opus 5`. Any other id, such as one with a date suffix, is shown as it was sent.
- **Effort**: the effort that was sent with that last request. If the request sent no effort, the row shows `none sent`.
- **`*` after the effort**: the last request did not carry the effort level that was set for this subagent. For example, `Opus 4.6 (high*)` for a subagent that was set to `xhigh`. A subagent with no effort of its own, or with an effort set as a number, gets no `*`.
- **pending**: the subagent has not sent a request yet.
- **unknown**: the model id is empty.
- The mod does not show the values that a subagent was set to use. It shows the values of the requests that the subagent sent, and a `*` when the effort differs from the level that was set.
- A finished, failed or killed subagent shows no values. A teammate row shows no values.

## Known limits

- A new row can show `pending` for a few seconds. The values refresh about every 5 seconds.
- Below 100 columns, the row hides the effort and its `*`, and shows only the model. The limit of 100 columns is an assumption. It was not measured on a screen.
- A long model id moves the type name of the row to the right. The value is not cut.
- A row disappears when its subagent ends.
- The author checked the live display on a screen. Desktop and mobile were not tested. The test file lists four surfaces (terminal, desktop, VS Code and mobile), but a test does not use a screen.

## License

subagent-band is free software under the GNU Affero General Public License, version 3 only (AGPL-3.0-only). See [LICENSE](LICENSE).

## Security

Mods run with your permissions. They are not sandboxed. A mod can read and change the files that your user account can change. Read the code before you install a mod.

To report a security problem, see [SECURITY.md](SECURITY.md).

## Contributing

To set up the development tools, run this command in the folder of the repository:

```bash
bun install --frozen-lockfile --ignore-scripts
```

Run all checks with `bun run check`.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the tests and the checks.
