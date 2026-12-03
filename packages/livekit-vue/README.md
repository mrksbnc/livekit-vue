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
`@mrksbnc/livekit-vue/background`. To encrypt a room end to end, pass `encryption` to `LiveKitRoom`,
with a shared key and the worker of `livekit-client/e2ee-worker`.

## Documentation

- [Architecture](https://github.com/mrksbnc/livekit-vue/blob/main/doc/architecture.md): the layers
  of the library, its dependencies and its builds.
- [Room flows](https://github.com/mrksbnc/livekit-vue/blob/main/doc/room-flows.md): how the library
  connects, renders tracks and starts an agent session.
- [Configuration](https://github.com/mrksbnc/livekit-vue/blob/main/doc/configuration.md): the props
  of `LiveKitRoom`.
