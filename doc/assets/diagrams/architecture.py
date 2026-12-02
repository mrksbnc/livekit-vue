from diagram import Diagram

d = Diagram(
    "architecture",
    1280,
    500,
    "@mrksbnc/livekit-vue",
    "The layers of the library, from your app to the LiveKit server",
)
d.zone(32, 96, 164, 374, "Your app", "mdi:laptop", level=0)
d.zone(220, 96, 532, 374, "@mrksbnc/livekit-vue", "logos:vue", level=1)
d.zone(776, 96, 260, 374, "Dependencies", "mdi:cube-outline", level=0)
d.zone(1060, 96, 190, 374, "LiveKit", "mdi:cloud", level=0)

d.component(114, 210, "app", "Your app", "App.vue")
d.component(320, 210, "prefab", "Prefabs", "VideoConference")
d.component(490, 210, "component", "Components", "tiles, layouts")
d.component(660, 210, "composable", "Composables", "useTracks, useSession")
d.component(490, 370, "styles", "Styles", "styles.css")
d.component(660, 370, "context", "Contexts", "room, participant")
d.component(846, 210, "components-core", "components-core", "observables")
d.component(966, 210, "livekit-client", "livekit-client", "Room, tracks")
d.component(1155, 210, "livekit-server", "LiveKit server", "SFU, signaling")
d.component(1155, 370, "agent", "Agent", "LiveKit Agents")

d.arrow([(142, 210), (292, 210)], "renders")
d.arrow([(348, 210), (462, 210)], "composes")
d.arrow([(518, 210), (632, 210)], "calls")
d.arrow([(688, 210), (818, 210)], "subscribes")
d.arrow([(874, 210), (938, 210)])
d.arrow([(994, 210), (1127, 210)], "WebRTC", both=True, accent=True)
d.arrow([(490, 342), (490, 285)], "lk-* classes", at=(490, 314))
d.arrow([(660, 342), (660, 285)], "inject", at=(660, 314), both=True)
d.arrow([(1155, 342), (1155, 285)], "joins the room", at=(1155, 314), both=True)
d.save()
