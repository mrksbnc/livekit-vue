from diagram import Sequence

Sequence(
    "flow-agent-session",
    "Start a session with an agent",
    [
        ("app", "Your app", "app"),
        ("session", "useSession", "composable"),
        ("token", "TokenSource", "token-source"),
        ("client", "Room", "livekit-client"),
        ("server", "LiveKit server", "livekit-server"),
        ("agent", "Agent", "agent"),
    ],
    [
        ("msg", "app", "session", "useSession(tokenSource)"),
        ("msg", "app", "session", "start({ tracks })"),
        ("self", "session", "waitUntilDisconnected"),
        ("msg", "session", "token", "fetch(options)"),
        ("reply", "token", "session", "serverUrl, participantToken"),
        ("msg", "session", "client", "connect, publish the microphone"),
        ("msg", "client", "server", "join"),
        ("self", "session", "waitUntilConnected"),
        ("group", "alt [the token dispatches an agent]"),
        ("msg", "server", "agent", "dispatch"),
        ("reply", "agent", "client", "join, lk.agent.state"),
        ("note", "session", "useAgent: listening"),
        ("else", "no agent within the timeout"),
        ("note", "session", "useAgent: failed, failureReasons"),
        ("end",),
        ("reply", "session", "app", "start() resolves"),
    ],
    "By default, the microphone publishes with a pre-connect buffer, so the agent hears speech from the start",
).save()
