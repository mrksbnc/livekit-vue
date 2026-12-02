# Contributing

## Set up

1. Install Node.js 22.12 or later.
2. Install the dependencies. The repository allows only pnpm, at the version in the
   `packageManager` field of `package.json`:

    ```bash
    corepack enable
    pnpm install
    ```

3. To try a change in a real room, copy `.env.example` to `.env.local`, set `LIVEKIT_URL`,
   `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET`, and run `pnpm dev`. The dev server signs a
   participant token when you select **Generate a token** in the playground.

## Branches

- Branch from `main`. Name the branch `<type>/<topic>`, for example `feat/storybook` or
  `docs/library`.
- Split a large change into a stack of dependent pull requests with
  [`gh stack`](https://github.com/github/gh-stack). Each branch holds one concern.

## Commits and pull requests

Commit messages and pull request titles follow
[Conventional Commits](https://www.conventionalcommits.org): `<type>(<scope>): <summary>`. The
scope is optional.

| Type       | Use for                               |
| ---------- | ------------------------------------- |
| `feat`     | A new component, composable or prop   |
| `fix`      | A bug fix                             |
| `refactor` | A code change that keeps the behavior |
| `docs`     | Documentation                         |
| `test`     | Tests only                            |
| `build`    | The build and the workspace           |
| `ci`       | The GitHub workflows                  |
| `chore`    | Dependencies and other tooling        |
| `breaking` | A change that breaks the public API   |

The type sets the next version:

- `feat` raises the minor version.
- `breaking` raises the major version. Do not write `!` after the scope.
- Every other type raises the patch version.

No workflow releases the package yet. A maintainer releases it by hand from `main`:

1. Find the highest type since the last tag with `git log <last-tag>..main --format=%s`, and set
   `version` in `packages/livekit-vue/package.json` from it.
2. Merge that change, then tag the merge commit as `v<version>` and push the tag.
3. Run `pnpm --filter @mrksbnc/livekit-vue publish`. It type-checks and builds the library, and
   adds the license to the package.

Sign your commits.

## Tests

- Put a unit test next to the file that it tests, as `X.test.ts`. Shared setup and mocks of the
  library stay in `packages/livekit-vue/test/`.
- Tests run in Vitest with jsdom. `runInScope` in `packages/livekit-vue/test/scope.ts` runs a
  composable in an effect scope, and the setup stops every such scope after each test.
- `pnpm test:coverage` fails when the coverage of the library drops below the thresholds in
  `packages/livekit-vue/vitest.config.ts`. CI runs it on each pull request.
- Run the checks before you push:

    ```bash
    pnpm check
    ```

    `pnpm check` runs the format check and the linter on the repository, and then Turbo runs the
    type check, the tests and the build of each package, and checks the published types of the
    library with Are the Types Wrong. Turbo caches each task, so a second run
    repeats only the tasks whose inputs changed.

CI runs the same checks, the tests on Node.js 22, 24 and 26, the bundle size check and the Storybook
build. It comments the coverage and the bundle size on the pull request, and attaches the HTML
coverage report to the run as the `coverage-report` artifact. The run summary links to it.

## Code style

`pnpm fmt` formats the code with Oxfmt, and `pnpm lint` runs Oxlint. Beyond what they check:

- Write single-file components in the order template, script, style.
- Use `defineModel` for two-way props, and `useTemplateRef` for element refs.
- Prefer interfaces to types.
- Give a composable one typed return object, named `UseX`. Give a context the functions
  `useProvideXContext`, `useXContext` and `useMaybeXContext`.
- Style components with `lk-*` classes and `--vlk-*` tokens in `packages/livekit-vue/src/styles`.
- Do not use type assertions or non-null assertions in library code. Tests may use them.
- Add or update a story in `packages/stories/src` when you change a component.

## Review

- Merge a pull request only after CI passes.
- Keep the description current: what changes, and why.
- Address each review comment with a change or a reply.
