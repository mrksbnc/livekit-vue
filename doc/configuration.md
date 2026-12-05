# Configuration

You configure a room through the props of `LiveKitRoom`. The props of the other components are in
Storybook: run `pnpm dev --filter stories`, and open the Docs page of a component.

| Name                   | Type                                   | Default     | Required | Description                                                                                |
| ---------------------- | -------------------------------------- | ----------- | -------- | ------------------------------------------------------------------------------------------ |
| `serverUrl`            | `string`                               | `undefined` | Yes      | The WebSocket URL of the LiveKit server. Without it, the connection state is `failed`.     |
| `token`                | `string`                               | `undefined` | Yes      | The participant token. Without it, the room does not connect.                              |
| `connect`              | `boolean`                              | `true`      | No       | Connects the room when `true`, and disconnects it when `false`.                            |
| `audio`                | `boolean \| AudioCaptureOptions`       | `false`     | No       | Publishes the microphone after the room connects.                                          |
| `video`                | `boolean \| VideoCaptureOptions`       | `false`     | No       | Publishes the camera after the room connects.                                              |
| `screen`               | `boolean \| ScreenShareCaptureOptions` | `false`     | No       | Publishes a screen share after the room connects.                                          |
| `audioOutput`          | `boolean \| AudioOutputOptions`        | `undefined` | No       | `false` mutes the audio of the room, and `{ deviceId }` plays it on that speaker.          |
| `videoQuality`         | `VideoQualityChoices`                  | `undefined` | No       | The quality to start with, as `{ receive, send }`. A change applies at once.               |
| `persistUserChoices`   | `boolean`                              | `true`      | No       | Saves the devices, the name and the video quality in the browser, for the next call.       |
| `options`              | `RoomOptions`                          | `undefined` | No       | The options of the new `Room`. Ignored when you pass `room`.                               |
| `encryption`           | `RoomEncryptionOptions`                | `undefined` | No       | The key and the worker of the end-to-end encryption. Ignored when you pass `room`.         |
| `connectOptions`       | `RoomConnectOptions`                   | `undefined` | No       | The options of `room.connect()`.                                                           |
| `room`                 | `Room`                                 | `undefined` | No       | A room that you create. By default, `LiveKitRoom` uses the room context or creates a room. |
| `simulateParticipants` | `number`                               | `undefined` | No       | Simulates this many participants instead of connecting.                                    |
| `size`                 | `'sm' \| 'md' \| 'lg'`                 | `undefined` | No       | Sets `data-lk-size`, which scales spacing and text. Without it, the size is `md`.          |
| `unstyled`             | `boolean`                              | `undefined` | No       | Renders the room without its `lk-*` classes.                                               |

## Events

| Event                | Payload                           | Emitted when                                                   |
| -------------------- | --------------------------------- | -------------------------------------------------------------- |
| `connected`          | None                              | The room connects.                                             |
| `disconnected`       | `DisconnectReason \| undefined`   | The room disconnects.                                          |
| `error`              | `Error`                           | The connection fails, or `serverUrl` is missing.               |
| `mediaDeviceFailure` | `MediaDeviceFailure \| undefined` | A camera or microphone cannot start.                           |
| `encryptionError`    | `Error`                           | End-to-end encryption can not start, or can not decrypt media. |
