# Architecture

`@mrksbnc/livekit-vue` is a client-side Vue library. It has no server part, and it keeps no data
in the browser, except the user choices that `usePersistentUserChoices` saves to `localStorage` for
`PreJoin` and `ControlBar`.

![The layers of the library, from your app to the LiveKit server](assets/architecture.svg)

## Layers

| Layer       | Path                     | Responsibility                                                                           |
| ----------- | ------------------------ | ---------------------------------------------------------------------------------------- |
| Prefabs     | `src/components/prefabs` | Complete views, such as `VideoConference`, `AudioConference`, `PreJoin` and `ControlBar` |
| Components  | `src/components`         | Single parts, such as `ParticipantTile`, `GridLayout`, `TrackToggle` and `LiveKitRoom`   |
| Composables | `src/composables`        | Room state as Vue refs, and actions on the room                                          |
| Contexts    | `src/context`            | The room, participant, track reference, layout and session that a subtree shares         |
| Styles      | `src/styles`             | The `lk-*` classes and the `--lk-*` theme tokens                                         |

Prefabs compose components. Components call composables. Composables read the room, the
participant or the track reference from a context when you do not pass one.

## Composables

A composable returns one typed object, such as `UseTracks` or `UseSession`:

```ts
const { trackReferences } = useTracks([Track.Source.Camera]);
const { isConnected, start, end } = useSession(tokenSource);
```

Most composables subscribe to an observable of `@livekit/components-core`, and expose its values as
refs. The subscription ends when the effect scope of the caller ends.

## Contexts

Each context has three functions:

| Function             | Behavior                                                 |
| -------------------- | -------------------------------------------------------- |
| `useProvideXContext` | Provides the value to the subtree                        |
| `useXContext`        | Returns the value, and throws if no ancestor provides it |
| `useMaybeXContext`   | Returns the value, or `undefined`                        |

`LiveKitRoom` provides the room context. `TrackLoop`, `ParticipantLoop` and `ParticipantTile` provide the
participant and track reference contexts. `SessionProvider` provides the session context and the room context
of a `useSession` session.

## Styles and themes

Import `@mrksbnc/livekit-vue/styles.css` once. The stylesheet defines the `lk-*` classes and the
`--lk-*` tokens, such as `--lk-bg`, `--lk-fg`, `--lk-accent-bg` and `--lk-radius`.

- Set `data-lk-theme="dark"` or `data-lk-theme="light"` on an element to theme its subtree. The
  default is dark.
- Set the `size` prop of a component to `sm`, `md` or `lg` to scale its spacing and text. The
  default is `md`.
- Set the `unstyled` prop to render a component without its `lk-*` classes.
- Override a `--lk-*` token in your own CSS to change one value. The tokens use `:where()`, so any
  selector of yours wins.

## Extend the device menus

The device menus take extra items through slots. Each slot receives `close`, which closes the
menu, and the camera and microphone slots also receive the local `track`.

| Component               | Slots                                                              |
| ----------------------- | ------------------------------------------------------------------ |
| `MediaDeviceMenu`       | `prepend` and `append`, before and after the device list           |
| `ControlBar`, `PreJoin` | `microphone-menu` and `camera-menu`, at the end of each menu       |
| `VideoConference`       | `microphone-menu`, `camera-menu`, and `controls` for extra buttons |

```vue
<VideoConference>
    <template #camera-menu="{ track, close }">
        <button class="lk-button" @click="applyEffect(track); close()">Blur my background</button>
    </template>
</VideoConference>
```

## Dependencies

| Package                       | Kind                    | Use                                                |
| ----------------------------- | ----------------------- | -------------------------------------------------- |
| `vue`                         | Peer, `^3.5.46`         | The component model                                |
| `livekit-client`              | Peer, `^2.26.0`         | `Room`, tracks, and the connection to the server   |
| `@livekit/krisp-noise-filter` | Optional peer, `^0.4.6` | Noise filtering, used only by the `krisp` entry    |
| `@livekit/components-core`    | Dependency              | The observables and helpers of the components      |
| `@vueuse/core`                | Dependency              | Browser APIs as composables                        |
| `rxjs`                        | Dependency              | Subscriptions to the `components-core` observables |

## Builds

`pnpm build` writes `dist/`. The package exports three entries:

| Entry                             | Files                                                              |
| --------------------------------- | ------------------------------------------------------------------ |
| `@mrksbnc/livekit-vue`            | `livekit-vue.js` (ESM), `livekit-vue.cjs` (CommonJS), `index.d.ts` |
| `@mrksbnc/livekit-vue/krisp`      | `krisp.js` (ESM), `krisp.cjs` (CommonJS)                           |
| `@mrksbnc/livekit-vue/styles.css` | `styles.css`                                                       |

`livekit-vue.umd.js` is a UMD build for a `<script>` tag. It exposes the global `LivekitVue`, and
expects `Vue` and `LivekitClient` as globals.

`pnpm size` checks each build against `.size-limit.json`:

| Build    | Limit |
| -------- | ----- |
| ESM      | 35 kB |
| CommonJS | 33 kB |
| UMD      | 56 kB |
| Krisp    | 1 kB  |
| Styles   | 4 kB  |
