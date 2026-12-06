# Example app

A Vue app that runs video and audio calls with the published
[`@mrksbnc/livekit-vue`](https://www.npmjs.com/package/@mrksbnc/livekit-vue) package. It installs the
package from npm, not from this repository, so it shows what an app of yours needs.

The app has three steps:

1. **Start a call.** Pick **Video call** or **Audio call** in the sidebar, and name a room.
2. **Check your devices.** The pre-join page previews your camera and microphone, lists the people
   who are already in the room, and asks for your name. The camera menu blurs your background or
   replaces it with an image, and the call keeps that choice. For an audio call, the page shows the
   microphone only.
3. **Join.** The call page shows the room with `VideoConference` or `AudioConference`, which show the
   name of the room, how many people are in the call and the time since you joined.

The sidebar lists the last five rooms you joined. To invite someone, select **Copy link** in the
top bar and send them the link.

If the pre-join page says that the browser blocked the camera or the microphone, the browser's
prompt was closed or refused. Chrome calls this "Permission dismissed" or "Permission denied".
Select the site settings icon next to the address bar, allow the camera and the microphone, and
reload the page.

## Test with many people

Select **Add 4 test people** in the top bar of a call. Each click connects four more participants
from your tab, up to 28, and **Remove** disconnects them. Each one takes a token from `/api/token`
like any participant, and two of every three send a video drawn on a canvas, so the grid shows
video and avatars. They subscribe to nothing, so they cost little bandwidth. A page of the grid
shows up to nine tiles, so with more people the grid makes pages. The test people leave when you
leave the call.

## Video quality and bandwidth

`src/components/CallRoom.vue` creates the room with two options of `livekit-client`:

| Option           | Effect                                                                         |
| ---------------- | ------------------------------------------------------------------------------ |
| `adaptiveStream` | Receives the quality that the size of a tile needs, and none for a hidden tile |
| `dynacast`       | Stops the layers of your camera that no participant receives, to save upload   |

Both options are off by default in `livekit-client` and in the library.

## Connect an outside chat

The **Team chat** page stands in for a chat outside the call, such as a Slack channel. Select
**Team chat** in the top bar of a call to open it in a new tab. Its messages show in the chat of the
call with their source, and what people type in the call shows on the page:

```vue
<VideoConference
    :chat-external-messages="teamMessages"
    @chat-send="(message) => teamChat.post(message, username, 'call')"
/>
```

The page keeps the messages of a room in `localStorage`, so it only reaches the tabs of one
browser. In your app, a bridge on your server relays the messages between the other chat and the
call.

## Prerequisites

- Node.js 24.14 or later, and pnpm.
- A LiveKit server: a [LiveKit Cloud](https://cloud.livekit.io) project, or a server of your own
  with its API key and secret.

## Set up

1. Copy `.env.example` to `.env.local`, and set the URL, the API key and the API secret of your
   LiveKit server:

    ```bash
    cp .env.example .env.local
    ```

    | Variable             | Example                            |
    | -------------------- | ---------------------------------- |
    | `LIVEKIT_URL`        | `wss://your-project.livekit.cloud` |
    | `LIVEKIT_API_KEY`    | `APIxxxxxxxxxxxx`                  |
    | `LIVEKIT_API_SECRET` | The secret of the key              |

    Git ignores `.env.local`. Never commit the secret.

2. Install the dependencies, and start the dev server:

    ```bash
    pnpm install
    pnpm dev
    ```

3. Open the URL that Vite prints, and start a call. To test with two people, open the link of the
   room in a second browser window.

`pnpm build` builds the app into `dist/`, and `pnpm preview` serves the build with the same API.

## Update the library

The example does not follow the releases of the library by itself. Dependabot skips a dependency
that has the name of a package of the workspace, so it proposes no new version of the library
here. To move the example to the latest release, run this command in the root of the repository:

```bash
pnpm --filter example update @mrksbnc/livekit-vue --latest
```

## How the app gets a token

A participant joins a LiveKit room with a token that your API key signs. The secret must never
reach the browser, so the Vite server of this app signs the token. `server/livekit-api.ts` is a
Vite plugin that reads the `LIVEKIT_*` variables from the environment, and adds three routes to the
dev and preview servers:

| Route                         | Answer                                                    |
| ----------------------------- | --------------------------------------------------------- |
| `GET /api/token?room=&name=`  | `{ serverUrl, token }`, a token for one hour in that room |
| `GET /api/participants?room=` | `{ participants }`, the names of the people in the room   |
| `GET /api/status`             | `{ configured }`, whether the three variables are set     |

Vite exposes only the variables that start with `VITE_` to the browser, so the `LIVEKIT_*`
variables stay on the server.

The start and pre-join pages show a banner that explains this. When the variables are missing,
the banner says what to set instead.

These routes exist only on the Vite server, and they give a token to anyone who asks. In
production, sign the token in your own backend, after you check who the user is. The browser code
in `src/lib/api.ts` then only needs a new URL.

## Project structure

| Path                                  | Content                                                            |
| ------------------------------------- | ------------------------------------------------------------------ |
| `server/livekit-api.ts`               | The token and participants routes of the Vite server               |
| `src/router.ts`                       | `/video/:room?`, `/audio/:room?` and `/team-chat/:room?`           |
| `src/pages/CallPage.vue`              | Switches between the three steps, and fetches the token            |
| `src/components/StartCall.vue`        | The room name form                                                 |
| `src/components/CallPreJoin.vue`      | `PreJoin` in a two-column layout, with the people in the room      |
| `src/components/CallRoom.vue`         | `LiveKitRoom` with `VideoConference` or `AudioConference`          |
| `src/components/TokenBanner.vue`      | The banner on the start and pre-join pages that explains the token |
| `src/components/TestPeopleButton.vue` | The buttons that add and remove test people                        |
| `src/pages/TeamChatPage.vue`          | The team chat page, with `TeamChatRoom.vue` for one room           |
| `src/lib/backgrounds.ts`              | The images that the camera menu offers as a background             |
| `src/lib/test-participants.ts`        | Connects the test people, with a canvas camera                     |
| `src/lib/team-chat.ts`                | The messages of the team chat, shared between tabs                 |
| `src/lib/device-errors.ts`            | Turns a camera or microphone error into what to do                 |
| `src/styles/call-controls.css`        | The theme of the call buttons                                      |

## Theme the call buttons

`src/styles/call-controls.css` restyles the buttons of the control bar and of the pre-join page:
square icon buttons on a faint fill, a red fill on a microphone or a camera that is off, a divider
between a device and its menu, and a wide red leave button.

The library writes its rules inside `:where()`, so a plain class selector of yours overrides them
without `!important`. The file sets its values as custom properties at the top, such as
`--call-control-size` and `--call-control-off-bg`. Change them to retune the whole set, or delete
the import in `src/main.ts` to get the default look of the library back.
