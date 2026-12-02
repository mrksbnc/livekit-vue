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
from `@mrksbnc/livekit-vue/krisp`.

## Run the playground and Storybook

The playground is the documentation site of the library. It has a getting started page and a demo
for each prefab.

1. Create `.env.local` with your server URL and token:

    ```bash
    VITE_LIVEKIT_URL=wss://your-project.livekit.cloud
    VITE_LIVEKIT_TOKEN=your-participant-token
    ```

2. Start the playground with `pnpm dev`, or Storybook with `pnpm storybook`.

## Project structure

| Path              | Contents                                                                  |
| ----------------- | ------------------------------------------------------------------------- |
| `src/components`  | Components, grouped by room, participant, controls, layout, chat, prefabs |
| `src/composables` | Composables, such as `useTracks`, `useSession` and `useAgent`             |
| `src/context`     | Contexts, each with a `useProvideXContext` and a `useXContext` function   |
| `src/krisp`       | The `@mrksbnc/livekit-vue/krisp` entry                                    |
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
