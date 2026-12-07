# Contributing

Thank you for your interest in subagent-band.

## Requirements

- Claude Code 2.1.326 or newer. Check with `claude --version`.
- Bun 1.4.5 or newer. Check with `bun --version`. The file `package.json` names the pinned version in the field `packageManager`.
- mise, to run the tasks. See `mise.toml`.
- jq, to check the JSON files. Check with `jq --version`.

## Install the development dependencies

Run this command in the folder of the repository:

```bash
bun install --frozen-lockfile --ignore-scripts
```

The flag `--frozen-lockfile` makes Bun stop with an error when `bun.lock` does not match `package.json`. The flag `--ignore-scripts` stops Bun from running install scripts of the dependencies.

## Run all checks

Run every check with one command:

```bash
mise run check
```

The command runs the tasks `test`, `json`, `validate`, `lint`, and `typecheck`. Run one task at a time with `mise run <task>`, for example `mise run test`. No task needs network access or a Claude login. The task `typecheck` is local only. See the section about the typecheck below.

## Run the tests

```bash
bun run test
```

This runs `claude plugin test .`. The command runs every `*.test.ts` and `*.test.tsx` file under the folder. The command fails with exit code 1 when a test fails, or when hooks are off. Hooks are off with `--safe-mode`, `--bare`, or `disableAllHooks`.

Use `bun run test` and not `bun test`. The command `bun test` starts the Bun test runner, which does not run these tests.

## Lint and format

The project uses Biome for the lint and the format of the JSON files and the TypeScript sources. The configuration is in `biome.json`. Biome does not check the Markdown files.

Check the lint and the format:

```bash
mise run lint
```

This runs `bunx biome ci .`, the same command as the CI workflow. The command fails with exit code 1 when Biome finds an error.

Format the files:

```bash
bun run format
```

This runs `biome format --write .`. The flag `--write` changes the files on disk. Without this flag, the command only reports the differences.

## Validate the manifests

Check that each JSON file is valid:

```bash
jq --exit-status . .claude-plugin/marketplace.json .claude-plugin/plugin.json hooks/hooks.json tsconfig.json package.json
```

The flag `--exit-status` makes `jq` exit with a non-zero code when the last output value is false or null. It also exits with a non-zero code when there is no output. An invalid JSON file also makes `jq` exit with a non-zero code.

Validate the marketplace file:

```bash
claude plugin validate .claude-plugin/marketplace.json
```

The check warns that no version is set. This is intended: each commit is a new version.

## Typecheck (local only)

The typecheck does not run in CI. It needs the type files of the Claude Code mod API. Claude Code creates these files in `.claude-plugin/types/` and `types/`. Both folders are listed in `.gitignore`.

To create the type files, start Claude Code with this mod in an interactive session:

```bash
claude --plugin-dir .
```

Then run the typecheck:

```bash
mise run typecheck
```

The task skips with a message when the folder `.claude-plugin/types/` does not exist.

The typecheck needs TypeScript 5.4 or newer. The project pins TypeScript 5.9.3 in `package.json`.

## Test the mod live

Start Claude Code with the local folder of the mod:

```bash
claude --plugin-dir .
```

The flag `--plugin-dir` loads the mod from the folder for this session only. Start a subagent and check its row in the agent list.

## Dependencies

Bun reads the exact versions in `bun.lock`. Commit `bun.lock` when the dependencies change. Do not add a `package-lock.json` or a `yarn.lock`.

Add a development dependency with an exact version. For example:

```bash
bun add --exact --dev @biomejs/biome@2.6.10
```

The flag `--exact` stores the version without a caret (`^`). The flag `--dev` stores the package as a development dependency.

## Commits and pull requests

- Use Conventional Commit messages, for example `feat: add row for teammates`.
- Do not commit the folders that `.gitignore` lists: `node_modules/`, `types/`, `.claude-plugin/types/`, `.claude/`.
- Run `mise run check` before you open a pull request.
