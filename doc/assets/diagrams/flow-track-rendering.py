from diagram import Sequence

Sequence(
    "flow-track-rendering",
    "Render the tracks of a room",
    [
        ("app", "Your app", "app"),
        ("tracks", "useTracks", "composable"),
        ("core", "components-core", "components-core"),
        ("grid", "GridLayout", "component"),
        ("tile", "ParticipantTile", "component"),
        ("media", "VideoTrack", "media"),
    ],
    [
        ("msg", "app", "tracks", "useTracks(sources)"),
        ("msg", "tracks", "core", "trackReferencesObservable"),
        ("reply", "core", "tracks", "track references"),
        ("note", "core", "again on each room event"),
        ("reply", "tracks", "app", "a ref of track references"),
        ("msg", "app", "grid", "tracks"),
        ("self", "grid", "useGridLayout, usePagination"),
        ("msg", "grid", "tile", "TrackLoop, one per track"),
        ("note", "tile", "TrackRefContext"),
        ("msg", "tile", "media", "VideoTrack or AudioTrack"),
        ("self", "media", "track.attach(element)"),
    ],
    "TrackLoop keys each tile by its track reference id",
).save()
