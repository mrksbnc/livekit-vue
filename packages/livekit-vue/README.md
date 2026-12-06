<p align="center">
    <a href="https://livekit.io"><img src="https://cdn.simpleicons.org/livekit/1f8cf9" alt="LiveKit" height="56" align="middle"></a>
    &nbsp;&nbsp;
    <img src="https://raw.githubusercontent.com/mrksbnc/livekit-vue/main/.github/assets/plus.svg" alt="+" height="24" align="middle">
    &nbsp;&nbsp;
    <a href="https://vuejs.org"><img src="https://vuejs.org/logo.svg" alt="Vue" height="56" align="middle"></a>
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
[LiveKit](https://livekit.io). The library builds on `@livekit/components-core` and `livekit-client`.

## Prerequisites

- Node.js 24.14 or later.
- Vue 3.5 or later, and `livekit-client` 2.26 or later.
- A LiveKit server URL, and a participant token that your backend issues.

## Browser support

The library needs one of these browsers:

| Browser                          | Version       |
| -------------------------------- | ------------- |
| Chrome and Edge                  | 117 or later  |
| Firefox                          | 121 or later  |
| Safari, and every browser on iOS | 16.2 or later |

The stylesheet sets these versions. It uses subgrid, `:has()`, container queries and `color-mix()`,
and the build does not replace them. The code is built for ES2022, and calls
`Array.prototype.toSorted()`.

`livekit-client` has requirements of its own for WebRTC. To check them in the browser of a user,
call its `isBrowserSupported()`.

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
