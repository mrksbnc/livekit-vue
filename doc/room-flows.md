# Room flows

This page describes the three main flows of the library: connecting to a room, rendering its tracks,
and starting an agent session.

## Connect to a room

`LiveKitRoom` connects to a room when it has a `token` and a `serverUrl`, and `connect` is `true`.

![How LiveKitRoom connects to a room and disconnects from it](assets/flow-room-connection.svg)

1. `useLiveKitRoom` takes the `room` prop, then the room context, then a new `Room(options)`.
2. Without a `token`, the connection state stays `disconnected`.
3. Without a `serverUrl`, the connection state is `failed`, and `LiveKitRoom` emits `error` with the
   message `no livekit url provided`.
4. With both, the room connects. After the signal connection, the local participant enables the
   microphone, camera and screen share that the `audio`, `video` and `screen` props ask for.
   The `audioOutput` prop mutes the audio of the room, or plays it on the speaker that it names.
   With `encryption`, the room sets the key and turns on the end-to-end encryption before it connects.
   If that fails, the connection state is `failed`, and `LiveKitRoom` emits `encryptionError`.
5. `LiveKitRoom` emits `connected`, and its default slot receives `{ room }`. Every descendant can
   read the room with `useRoomContext`.
6. When `connect` becomes `false`, or the component unmounts, the room disconnects, and
   `LiveKitRoom` emits `disconnected`.

A new `token` for the same room and the same participant keeps a live connection, so you can pass a
refreshed token at any time. When the connection failed, or the server or the network ended it, the
new token connects again. It does not after you disconnected the room yourself, for example with
`DisconnectButton`. A token for another room or another participant connects again in each case.

If `simulateParticipants` is greater than `0`, the room simulates that many participants instead of
connecting.

## Render the tracks of a room

`useTracks` returns the track references of the sources that you ask for. The prefabs pass them to a
layout.

![How track references become video elements](assets/flow-track-rendering.svg)

1. `useTracks` subscribes to `trackReferencesObservable` of `@livekit/components-core`.
2. The observable emits a new list on each room event that changes the tracks.
3. `GridLayout` splits the list into pages with `useGridLayout` and `usePagination`.
4. `TrackLoop` renders one `ParticipantTile` per track reference, and provides the track reference
   context to it.
5. `VideoTrack` or `AudioTrack` attaches the track to its media element.

`AudioTrack` follows the output of the room: while `useAudioOutput` or `AudioOutputToggle` mutes it,
every remote audio track plays at volume `0` and stays subscribed.

## Start an agent session

`useSession` connects to a room with a token source, and waits for an agent to join.

![How useSession starts a session with an agent](assets/flow-agent-session.svg)

1. Call `start()`. By default, it publishes the microphone with a pre-connect buffer.
2. `useSession` fetches the server URL and the participant token from the token source.
3. The room connects, and publishes the microphone.
4. If the token dispatches an agent, the agent joins the room and publishes its state in the
   `lk.agent.state` attribute. `useAgent` reports the state, for example `listening`.
5. If no agent joins within `agentConnectTimeoutMilliseconds`, the agent state becomes `failed`, and
   `failureReasons` explains why. `start()` then rejects with the reasons, and so do
   `waitUntilConnected` and `waitUntilCouldBeListening` of `useAgent`. The room stays connected.

A session that ends while `start()` waits for the token does not connect, and `start()` rejects.
The session ends with `end()`, and with the scope that it was created in. `start()` also rejects
when the room disconnects before the agent connected. A session whose scope ended follows its room
no more: a `start()` that still waits rejects, and so does a later one.

The agent state is also `failed` after the agent left the room. It recovers when an agent joins
again, and when the room disconnects.

The default timeout is 20 seconds. Call `end()` to disconnect. Wrap the subtree in
`SessionProvider` to share the session and its room with the components.

### Agent states

`useAgent` takes the state from the `lk.agent.state` attribute of the agent, once the agent reports
one. Until then, it derives the state from the room.

| State                   | Source     | Meaning                                                      |
| ----------------------- | ---------- | ------------------------------------------------------------ |
| `disconnected`          | Room       | The room is disconnected.                                    |
| `connecting`            | Room       | The room connects, or waits for the agent.                   |
| `pre-connect-buffering` | Room       | The microphone is published, and the agent has no state yet. |
| `initializing`          | Agent      | The agent starts.                                            |
| `idle`                  | Agent      | The agent waits.                                             |
| `listening`             | Agent      | The agent listens to the user.                               |
| `thinking`              | Agent      | The agent prepares a response.                               |
| `speaking`              | Agent      | The agent speaks.                                            |
| `failed`                | `useAgent` | `failureReasons` is not empty.                               |
