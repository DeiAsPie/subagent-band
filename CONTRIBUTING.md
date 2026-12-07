# Contributing

Thank you for your interest in subagent-band.

## Requirements

- Claude Code 2.1.326 or newer. Check with `claude --version`.
- Bun 1.4.5 or newer. Check with `bun --version`. The file `package.json` names the pinned version in the field `packageManager`.

## Install the development dependencies

Run this command in the folder of the repository:

```bash
bun install --frozen-lockfile --ignore-scripts
```

The flag `--frozen-lockfile` makes Bun stop with an error when `bun.lock` does not match `package.json`. The flag `--ignore-scripts` stops Bun from running install scripts of the dependencies.

## Run all checks

Run every check with one command:

```bash
bun run check
```

The CI workflow runs the same script. The field `scripts` in `package.json` holds the list of checks. Run one check at a time with `bun run <script>`, for example `bun run test`. No check needs network access or a Claude login.

If you use mise, `mise run check` runs the same script.

## Run the tests

```bash
bun run test
```

The tests are every `*.test.ts` and `*.test.tsx` file under the folder. The script fails with exit code 1 when a test fails, or when hooks are off. Hooks are off with `--safe-mode`, `--bare`, or `disableAllHooks`.

Use `bun run test` and not `bun test`. The command `bun test` starts the Bun test runner, which does not run these tests.

## Lint and format

The project uses Biome for the lint and the format of the JSON files and the TypeScript sources. The configuration is in `biome.json`. Biome also finds a JSON file that is not valid. Biome does not check the Markdown files.

Check the lint and the format:

```bash
bun run lint
```

The script fails with exit code 1 when Biome finds an error. It does not change files.

Format the files:

```bash
bun run format
```

This script changes the files on disk.

## Validate the manifest

```bash
bun run validate
```

The script validates the marketplace file. It warns that no version is set. This is intended: each commit is a new version.

## Typecheck (local only)

The typecheck needs the type files of the Claude Code mod API. Claude Code creates these files in `.claude-plugin/types/` and `types/`. Both folders are listed in `.gitignore`. CI does not have these files, so the typecheck does not run in CI.

To create the type files, start Claude Code with this mod in an interactive session:

```bash
claude --plugin-dir .
```

Then run the typecheck:

```bash
bun run typecheck
```

The script skips with a message when the folder `.claude-plugin/types/` does not exist.

The typecheck needs TypeScript 5.4 or newer. The file `package.json` pins the version.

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
- Run `bun run check` before you open a pull request.
