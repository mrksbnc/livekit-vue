# Contributing

## Set up

1. Install Node.js 24.14 or later.
2. Install the dependencies, and the Chromium that the story tests run in. The repository allows
   only pnpm, at the version in the `packageManager` field of `package.json`:

    ```bash
    corepack enable
    pnpm install
    pnpm --filter stories exec playwright install --only-shell chromium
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
[Conventional Commits](https://www.conventionalcommits.org): `<type>(<scope>): <summary>`, with a
scope, a lowercase summary and no period at the end. The `PR title` workflow checks the title of
each pull request.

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

A commit that matches none of the types releases nothing.

The `Release` workflow releases the library after the `Test` workflow passes on a push to `main`.
It runs [semantic-release](https://semantic-release.gitbook.io) with `.releaserc.json`, which:

1. Reads the commits since the last `v<version>` tag, and picks the version from their types.
2. Adds the release notes to `packages/livekit-vue/CHANGELOG.md`.
3. Publishes `@mrksbnc/livekit-vue` to npm with provenance. It authenticates with npm trusted
   publishing: the trusted publisher of the package on npmjs.com names the repository
   `mrksbnc/livekit-vue` and the workflow `release.yml`. The workflow passes no npm token.
4. Commits the changelog, the version and the coverage badge as
   `chore(release): <version> [skip ci]`, tags that commit, and creates the GitHub release.

Before semantic-release runs, the workflow downloads the `coverage-report` artifact of the `Test`
run, and `.github/scripts/coverage-badge.ts` writes the covered lines to
`.github/badges/coverage.json`. The coverage badge in the README reads that file from `main`. When
the download fails, the release goes on and the badge keeps its last number.

When `main` moved on while the tests ran, the run of the newer push releases both. Never delete or
move the last tag: semantic-release reads the last version from it.

Sign your commits.

## Tests

- Put a unit test next to the file that it tests, as `X.test.ts`. Shared setup and mocks of the
  library stay in `packages/livekit-vue/test/`.
- Tests run in Vitest with jsdom. `runInScope` in `packages/livekit-vue/test/scope.ts` runs a
  composable in an effect scope, and the setup stops every such scope after each test.
- Each story is a test. Vitest renders it in headless Chromium, runs its `play` function, and checks
  its accessibility. `pnpm --filter stories test` runs the story tests.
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

CI runs the same checks, the unit tests on Node.js 24 and 26, the story tests, the bundle size
check and the Storybook build. It comments the coverage and the bundle size on the pull request, and
attaches the HTML coverage report to the run as the `coverage-report` artifact. The run summary
links to it.

## Code style

`pnpm fmt` formats the code with Oxfmt, and `pnpm lint` runs Oxlint. Beyond what they check:

- Write single-file components in the order template, script, style.
- Use `defineModel` for two-way props, and `useTemplateRef` for element refs.
- Prefer interfaces to types.
- Give a composable one typed return object, named `UseX`. Give a context the functions
  `useProvideXContext`, `useXContext` and `useMaybeXContext`.
- Style components with `lk-*` classes and `--vlk-*` tokens in `packages/livekit-vue/src/styles`. Put
  a token, a base style or a shared Sass mixin in `packages/styles/src`.
- Do not use type assertions or non-null assertions in library code. Tests may use them.
- Write every import of a file with its extension, such as `./room.ts` and `./Chat.vue`. In the
  library, import across folders with `#/`, such as `#/composables/useChat.ts`. In the stories, use
  `#stories/`. Both are the `imports` of the `package.json` of the package, and start at its `src`.
- Add or update a story in `packages/stories/src` when you change a component.

## Review

- Merge a pull request only after CI passes.
- Keep the description current: what changes, and why.
- Address each review comment with a change or a reply.
