<p align="center">
    <a href="https://livekit.io"><picture><source media="(prefers-color-scheme: dark)" srcset="https://cdn.simpleicons.org/livekit/white"><img src="https://cdn.simpleicons.org/livekit/black" alt="LiveKit" height="56"></picture></a>
    &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
    <a href="https://vuejs.org"><img src="https://vuejs.org/logo.svg" alt="Vue" height="56"></a>
</p>

<h1 align="center">LiveKit Vue</h1>

<p align="center">
    <a href="https://github.com/mrksbnc/livekit-vue/actions/workflows/test.yml"><img src="https://img.shields.io/github/actions/workflow/status/mrksbnc/livekit-vue/test.yml?branch=main&label=CI" alt="CI status"></a>
    <a href="https://github.com/mrksbnc/livekit-vue/actions/workflows/release.yml"><img src="https://img.shields.io/github/actions/workflow/status/mrksbnc/livekit-vue/release.yml?branch=main&label=release" alt="Release status"></a>
    <a href="https://github.com/mrksbnc/livekit-vue/actions/workflows/test.yml"><img src="https://img.shields.io/endpoint?url=https%3A%2F%2Fraw.githubusercontent.com%2Fmrksbnc%2Flivekit-vue%2Fmain%2F.github%2Fbadges%2Fcoverage.json" alt="Test coverage"></a>
    <a href="https://www.npmjs.com/package/@mrksbnc/livekit-vue"><img src="https://img.shields.io/npm/v/%40mrksbnc%2Flivekit-vue" alt="npm version"></a>
</p>

`@mrksbnc/livekit-vue` is a Vue 3 port of the LiveKit React components. It gives you components,
prefabs and composables to build video, audio and voice agent apps on
[LiveKit](https://livekit.io). To install and use the library, see its
[README](packages/livekit-vue/README.md).

This repository is a pnpm workspace that [Turborepo](https://turborepo.com) runs.

## Prerequisites

- Node.js 24.14 or later.
- pnpm, at the version in the `packageManager` field of `package.json`.
- A LiveKit project, to join a room from the playground.

## Quick start

```bash
corepack enable
pnpm install
pnpm --filter stories exec playwright install --only-shell chromium
pnpm check
```

The third command installs the Chromium that the story tests run in.

`pnpm check` runs the format check and the linter on the whole repository, and then the type check,
the tests and the build of each package.

## Run the playground and Storybook

The playground is the documentation site of the library. It has a getting started page and a demo
for each prefab.

1. Copy `.env.example` to `.env.local`, and set the URL, API key and API secret of your LiveKit
   project:

    ```bash
    LIVEKIT_URL=wss://your-project.livekit.cloud
    LIVEKIT_API_KEY=your-api-key
    LIVEKIT_API_SECRET=your-api-secret
    ```

    The playground's dev server uses the key and secret to sign a participant token. They do not
    reach the browser. If you already have a token, set `VITE_LIVEKIT_URL` and `VITE_LIVEKIT_TOKEN`
    instead, to prefill the connection form.

2. Run `pnpm dev`. Turbo starts the playground on port 5173 and Storybook on port 6006, which the
   playground links to. To start only one of them, run `pnpm dev --filter playground` or
   `pnpm dev --filter stories`.
3. In the playground, select **Generate a token**, and then **Join the room**. Each token joins the
   `livekit-vue-playground` room with a new identity, so you can join from two tabs.

A banner above the connection form tells where the token comes from. The deployed playground has
no server to sign one, so there you paste a server URL and a token that you created elsewhere.

### Deploy the site on Vercel

Set the **Root Directory** of the Vercel project to `apps/playground`. Vercel then reads
`apps/playground/vercel.json`, which runs `pnpm build:site` from the repository root and serves
`apps/playground/dist`, with Storybook at `/storybook/`. The site needs no environment variables.

## Project structure

| Path                   | Contents                                         |
| ---------------------- | ------------------------------------------------ |
| `packages/livekit-vue` | The library, published as `@mrksbnc/livekit-vue` |
| `packages/stories`     | Storybook stories of the library's components    |
| `packages/styles`      | The global styles that the library bundles       |
| `apps/playground`      | The documentation site and demos                 |
| `doc`                  | Documentation and diagrams                       |

The playground and Storybook import the library by its package name. Their Vite configurations
resolve it to the library's source, so a change to the library reloads them without a build.

## Scripts

| Script               | What it does                                                             |
| -------------------- | ------------------------------------------------------------------------ |
| `pnpm dev`           | Starts the playground and Storybook                                      |
| `pnpm build`         | Builds the library, the playground and Storybook                         |
| `pnpm build:site`    | Builds the playground with Storybook in `apps/playground/dist/storybook` |
| `pnpm test`          | Runs the unit tests and the story tests                                  |
| `pnpm test:coverage` | Runs the tests with coverage                                             |
| `pnpm type-check`    | Type checks each package and the CI scripts                              |
| `pnpm size`          | Builds the library and checks the size of each entry                     |
| `pnpm lint`          | Runs Oxlint on the repository                                            |
| `pnpm fmt`           | Formats the repository with Oxfmt                                        |

## Documentation

- [Architecture](doc/architecture.md): the layers of the library, its dependencies and its builds.
- [Room flows](doc/room-flows.md): how the library connects, renders tracks and starts an agent
  session.
- [Configuration](doc/configuration.md): the props of `LiveKitRoom`.
- [Contributing](CONTRIBUTING.md): setup, branches, commits, tests and code style.
