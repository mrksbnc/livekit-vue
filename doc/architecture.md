# Architecture

`@mrksbnc/livekit-vue` is a client-side Vue library. It has no server part, and it keeps no data
in the browser, except the user choices that `usePersistentUserChoices` saves to `localStorage` for
`PreJoin` and `ControlBar`.

![The layers of the library, from your app to the LiveKit server](assets/architecture.svg)

## Layers

The library is in `packages/livekit-vue`. Its paths below are relative to that folder.

| Layer       | Path                     | Responsibility                                                                           |
| ----------- | ------------------------ | ---------------------------------------------------------------------------------------- |
| Prefabs     | `src/components/prefabs` | Complete views, such as `VideoConference`, `AudioConference`, `PreJoin` and `ControlBar` |
| Components  | `src/components`         | Single parts, such as `ParticipantTile`, `GridLayout`, `TrackToggle` and `LiveKitRoom`   |
| Composables | `src/composables`        | Room state as Vue refs, and actions on the room                                          |
| Contexts    | `src/context`            | The room, participant, track reference, layout and session that a subtree shares         |
| Styles      | `src/styles`             | The `lk-*` classes of the components, and the stylesheet that loads every style          |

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
of a `useSession` session. `MessagesProvider` provides the text of the pre-built components.

## Translate the text

Every text of the pre-built components has a key, such as `control.leave` or `chat.title`.
`defaultMessages` has the English texts. `MessagesProvider` changes the texts of the components in
its slot:

```vue
<MessagesProvider
    :messages="{ 'control.leave': 'Verlassen', 'participant.joined': '{name} ist beigetreten' }"
    locale="de-DE"
>
    <VideoConference />
</MessagesProvider>
```

A key that you leave out keeps its English text. A text is a string with placeholders in braces, or
a function that gets the values. `locale` sets the language of the times in the chat and of the
plurals. A label prop of a component, such as `joinLabel` of `PreJoin`, wins over the provider.

In your own components, `useMessages()` returns `t(key, values)`. The Storybook page of
`MessagesProvider` lists every key.

## Styles and themes

Import `@mrksbnc/livekit-vue/styles.css` once. The stylesheet defines the `lk-*` classes and the
`--vlk-*` tokens, such as `--vlk-bg`, `--vlk-fg`, `--vlk-accent-bg` and `--vlk-radius`.

- Set `data-lk-theme="dark"` or `data-lk-theme="light"` on an element to theme its subtree. The
  default is dark.
- Set the `size` prop of a component to `sm`, `md` or `lg` to scale its spacing and text. The
  default is `md`.
- Set the `unstyled` prop to render a component without its `lk-*` classes.
- Override a `--vlk-*` token in your own CSS to change one value. The tokens use `:where()`, so any
  selector of yours wins.

The global styles are in `packages/styles`, the private workspace package
`@mrksbnc/livekit-vue-styles`. The library loads its Sass modules at build time, and bundles them
into `styles.css`. The package is not published to npm.

| Module       | Contents                                                                                                 |
| ------------ | -------------------------------------------------------------------------------------------------------- |
| `tokens`     | The `--vlk-*` theme tokens                                                                               |
| `base`       | The box sizing, the `lk-rotate` animation, and `lk-root`, `lk-icon`, `lk-spinner` and `lk-sr-only`       |
| `responsive` | The `narrow` mixin: styles for a narrow conference, or for a component outside of one in a narrow window |
| `text`       | The `one-line` mixin: one line of text that ends in an ellipsis                                          |

## Room audio output

`useAudioOutput` keeps one switch per room for the audio that the room plays. `AudioOutputToggle`,
the speaker control of `ControlBar` and the `audioOutput` prop of `LiveKitRoom` all change it. While
it is off, `AudioTrack` plays every remote audio track at volume `0`, so the tracks stay
subscribed.

`ControlBar` and `PreJoin` add a speaker menu where the browser can pick the output device, which
needs `HTMLAudioElement.setSinkId`. `PreJoin` emits the speaker choices in `PreJoinChoices`, as
`audioOutputEnabled` and `audioOutputDeviceId`, and does not save them to `localStorage`.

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
    <template #camera-menu="{ close }">
        <button class="lk-button" @click="openCameraSettings(); close()">Camera settings</button>
    </template>
</VideoConference>
```

## Blur or replace the background

The `@mrksbnc/livekit-vue/background` entry applies background effects to the local camera with
LiveKit's `@livekit/track-processors`. The package is an optional peer: install it only if you use
this entry.

```bash
pnpm add @livekit/track-processors
```

| Export                   | Use                                                                    |
| ------------------------ | ---------------------------------------------------------------------- |
| `useBackgroundEffect`    | Applies an effect to a `LocalVideoTrack` and keeps it on track changes |
| `BackgroundEffectSelect` | A picker for the blur and the background images, bound with `v-model`  |

`BackgroundEffectSelect` shows two groups. **Blur** offers no effect, a slight blur
(`lightBlurRadius`, 12 px by default) and a strong blur (`blurRadius`, 48 px). **Backgrounds**
offers your images and an upload for the user's own image. The `group-heading` slot renames a
group.

An effect is `{ mode: 'none' }`, `{ mode: 'blur', radius }` or `{ mode: 'image', imageUrl }`. A
blur without a radius is the strong blur.
`useBackgroundEffect` switches between blur and images on the same processor, so the video does
not flicker. It reports `isSupported`, `isPending` and the last `error`.

The first effect of a page takes the longest, because the browser compiles the model for the GPU.
`useBackgroundEffect` does that on a worker thread, so the page stays usable, and starts the effect
when the model is ready. Until then, `isPending` is `true`, the camera keeps the effect it had, and
`BackgroundEffectSelect` shows three dots on the chosen option.

| Option or function             | Use                                                                         |
| ------------------------------ | --------------------------------------------------------------------------- |
| `prepare()`                    | Starts the compile now, such as when the menu opens. The picker calls it    |
| `warmUp: false`                | Compiles on the main thread, as the processor does on its own               |
| `processorOptions.assetPaths`  | Where the processor and the worker load MediaPipe and the model from        |
| `assetPaths.tasksVisionModule` | The URL of `vision_bundle.mjs`, when it is not next to `tasksVisionFileSet` |

After `{ mode: 'none' }`, the processor stays on the camera for 30 seconds and passes the frames on
unchanged. The next effect within that time starts at once.

```vue
<script setup lang="ts">
    import { BackgroundEffectSelect, type BackgroundImage } from '@mrksbnc/livekit-vue/background';

    const images: BackgroundImage[] = [{ url: '/backgrounds/office.jpg', label: 'Office' }];
</script>

<template>
    <VideoConference>
        <template #camera-menu="{ track }">
            <BackgroundEffectSelect
                :track="track"
                :images="images"
            />
        </template>
    </VideoConference>
</template>
```

## Set the video quality

`useVideoQuality` sets two qualities for a room. All callers in one room share them.

| Setting         | Values                          | Effect                                                                  |
| --------------- | ------------------------------- | ----------------------------------------------------------------------- |
| Receive quality | `auto`, `high`, `medium`, `low` | The highest simulcast layer the client subscribes to on remote cameras  |
| Send resolution | `auto`, `1080p`, `720p`, `360p` | Restarts the local camera at that size, and keeps it for the next start |

Both start at `auto`. The receive quality `auto` sets no limit. A limit does not force a layer, so
`high` is the same as `auto`, and `VideoQualitySelect` shows both as **High**. The send resolution `auto`
is the one that the room was created with, and it restores this resolution after a fixed one.

Without a limit, the server lowers the layer of a camera on a slow connection. Two options of the
room add to this, and both are off by default:

- `adaptiveStream` requests the layer that fits the size of each video, and pauses a video that is
  not visible.
- `dynacast` stops encoding and sending a layer that no participant receives.

```vue
<LiveKitRoom :options="{ adaptiveStream: true, dynacast: true }" />
```

A change of `options` creates a new room, so set them before you connect.

`VideoQualitySelect` lists one of the two settings, `kind="receive"` or `kind="send"`, as a menu
with the active item checked. The send list is disabled while the camera is off. The settings button
of `VideoConference` opens both lists, and Escape or a click outside closes them. A camera that
cannot restart emits `device-error`.

The `settings` slot replaces the lists. To keep them, add them to the slot:

```vue
<VideoConference>
    <template #settings>
        <div class="lk-device-menu-heading">Video you receive</div>
        <VideoQualitySelect />
        <div class="lk-device-menu-heading">Video you send</div>
        <VideoQualitySelect kind="send" />
        <MySettings />
    </template>
</VideoConference>
```

To hide the button, set `:settings-button="false"`.

`PreJoin` has the same settings on its preview. Its choices are `receiveQuality` and
`sendResolution` of `PreJoinChoices`, which it does not save to `localStorage`. Pass them to
`LiveKitRoom`, which applies them before the room connects:

```vue
<LiveKitRoom
    :video-quality="{ receive: choices.receiveQuality, send: choices.sendResolution }"
>
```

## Raise a hand

A participant with a raised hand has the participant attribute `vlk.raised_hand`
(`RAISED_HAND_ATTRIBUTE`). Its value is the time of the raise in milliseconds. A lowered hand has no
attribute. The server keeps the attributes, so people who join later see the hands that are up.

A new hand gets a time after every hand that is up, also when the clocks of the participants differ.
The order is therefore the same for everyone.

The client of each participant sets the time. A participant who changes the attribute by hand can
set an earlier time, and move to the front of the queue. If the order must hold against that, set
the attribute from your server instead, and do not give the `canUpdateOwnMetadata` grant.

| Part                  | Use                                                                            |
| --------------------- | ------------------------------------------------------------------------------ |
| `RaiseHandToggle`     | The button that raises and lowers the hand of the local participant            |
| `RaisedHandIndicator` | The badge on the tile of a participant                                         |
| `RaisedHands`         | Who has a raised hand, with the queue. `RoomHeader` includes it                |
| `useRaiseHandToggle`  | The state of the button, with `raise`, `lower` and `toggle`                    |
| `useRaisedHand`       | The raised hand of one participant                                             |
| `useRaisedHands`      | All raised hands, the one that is up longest first, with an `onRaise` callback |

`VideoConference` and `AudioConference` show the button. `:raise-hand-button="false"` hides it. In
`ControlBar`, set `controls.raiseHand`.

Both show the queue in the room header, and emit `hand-raised` when a remote participant raises a
hand. `raised-hand-sound` also plays a short sound on the speaker of the call. The sound is off by
default, and silent while the audio of the call is muted.

`VideoConference` orders its tiles with `sortTracks` of `useRaisedHands`: the local camera, the screen
shares, the participants who speak, the raised hands in their order, and the others. For your own
grid, pass it as `customSortFunction` to `GridLayout` or `CarouselLayout`.

To change an attribute, a participant needs the `canUpdateOwnMetadata` grant in the access token:

```ts
token.addGrant({ room, roomJoin: true, canUpdateOwnMetadata: true });
```

Without the grant, `ControlBar` does not show the button, and `RaiseHandToggle` is disabled. With it,
a participant can also change their own name, metadata and other attributes.

The hand goes down after the participant speaks for 4 seconds. `lower-after-speaking` of
`RaiseHandToggle` changes the time, and `0` turns it off.

A client can only lower its own hand. To lower the hand of someone else, such as from a moderator
view, set the attribute to an empty string with the server API:

```ts
await roomService.updateParticipant(room, identity, { attributes: { 'vlk.raised_hand': '' } });
```

## Show an avatar

A tile without video shows `ParticipantAvatar`. It reads the picture from the `avatar`, `avatarUrl`,
`avatar_url` or `picture` key of the attributes of the participant, and then of the JSON metadata.
Without a picture, it shows the initials of the name.

A participant with the `canUpdateOwnMetadata` grant can change those values, and could point the
picture at a host of their own, which every browser in the room would then call. For such a
participant, the avatar loads only a `data:image/` or a `blob:` URL. For a participant without the
grant, only your server sets the values, and the avatar loads every URL.

To load pictures from a host that you trust, give a check. With a check, the avatar asks it for
every participant:

```ts
useProvideAvatarContext({
    allowUrl: (url) => url.startsWith('https://cdn.example.com/avatars/'),
});
```

Call it in the component that renders the room. `allowUrl` is also a prop of `ParticipantAvatar`.

## Join and leave notices

`VideoConference` and `AudioConference` show a short notice when someone joins or leaves, above the
control bar, and emit it as `participant-notice`. To show the notices in your own toasts, set
`:participant-notices="false"` and listen to the event: it still fires.

```vue
<VideoConference
    :participant-notices="false"
    @participant-notice="(notice) => toast(`${notice.name} ${notice.kind}`)"
/>
```

A notice is `{ id, kind, participant, name, at }`, where `kind` is `joined` or `left`. Outside the
prefabs, `ParticipantNotices` renders the same list, and `useParticipantNotices` gives you the
notices without markup. A notice goes away after 4 seconds (`duration`), and at most 3 show at a
time (`max`). The local participant never gets one, and leaving the room clears them.

## Room header

`VideoConference` and `AudioConference` show a header above the stage, with the name of the room,
how many people are in the call, who has a raised hand and how long it lasts. `:room-header="false"` hides it, and the
`room-header` slot adds items at its end, such as an invite button.

```vue
<VideoConference>
    <template #room-header>
        <button class="lk-button" @click="invite">Invite</button>
    </template>
</VideoConference>
```

Outside the prefabs, `RoomHeader` renders the same header, and `ParticipantCount` renders the count
alone. The count includes you. `RoomHeader` takes a `name` to show instead of the name of the room,
and its `title` slot replaces the name. `:raised-hands="false"` hides the raised hands.

The duration starts when the room connects, keeps counting while it reconnects, and resets when it
disconnects. It counts from the time you joined. To count from the start of the call, pass
`call-started-at`. `:call-duration="false"` hides it. `CallDuration` renders the duration alone, and
`useCallDuration` gives you the seconds without markup.

## Connect the chat to another chat

The chat can show messages from outside the room, such as a Slack channel, and hand what you type to
your app. An external message has an `author` instead of a `from` participant, and an optional
`source` that the chat shows beside the name:

```ts
const slack = ref<ExternalChatMessage[]>([
    {
        id: 'T1',
        timestamp: Date.now(),
        message: 'On my way',
        author: { name: 'Kim' },
        source: 'Slack',
    },
]);
```

```vue
<VideoConference :chat-external-messages="slack" @chat-send="(text) => postToSlack(text)" />
```

The chat merges the external messages with the room messages by time. `chat-send` fires for every
message you send. With `:chat-send-to-room="false"` the message goes only to your app, which adds it
back to `chat-external-messages` once delivered. On `Chat` the same props are `external-messages`
and `send-to-room`, the event is `send`, and `addMessage` on its template ref adds one message.
`useChat` takes `externalMessages` and returns `addMessage`, and `isExternalChatMessage` tells the two
kinds apart. A message added this way shows only in your chat: nobody else in the room receives it.

## Dependencies

| Package                       | Kind                    | Use                                                     |
| ----------------------------- | ----------------------- | ------------------------------------------------------- |
| `vue`                         | Peer, `^3.5.46`         | The component model                                     |
| `livekit-client`              | Peer, `^2.26.0`         | `Room`, tracks, and the connection to the server        |
| `@livekit/krisp-noise-filter` | Optional peer, `^0.4.6` | Noise filtering, used only by the `krisp` entry         |
| `@livekit/track-processors`   | Optional peer, `^0.9.0` | Background effects, used only by the `background` entry |
| `@livekit/components-core`    | Dependency              | The observables and helpers of the components           |
| `@vueuse/core`                | Dependency              | Browser APIs as composables                             |
| `rxjs`                        | Dependency              | Subscriptions to the `components-core` observables      |

## Builds

`pnpm build` writes `packages/livekit-vue/dist/`. The package exports four entries:

| Entry                             | Files                                                |
| --------------------------------- | ---------------------------------------------------- |
| `@mrksbnc/livekit-vue`            | `livekit-vue.js` (ESM), `livekit-vue.cjs` (CommonJS) |
| `@mrksbnc/livekit-vue/krisp`      | `krisp.js` (ESM), `krisp.cjs` (CommonJS)             |
| `@mrksbnc/livekit-vue/background` | `background.js` (ESM), `background.cjs` (CommonJS)   |
| `@mrksbnc/livekit-vue/styles.css` | `styles.css`                                         |

Each entry has types for both formats: `index.d.mts` for ESM and `index.d.cts` for CommonJS. They
resolve under the `bundler`, `node16` and `nodenext` settings of TypeScript, and `pnpm lint:package`
checks them.

`livekit-vue.umd.js` is a UMD build for a `<script>` tag. It exposes the global `LivekitVue`, and
expects `Vue` and `LivekitClient` as globals.

`pnpm size` checks each build against `packages/livekit-vue/.size-limit.json`:

| Build      | Limit  |
| ---------- | ------ |
| ESM        | 47 kB  |
| CommonJS   | 44 kB  |
| UMD        | 63 kB  |
| Krisp      | 1 kB   |
| Background | 4.5 kB |
| Styles     | 7.5 kB |
