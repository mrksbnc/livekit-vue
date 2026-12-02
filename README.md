# LiveKit Vue

`@mrksbnc/livekit-vue` is a Vue 3 port of the LiveKit React components. It gives you components,
prefabs and composables to build video, audio and voice agent apps on
[LiveKit](https://livekit.io). The library builds on `@livekit/components-core` and `livekit-client`.

## Prerequisites

- Node.js 22.12 or later.
- Vue 3.5 or later, and `livekit-client` 2.26 or later.
- A LiveKit server URL, and a participant token that your backend issues.

## Quick start

1. Install the package and the LiveKit client:

    ```bash
    pnpm add @mrksbnc/livekit-vue livekit-client
    ```

2. Import the stylesheet once, in `main.ts`:

    ```ts
    import '@mrksbnc/livekit-vue/styles.css';
    ```

3. Join a room with `LiveKitRoom`, and render the `VideoConference` prefab in it:

    ```vue
    <template>
        <LiveKitRoom
            :server-url="serverUrl"
            :token="token"
            :audio="true"
            :video="true"
        >
            <VideoConference />
        </LiveKitRoom>
    </template>

    <script setup lang="ts">
        import { LiveKitRoom, VideoConference } from '@mrksbnc/livekit-vue';

        const serverUrl = 'wss://your-project.livekit.cloud';
        const token = 'your-participant-token';
    </script>
    ```

To filter noise with Krisp, install `@livekit/krisp-noise-filter` and import `useKrispNoiseFilter`
from `@mrksbnc/livekit-vue/krisp`. To blur or replace the camera background, install
`@livekit/track-processors` and import `BackgroundEffectSelect` or `useBackgroundEffect` from
`@mrksbnc/livekit-vue/background`.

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

2. Run `pnpm dev`. It starts the playground on port 5173 and Storybook on port 6006, which the
   playground links to. To start only one of them, run `pnpm dev:site` or `pnpm storybook`.
3. In the playground, select **Generate a token**, and then **Join the room**. Each token joins the
   `livekit-vue-playground` room with a new identity, so you can join from two tabs.

## Project structure

| Path              | Contents                                                                  |
| ----------------- | ------------------------------------------------------------------------- |
| `src/components`  | Components, grouped by room, participant, controls, layout, chat, prefabs |
| `src/composables` | Composables, such as `useTracks`, `useSession` and `useAgent`             |
| `src/context`     | Contexts, each with a `useProvideXContext` and a `useXContext` function   |
| `src/krisp`       | The `@mrksbnc/livekit-vue/krisp` entry                                    |
| `src/background`  | The `@mrksbnc/livekit-vue/background` entry                               |
| `src/styles`      | The SCSS sources of `styles.css`, and the `--lk-*` theme tokens           |
| `playground`      | The documentation site and demos                                          |
| `stories`         | Storybook stories                                                         |
| `doc`             | Documentation and diagrams                                                |

## Documentation

- [Architecture](doc/architecture.md): the layers of the library, its dependencies and its builds.
- [Room flows](doc/room-flows.md): how the library connects, renders tracks and starts an agent
  session.
- [Configuration](doc/configuration.md): the props of `LiveKitRoom`.
- [Contributing](CONTRIBUTING.md): setup, branches, commits, tests and code style.
