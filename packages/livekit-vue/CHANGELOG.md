## [1.7.12](https://github.com/mrksbnc/livekit-vue/compare/v1.7.11...v1.7.12) (2026-12-13)

### Build and CI

* **deps-dev:** bump storybook from 11.0.1 to 11.0.2 ([1aea07d](https://github.com/mrksbnc/livekit-vue/commit/1aea07d99f9f6879ad4bae6994b3b690768028c0))

## [1.7.11](https://github.com/mrksbnc/livekit-vue/compare/v1.7.10...v1.7.11) (2026-12-09)

### Build and CI

* **deps-dev:** bump @storybook/vue3-vite in /packages/stories ([6567af6](https://github.com/mrksbnc/livekit-vue/commit/6567af6ce85cd5565802668507f3af1d51a772c3))

## [1.7.10](https://github.com/mrksbnc/livekit-vue/compare/v1.7.9...v1.7.10) (2026-12-08)

### Build and CI

* **deps-dev:** bump @storybook/addon-docs from 11.0.1 to 11.0.2 ([21c9a9e](https://github.com/mrksbnc/livekit-vue/commit/21c9a9ef3230401c0f7172717204be83c427fe78))
* **deps-dev:** bump @storybook/addon-docs in /packages/stories ([2197d08](https://github.com/mrksbnc/livekit-vue/commit/2197d089d3fe1c21db3eb797c34b388293b15eeb))
* **deps-dev:** bump @storybook/vue3-vite from 11.0.1 to 11.0.2 ([7352019](https://github.com/mrksbnc/livekit-vue/commit/7352019312046223d9155d4673274d22bf2aa5b6))

## [1.7.9](https://github.com/mrksbnc/livekit-vue/compare/v1.7.8...v1.7.9) (2026-12-08)

### Build and CI

* **deps-dev:** bump @storybook/addon-themes from 11.0.1 to 11.0.2 ([89d2ef7](https://github.com/mrksbnc/livekit-vue/commit/89d2ef77002a23c2dee36b11d0e042e3f9552247))

## [1.7.8](https://github.com/mrksbnc/livekit-vue/compare/v1.7.7...v1.7.8) (2026-12-06)

### Bug Fixes

* **agent:** reject a wait that starts after the agent failed ([6f3e65c](https://github.com/mrksbnc/livekit-vue/commit/6f3e65c6ecf83618768e2011f2476a6d15c53456))
* **audio-track:** give a track its volume back that a removed component silenced ([f2c6e7d](https://github.com/mrksbnc/livekit-vue/commit/f2c6e7d1cd5a62e32938ae87a8c4a4df16e99141))
* **composables:** read options when they are used, not once at the setup ([b19a027](https://github.com/mrksbnc/livekit-vue/commit/b19a027557eac4110418418c47e3c85dc9640e6d))
* **session:** end a start that waits when the scope of the session ends ([1a9ef4a](https://github.com/mrksbnc/livekit-vue/commit/1a9ef4af7c955e15cf99e218e5d7ea72b7a52f0c))
* **text-stream:** give the topic to a registered handler ([545d124](https://github.com/mrksbnc/livekit-vue/commit/545d124bcda96b51c98d9f9569150bafbc08e8a8))
* **text-stream:** keep the send state right after a failed or an older stream ([1a4b90a](https://github.com/mrksbnc/livekit-vue/commit/1a4b90ac17d58aa9c07b59e2538318f80cea7a3f))
* **token:** keep the token when its refresh fails ([a907875](https://github.com/mrksbnc/livekit-vue/commit/a9078751cf3d843e773f0adb1fbfb770d0df6ed5))
* **transcription:** follow the sync time of a track that arrives later ([7b5899e](https://github.com/mrksbnc/livekit-vue/commit/7b5899e92491395f0dddd80f690824890c173f4f))
* **video-quality:** apply a resolution that was chosen while the camera was off ([ab4dfc8](https://github.com/mrksbnc/livekit-vue/commit/ab4dfc8121f9449e457552213c7cbc069ae18ff6))
* **video-track:** keep a track subscribed while another video shows it ([aee825c](https://github.com/mrksbnc/livekit-vue/commit/aee825c4156f264e684b0ae97a367c6a06d0afbb))

### Refactoring

* **devices:** leave the list of a device change to the observer ([afb12b5](https://github.com/mrksbnc/livekit-vue/commit/afb12b5309896c4036431ff5ce68818c071b5eb2))
* **room:** keep the connection state in its composable ([1ebb557](https://github.com/mrksbnc/livekit-vue/commit/1ebb557fa989b4b938046913a051689266762931))
* **tracks:** look up a track reference in one composable ([7fef276](https://github.com/mrksbnc/livekit-vue/commit/7fef276e37b478695c0563d3ce526a8ddd45d6be))

## [1.7.7](https://github.com/mrksbnc/livekit-vue/compare/v1.7.6...v1.7.7) (2026-12-06)

### Documentation

* **readme:** show the livekit logo in blue with a plus between the logos ([1bfee08](https://github.com/mrksbnc/livekit-vue/commit/1bfee083265f4d9089c32afe980cd7fdc3a89349))

## [1.7.6](https://github.com/mrksbnc/livekit-vue/compare/v1.7.5...v1.7.6) (2026-12-06)

### Documentation

* **example:** describe the update of the library ([6224f7d](https://github.com/mrksbnc/livekit-vue/commit/6224f7d69a2d68dcb4d2344ec434186f7c667c50))

## [1.7.5](https://github.com/mrksbnc/livekit-vue/compare/v1.7.4...v1.7.5) (2026-12-06)

### Bug Fixes

* **agent:** recover from an agent that left when an agent joins again ([214cd1f](https://github.com/mrksbnc/livekit-vue/commit/214cd1fcc04cd9e36af0fe90ac00fc721b3d0a35))
* **devices:** report the device that a track outside a room was switched to ([6a89329](https://github.com/mrksbnc/livekit-vue/commit/6a89329e0b39607c4714ba9ab4867d00e1ff02a3))
* **prejoin:** make new preview tracks on the devices that the user selected ([765857b](https://github.com/mrksbnc/livekit-vue/commit/765857b8e419397fbb776fee12d9dd6be4da8fca))
* **room:** connect again with a new token after a connection that failed or was lost ([2384f9b](https://github.com/mrksbnc/livekit-vue/commit/2384f9b329091f27b2e4a0b51623ed253b82b1e6))
* **room:** keep the queued calls of the new room when the room changes ([36f5110](https://github.com/mrksbnc/livekit-vue/commit/36f5110fd4f52d910a403980bff7b7f37e7444c8))
* **session:** do not connect after the session ended ([0b170c5](https://github.com/mrksbnc/livekit-vue/commit/0b170c58d5f8d78a3de0845a44c31f9efc623209))
* **session:** reject a start when the room disconnects before the agent connected ([7667b0b](https://github.com/mrksbnc/livekit-vue/commit/7667b0baa054788a0ece2aaa94e8ea332d9fa399))
* **token:** add the query to an endpoint that has one ([002fdff](https://github.com/mrksbnc/livekit-vue/commit/002fdff5077d19e0644282a08d9343629e9af64c))
* **track-toggle:** set the initial state only once ([5ce03de](https://github.com/mrksbnc/livekit-vue/commit/5ce03de57613c515c687f3cc39380f5fc5332371))

### Documentation

* **readme:** add the logos and the status badges ([da3f13a](https://github.com/mrksbnc/livekit-vue/commit/da3f13ac88ecbb04ad2c1a2785ec8bb08f6153bf))
* **readme:** state the browsers that the library needs ([336b6a7](https://github.com/mrksbnc/livekit-vue/commit/336b6a7b29e09c678112d68c415a007a31333cf4))

### Build and CI

* **example:** update the library to 1.7.4 ([af6d987](https://github.com/mrksbnc/livekit-vue/commit/af6d987a8a4c7f2f52dffa5639362f0d5a43c35d))

## [1.7.4](https://github.com/mrksbnc/livekit-vue/compare/v1.7.3...v1.7.4) (2026-12-06)

### Bug Fixes

* **session:** stop the tracks of a start that gets no token ([8840dbc](https://github.com/mrksbnc/livekit-vue/commit/8840dbc6ce37af1e262a9cd761741c1bf9889b28))

## [1.7.3](https://github.com/mrksbnc/livekit-vue/compare/v1.7.2...v1.7.3) (2026-12-05)

### Bug Fixes

* **controls:** start the video when the audio can not start ([7841ca5](https://github.com/mrksbnc/livekit-vue/commit/7841ca5bb49db9a673a874e9331aed49fa8fefca))
* **devices:** list the devices once for each change ([c90e878](https://github.com/mrksbnc/livekit-vue/commit/c90e878a68b8e8b453d7b20549b66f9fb302be1c))
* **emitter:** keep a listener that on adds after once ([f0d435a](https://github.com/mrksbnc/livekit-vue/commit/f0d435a137cdfe5e688960e3c96865ed9a765f23))
* **prefabs:** show the chat button only with the data permission ([0de2c83](https://github.com/mrksbnc/livekit-vue/commit/0de2c83d5242e001ace73b2e234ab62c71e4abd0))
* **room:** reject the calls that a room change drops ([44eab0b](https://github.com/mrksbnc/livekit-vue/commit/44eab0bee4c8f77feee21f9503e43f848b0c2776))
* **session:** do not connect after the signal of a start aborted ([4bbbf9c](https://github.com/mrksbnc/livekit-vue/commit/4bbbf9c0dbf95ed5da1321bdd12dcbe88c8dc0ed))

## [1.7.2](https://github.com/mrksbnc/livekit-vue/compare/v1.7.1...v1.7.2) (2026-12-05)

* **controls:** cover the start, disconnect and control bar buttons ([9f5f0e8](https://github.com/mrksbnc/livekit-vue/commit/9f5f0e8f66116a3b5ee7260c74060667a0c0071a))
* **devices:** cover device selection, preview tracks and track lists ([eaabd19](https://github.com/mrksbnc/livekit-vue/commit/eaabd19d4c42abcd14f24b412e470fb450b8889e))
* **livekit-vue:** raise the coverage thresholds ([ba1c9ea](https://github.com/mrksbnc/livekit-vue/commit/ba1c9ea553e8409fd727e9193ded939546883ab5))
* **participant:** cover the video subscription and the tile ([72d1684](https://github.com/mrksbnc/livekit-vue/commit/72d1684be151c7cf45ab82f18706e793cf1f4b16))
* **room:** cover connections that fail or end late ([5d67633](https://github.com/mrksbnc/livekit-vue/commit/5d67633dedf7b842a340d06f6d24566234532251))
* **room:** leave the promise of a dropped call open ([232fe50](https://github.com/mrksbnc/livekit-vue/commit/232fe50dbd1a2d3a0e14513529770d046d721a75))
* **session:** cover starts, tokens, local tracks and rpc errors ([550d056](https://github.com/mrksbnc/livekit-vue/commit/550d0562d71f8eb65c1f9edec31fa1212d4dddef))

## [1.7.1](https://github.com/mrksbnc/livekit-vue/compare/v1.7.0...v1.7.1) (2026-12-05)

### Build and CI

* **repo:** require Node.js 24.14 ([d4a27af](https://github.com/mrksbnc/livekit-vue/commit/d4a27af55095880086d9b2ff30cf23f90b14254d))

## [1.7.0](https://github.com/mrksbnc/livekit-vue/compare/v1.6.3...v1.7.0) (2026-12-05)

* **site:** remove the logo and the favicon ([bbf17b7](https://github.com/mrksbnc/livekit-vue/commit/bbf17b71087ffffa1ed65c06a6d8a44988331a60))

### Features

* **controls:** show the video quality as segments in a compact settings menu ([c0f9359](https://github.com/mrksbnc/livekit-vue/commit/c0f93596d1649b59a31e1b19d21fedff8d8a638f))
* **prejoin:** put the name next to the preview and count the people in the room ([748b5c3](https://github.com/mrksbnc/livekit-vue/commit/748b5c337f19c89306a179ace9e0c2b839727b9b))

### Bug Fixes

* **chat:** fade the chat without moving it and give the messages more room ([025bda1](https://github.com/mrksbnc/livekit-vue/commit/025bda1534f5940aa9cf13a3cd28a1b0a0cd728c))

### Refactoring

* **background:** write the warm-up worker as a TypeScript file ([2e9a779](https://github.com/mrksbnc/livekit-vue/commit/2e9a779565e6788ed083cb8281256b4f2c761b35))
* **repo:** import files with their extension and by subpath ([296d607](https://github.com/mrksbnc/livekit-vue/commit/296d607877d7ca8acab5486009d953d3b3aa374d))

## [1.6.3](https://github.com/mrksbnc/livekit-vue/compare/v1.6.2...v1.6.3) (2026-12-05)

### Build and CI

* **deps:** bump vue-router from 5.6.0 to 5.6.1 in /example ([a877104](https://github.com/mrksbnc/livekit-vue/commit/a877104d5f01d86bf7ef3fe481f852b5926f0e4c))

## [1.6.2](https://github.com/mrksbnc/livekit-vue/compare/v1.6.1...v1.6.2) (2026-12-05)

### Build and CI

* **deps-dev:** bump @storybook/addon-vitest in /packages/stories ([f136759](https://github.com/mrksbnc/livekit-vue/commit/f13675930572fc1839207fdbec7ffd3515911fee))

## [1.6.1](https://github.com/mrksbnc/livekit-vue/compare/v1.6.0...v1.6.1) (2026-12-05)

### Build and CI

* **deps-dev:** bump @storybook/addon-vitest from 11.0.0 to 11.0.1 ([ef7892a](https://github.com/mrksbnc/livekit-vue/commit/ef7892a3224eaf0048012fef50f78c1c7d41f10c))
* **deps-dev:** bump semantic-release from 25.0.9 to 26.0.1 ([325420e](https://github.com/mrksbnc/livekit-vue/commit/325420e031fba0394cd432ddc40b86a027ba4aaa))
* **deps:** bump vue-router from 5.6.0 to 5.6.1 ([814d0c8](https://github.com/mrksbnc/livekit-vue/commit/814d0c8cf798945a887566966cae5dd121f0de98))

## [1.6.0](https://github.com/mrksbnc/livekit-vue/compare/v1.5.0...v1.6.0) (2026-12-05)

### Features

* **avatar:** check the picture that a participant sets ([58590ed](https://github.com/mrksbnc/livekit-vue/commit/58590ed1fe82e31bf3cee4c9dbfdb77f43f108f7))
* **background:** compile the effect on a worker and show that it starts ([b8e0845](https://github.com/mrksbnc/livekit-vue/commit/b8e08457141f9f2851470406d339c971e8eadd49))
* **i18n:** take the text of the pre-built components from a catalog ([9844d57](https://github.com/mrksbnc/livekit-vue/commit/9844d57a42c1e30e4fbffcd807cbe5564d6fa2c9))
* **site:** add a logo and a favicon ([df01098](https://github.com/mrksbnc/livekit-vue/commit/df01098fb67699b591324f6ffba28c69b592e0ff))

### Bug Fixes

* **agent:** reject the start when the agent does not join ([4511c39](https://github.com/mrksbnc/livekit-vue/commit/4511c39faab3cabf4fb6dc9d29dffafd55c44a1e))
* **chat:** keep the chat working when the room connects again ([2462630](https://github.com/mrksbnc/livekit-vue/commit/24626306ddc24b039bcf183ae7a17ba0efe336c4))
* **participant:** follow the participant or track that a prop changes to ([1fce3a4](https://github.com/mrksbnc/livekit-vue/commit/1fce3a43e3181fa4424337f712ecbf46dd2a0582))
* **prefabs:** keep the chat as high as the tiles and the controls on one row ([81c9e0c](https://github.com/mrksbnc/livekit-vue/commit/81c9e0cccd0d6eb0b9d67d74139399734f33c780))
* **room:** keep the connection when the token is refreshed ([478ef1c](https://github.com/mrksbnc/livekit-vue/commit/478ef1c3822a1ddae87317bfb6098bf27dd89b59))
* **room:** keep the height of the header when a hand goes up ([c16b96f](https://github.com/mrksbnc/livekit-vue/commit/c16b96f18a80b5597e1005418132d447a3d17f8f))
* **session:** forget the messages of a session that ended ([2cea790](https://github.com/mrksbnc/livekit-vue/commit/2cea79060d613e4e1be7eb2e95b0a04a493bef8c))
* **session:** refresh the token once after a failed start ([9ec359c](https://github.com/mrksbnc/livekit-vue/commit/9ec359c425967b0d0dacfecb356e1ef55f25fedf))
* **token:** fetch a new token when the room or the user changes ([78a6b02](https://github.com/mrksbnc/livekit-vue/commit/78a6b0288e20a4ec567ea0b71896e5945904df10))
* **track-toggle:** report each change once and follow the published track ([74a0fea](https://github.com/mrksbnc/livekit-vue/commit/74a0fea2d7d2152fa58a999007b203b8187e2c13))
* **user-choices:** keep the choices that another writer saved ([5c83e61](https://github.com/mrksbnc/livekit-vue/commit/5c83e61216740967fe719ffc08949e2ff858178f))

### Documentation

* **raise-hand:** say who sets the order of the hands ([ecdf930](https://github.com/mrksbnc/livekit-vue/commit/ecdf93061575414d836838dc90575552f18ec4b1))
* **room:** list the video quality and the saved choices of the room ([7ede629](https://github.com/mrksbnc/livekit-vue/commit/7ede6295973e2401e923fe1acdc63fd9def012cd))
* **security:** describe the supported versions and how to report ([e5d1a00](https://github.com/mrksbnc/livekit-vue/commit/e5d1a00a58de52eccffe19cc3004bdd9ba11217d))

### Build and CI

* **codeql:** run the analysis on ubuntu only ([7744e7d](https://github.com/mrksbnc/livekit-vue/commit/7744e7d9c57446c779dad15a295c49fedcf57433))
* **deps:** let dependabot watch the example ([f2eb3ea](https://github.com/mrksbnc/livekit-vue/commit/f2eb3eaac9395d7d517b5ceaa21b586f53b92c10))
* **library:** drop an external that the library never imports ([0132034](https://github.com/mrksbnc/livekit-vue/commit/0132034910f16ee7ba90a4eadd373631368b1ca7))

## [1.5.0](https://github.com/mrksbnc/livekit-vue/compare/v1.4.0...v1.5.0) (2026-12-04)

### Features

* **example:** turn on auto video quality ([0386030](https://github.com/mrksbnc/livekit-vue/commit/03860301253968462d14d702f4c6bafba5b1e2a1))
* **playground:** turn on auto video quality and raised hands ([329e9e7](https://github.com/mrksbnc/livekit-vue/commit/329e9e71bd66ee14ede4c561d57f7bbe2088bfa7))
* **prejoin:** choose the video quality before the call ([5057e4d](https://github.com/mrksbnc/livekit-vue/commit/5057e4dd931a0f7df1984c177e620c20cc064015))
* **raise-hand:** raise a hand in the call ([5e5d43f](https://github.com/mrksbnc/livekit-vue/commit/5e5d43fc5bc934924d1047d0f344d60c1304c3bf))
* **raised-hands:** show the queue of raised hands ([61f235d](https://github.com/mrksbnc/livekit-vue/commit/61f235dac6ead6b40b2e2cd23f16ba5f5aecff3f))
* **video-conference:** open the video quality with the settings button ([cdd0c16](https://github.com/mrksbnc/livekit-vue/commit/cdd0c16e2992f48864a7f4fbdf9552f8cb13582c))
* **video-quality:** add auto for receive and send ([530b4f9](https://github.com/mrksbnc/livekit-vue/commit/530b4f9c459bc235671dd21073b4f5bbb6279b40))

## [1.4.0](https://github.com/mrksbnc/livekit-vue/compare/v1.3.0...v1.4.0) (2026-12-03)

### Features

* **styles:** keep the safe area of a phone free ([e819c05](https://github.com/mrksbnc/livekit-vue/commit/e819c05a1f79da2a57e07e2297cbeb216a1055fc))

### Bug Fixes

* **example:** fit the call page on a phone ([0044a8b](https://github.com/mrksbnc/livekit-vue/commit/0044a8b40be304f4564a6d4540e658ec3fb34ceb))
* **prefabs:** keep the chat above the real control bar ([baadfcf](https://github.com/mrksbnc/livekit-vue/commit/baadfcf515bc795ec659f0f0e97b1309baf17fc3))
* **prefabs:** keep the tiles of an audio call apart ([0ecff1a](https://github.com/mrksbnc/livekit-vue/commit/0ecff1a3c8f6b0d13073f4c54a8ec1e38b2be76a))
* **prefabs:** shrink the buttons of a narrow control bar smoothly ([80d351c](https://github.com/mrksbnc/livekit-vue/commit/80d351c850a30fba152685438127541f0eb2dee5))

### Refactoring

* **playground:** sign the token with the server sdk ([1f7ac13](https://github.com/mrksbnc/livekit-vue/commit/1f7ac13ddb58c12d03a302c96e863e569a872aa5))
* **styles:** move the global styles to a private package ([8f04032](https://github.com/mrksbnc/livekit-vue/commit/8f040320f25745072ccb9f4d679feaf60e1ef7c1))

### Documentation

* **example:** describe what the conference shows ([1f75b3c](https://github.com/mrksbnc/livekit-vue/commit/1f75b3c1a3fbbce8d9d97b0503fb61963354c4de))
* **size:** update the bundle size limits ([8e66181](https://github.com/mrksbnc/livekit-vue/commit/8e66181ea1aa5b208df02d9f45c4fe7005a96ef5))
* **styles:** describe the styles package ([c68dc23](https://github.com/mrksbnc/livekit-vue/commit/c68dc23285b23c3d855d7d0581f511d217e73968))

### Build and CI

* **deps:** override the vulnerable glob and minimatch ([6df804d](https://github.com/mrksbnc/livekit-vue/commit/6df804d295a9f3539af8d9f4d73d0785a7b418e6))
* **example:** raise the chunk size warning limit ([747a02e](https://github.com/mrksbnc/livekit-vue/commit/747a02e3d22776267f6a1a3202ea926cf0afbd61))
* **example:** update the library to 1.3.0 ([3c9a69f](https://github.com/mrksbnc/livekit-vue/commit/3c9a69f0c74ba9ca53a49666c9511c59b97e3683))

## [1.3.0](https://github.com/mrksbnc/livekit-vue/compare/v1.2.1...v1.3.0) (2026-12-03)

### Features

* **room:** add end-to-end encryption to LiveKitRoom ([f852af9](https://github.com/mrksbnc/livekit-vue/commit/f852af936c793eab8013aa7ad056f88beef77328))
* **site:** add end-to-end encryption to the playground ([f852757](https://github.com/mrksbnc/livekit-vue/commit/f852757f38f1d79764ac238cfaa9c2e2ea1d1195))

### Bug Fixes

* **chat:** keep the chat readable in a narrow call ([39f776e](https://github.com/mrksbnc/livekit-vue/commit/39f776e2d6ab521ad6dee73993fa7dd7ddc8fb59))
* **chat:** keep the content of a narrow chat inside its border ([3c187e8](https://github.com/mrksbnc/livekit-vue/commit/3c187e8d5b0d2fea9f9953bc6547a3af59bdafdd))
* **chat:** take what the chat covers out of focus ([69ed61b](https://github.com/mrksbnc/livekit-vue/commit/69ed61b6e535bbde049b6c9e8a7efe6ec123cbfb))
* **controls:** fit seven controls on a narrow screen ([2864fb4](https://github.com/mrksbnc/livekit-vue/commit/2864fb48b7719ff8ee9ca824f707fd960f95bf43))
* **controls:** fit the control bar on narrow screens ([9954a47](https://github.com/mrksbnc/livekit-vue/commit/9954a47f5d955c2002c59c76df2e5e149440d7f2))
* **example:** fit the app on a phone ([1603540](https://github.com/mrksbnc/livekit-vue/commit/1603540c76dc80bd41ae264f19097bd54e4267fc))
* **layout:** choose the focus layout by its shape ([b39b638](https://github.com/mrksbnc/livekit-vue/commit/b39b638927e311ccee45f0bfe775d5372aa1256e))
* **layout:** choose the grid by the shape of the tiles ([175b1ef](https://github.com/mrksbnc/livekit-vue/commit/175b1efbe75ddd4d219b8812904f3128bac12bf8))
* **layout:** fill the grid with the tiles ([be98843](https://github.com/mrksbnc/livekit-vue/commit/be98843e17e1efbbc910b313c6408ff269bdacec))
* **participant:** keep the audio bars visible on a narrow screen ([bf9756b](https://github.com/mrksbnc/livekit-vue/commit/bf9756b5377949245ed2fabb783679c845c22594))
* **participant:** keep the name of a small tile off the avatar ([3edab2e](https://github.com/mrksbnc/livekit-vue/commit/3edab2e44e8c29b227eb31fe8e3049491e355793))
* **prefabs:** keep a device menu inside the window ([dc77a1b](https://github.com/mrksbnc/livekit-vue/commit/dc77a1b0d6bff00f64e6ca4315478f9a78b2c857))
* **prejoin:** fit the form on a low screen ([da31be7](https://github.com/mrksbnc/livekit-vue/commit/da31be75a998e0216060948a9869e2e8a473aa61))
* **room:** keep the room and the connection when a prop gets an equal object ([1dc1796](https://github.com/mrksbnc/livekit-vue/commit/1dc1796e75adac19c0b2800c6044905e196b189d))
* **room:** leave the encryption options out of the comparison of the room options ([4f7eab8](https://github.com/mrksbnc/livekit-vue/commit/4f7eab82b7c1cf1a0c7dd132b66599b7e46ae273))
* **room:** shorten the title of a narrow header ([835e4c3](https://github.com/mrksbnc/livekit-vue/commit/835e4c3711c3bdfbb7781a81ead05ba69fa9bc63))
* **site:** fit the site on a phone ([d679976](https://github.com/mrksbnc/livekit-vue/commit/d67997658c957978948c8d25768cedecfa5790c2))
* **styles:** enlarge the touch targets and the text of fields ([f70bc87](https://github.com/mrksbnc/livekit-vue/commit/f70bc8752df3b7a3efa63eebfb73354d0e3af21d))

### Refactoring

* **session:** use the shared check for the encryption key ([85876ef](https://github.com/mrksbnc/livekit-vue/commit/85876efaa960cb1e51662ecd17126de2dd69d374))

### Documentation

* **room:** add the encryption to the configuration, the room flows and the README ([f5084ec](https://github.com/mrksbnc/livekit-vue/commit/f5084ec1597a69fc75ce09bd99cc094705bfe65b))
* **stories:** describe the end-to-end encryption of a room ([5e1fa9d](https://github.com/mrksbnc/livekit-vue/commit/5e1fa9d45b7871219bb5cb2a989bc59eacee6ced))
* **stories:** fit the stories on a phone ([ef27618](https://github.com/mrksbnc/livekit-vue/commit/ef27618d135a32ea84e937b67bd3226d1851d1c4))

### Build and CI

* **size:** allow the CJS bundle to grow to 37.5 kB ([25ad939](https://github.com/mrksbnc/livekit-vue/commit/25ad939a040ffcff998c02f488997ec444f72cee))
* **size:** allow the styles to grow to 6.5 kB ([abf623e](https://github.com/mrksbnc/livekit-vue/commit/abf623e081b294ce958e46352b1f25490f3b2400))
* **size:** raise the ESM limit for the encryption ([2536462](https://github.com/mrksbnc/livekit-vue/commit/25364621dd8a7d89a2730094b69c220722fd5746))

## [1.2.1](https://github.com/mrksbnc/livekit-vue/compare/v1.2.0...v1.2.1) (2026-12-03)

### Documentation

* **stories:** add stories and pages for the contexts ([a2e9e48](https://github.com/mrksbnc/livekit-vue/commit/a2e9e48ecdb54dfb332b7d2bb1bb626c2fe71041))
* **stories:** add stories and pages for the controls ([e5fe13f](https://github.com/mrksbnc/livekit-vue/commit/e5fe13f621fa609d5f03a69d47b141980e88cddb))
* **stories:** add stories and pages for the layout ([0fce270](https://github.com/mrksbnc/livekit-vue/commit/0fce270b3f89bb7b20d4cdb5006964a06582592b))
* **stories:** add stories and pages for the room ([d31f7d2](https://github.com/mrksbnc/livekit-vue/commit/d31f7d2dcf8ce9aa6d3db1541792169fe6ad19bd))
* **stories:** add stories and pages for the tracks ([90b6c19](https://github.com/mrksbnc/livekit-vue/commit/90b6c1958178d116b7aad537eddd65541f54c5eb))
* **stories:** keep the participant of TrackMutedIndicator out of the reactive args ([d97fa75](https://github.com/mrksbnc/livekit-vue/commit/d97fa75fce9e7ad31993311fa9c415a052093b64))
* **stories:** render Markdown tables ([5170909](https://github.com/mrksbnc/livekit-vue/commit/51709093d46e8cba545f7600417063d989fde887))
* **stories:** show the whole toast of ConnectionStateToast ([b3d06bc](https://github.com/mrksbnc/livekit-vue/commit/b3d06bc6efa7686af8718a0a99db36f692e53ad7))

## [1.2.0](https://github.com/mrksbnc/livekit-vue/compare/v1.1.0...v1.2.0) (2026-12-03)

### Features

* **layout:** show at most nine tiles on a page and move the page buttons to the top ([7d3cf9f](https://github.com/mrksbnc/livekit-vue/commit/7d3cf9f07c223486d9196dde48e69d6c0c6189f5))
* **participant:** show a pin button on each tile ([93397c7](https://github.com/mrksbnc/livekit-vue/commit/93397c7c6f36b4ed0c2271111d33e26366fe82e0))
* **participant:** show the pin button while the pointer is over the tile ([0bea5c5](https://github.com/mrksbnc/livekit-vue/commit/0bea5c542ce94c194934bed1faa41b085648e0dc))
* **participant:** take the avatar color from the name ([68f5dd9](https://github.com/mrksbnc/livekit-vue/commit/68f5dd9f656a11f380ab4f0d897729d13ea40dbf))
* **room:** show the duration of the call in the room header ([f49758a](https://github.com/mrksbnc/livekit-vue/commit/f49758a7538f63283636a1ce5ebf6ff9350ad624))

### Bug Fixes

* **components:** fix the accessibility violations that the stories found ([e77d748](https://github.com/mrksbnc/livekit-vue/commit/e77d7484216edd9a72323cf335c4d6ea3be3428c))
* **controls:** show the page control on keyboard focus ([341c270](https://github.com/mrksbnc/livekit-vue/commit/341c270b85aeeab58df3d9eaae2e05b32291aa81))
* **layout:** keep the columns of the grid in a wide and short container ([cd5b62f](https://github.com/mrksbnc/livekit-vue/commit/cd5b62f5afdd90d65482929a70c8e3b4afa6962b))
* **layout:** keep the page on screen when someone on another page speaks ([7d6059d](https://github.com/mrksbnc/livekit-vue/commit/7d6059dc60128b5f39356a9db0e1d4deac6cfaef))
* **layout:** keep the tiles of the grid in a 16:9 ratio ([6badb2c](https://github.com/mrksbnc/livekit-vue/commit/6badb2c51d46bffd973e5edbad579d16aa7f46fb))
* **layout:** let --vlk-tile-aspect-ratio set the ratio of the grid tiles ([6a440a1](https://github.com/mrksbnc/livekit-vue/commit/6a440a164b7f671cb88e9750f6f46830b2f66dd7))
* **layout:** move the speaking participant to the first page ([8f6bd6b](https://github.com/mrksbnc/livekit-vue/commit/8f6bd6b37683a233c1587811fb9cdb25a8aa4107))

### Documentation

* **stories:** add CallDuration ([8820d34](https://github.com/mrksbnc/livekit-vue/commit/8820d3458f0435218b7a57114d341a1c731836a8))
* **stories:** describe the page model, the tile ratio and the pin button ([ce23ea3](https://github.com/mrksbnc/livekit-vue/commit/ce23ea30dbef5626b6f8ed3afa4cc8de0fcc1a63))
* **stories:** give every story controls and descriptions ([db138fe](https://github.com/mrksbnc/livekit-vue/commit/db138fe7227a6a34c31245686c86ae1c1a9e1be7))
* **stories:** show avatar images and colors ([16e61c0](https://github.com/mrksbnc/livekit-vue/commit/16e61c00baa3c011c0e22d3fc92d266069807582))
* **stories:** show the pages of the grid ([fd2c8c1](https://github.com/mrksbnc/livekit-vue/commit/fd2c8c1ddc45ff30adaa970b08192cd92879118d))
* **stories:** write a documentation page for each component ([bc93974](https://github.com/mrksbnc/livekit-vue/commit/bc9397434f132be1593f3f29e860d149e6b781bb))

## [1.1.0](https://github.com/mrksbnc/livekit-vue/compare/v1.0.1...v1.1.0) (2026-12-03)

### Features

* **audio:** add speaker mute and output device controls ([e169b0d](https://github.com/mrksbnc/livekit-vue/commit/e169b0d2c60a15034f52a58ea8ea9ffae5bf6866))
* **background:** group the blur levels and the images in the menu ([8be4374](https://github.com/mrksbnc/livekit-vue/commit/8be437401295566900671561a51217a133470bc6))
* **chat:** show messages from another chat and hand sends to the app ([d5531cd](https://github.com/mrksbnc/livekit-vue/commit/d5531cd30bcaaa8f0870b08a8964008d2b749c2f))
* **room:** show a notice when someone joins or leaves ([e11759e](https://github.com/mrksbnc/livekit-vue/commit/e11759e07b060fcd8b194309041882a3571f362d))
* **room:** show the room name and the participant count in the prefabs ([0507c59](https://github.com/mrksbnc/livekit-vue/commit/0507c596b33867609166892fb2afa99584175245))
* **site:** add Vercel Web Analytics and Speed Insights ([81cce65](https://github.com/mrksbnc/livekit-vue/commit/81cce65b5a49d14aa2e0d1b158d528dbcaf214c7))

### Bug Fixes

* **avatar:** show no icon before the participant connects ([418966f](https://github.com/mrksbnc/livekit-vue/commit/418966f4a8f47ead8bd4bf6fda212ae0e70e32cf))
* **controls:** select the initial device without an exact match ([faa1932](https://github.com/mrksbnc/livekit-vue/commit/faa193270734d9ff0f2e017744ee47a4f105a65a))
* **prejoin:** keep the device buttons in one row ([764192a](https://github.com/mrksbnc/livekit-vue/commit/764192ab16e968e53eefb1750d07a821494cb857))

### Documentation

* **example:** add test people, a team chat, and a clear device error ([af7744c](https://github.com/mrksbnc/livekit-vue/commit/af7744c9ebe6a48da399c26af0c5759e3ca61eb6))
* **example:** show a muted speaker in the off color ([d68abde](https://github.com/mrksbnc/livekit-vue/commit/d68abde6182ee9d1b80098f12310b2374cfecd1c))
* **playground:** explain how to get an access token ([78dd2d0](https://github.com/mrksbnc/livekit-vue/commit/78dd2d08af741c672a499738ae47109bab4e6b3c))

### Build and CI

* **site:** read the Vercel config from the playground ([f5744ed](https://github.com/mrksbnc/livekit-vue/commit/f5744ed887d35e2499236b26e3324afbd6d8cd01))
* **size:** raise the background limit for the blur levels ([4850151](https://github.com/mrksbnc/livekit-vue/commit/4850151f863215bd99b6b93c3cc6b59e9b75cf9e))
* **size:** raise the ESM and CommonJS limits for the speaker controls ([961e411](https://github.com/mrksbnc/livekit-vue/commit/961e41108031969007581dcb5fc8842018c5430e)), closes [#160](https://github.com/mrksbnc/livekit-vue/issues/160)

## [1.0.1](https://github.com/mrksbnc/livekit-vue/compare/v1.0.0...v1.0.1) (2026-12-02)

### Documentation

* **example:** add a Vue app that uses the published package ([088b97a](https://github.com/mrksbnc/livekit-vue/commit/088b97ad6a8bc167408c4307f87a262826bc54db))
* **example:** add the background effect to the camera menu ([f3ce477](https://github.com/mrksbnc/livekit-vue/commit/f3ce477112a0be5aff37d44aa61edf9f2d68b0f2))
* **example:** show only the microphone on the audio pre-join page ([739454c](https://github.com/mrksbnc/livekit-vue/commit/739454c93855b78fb2a034d71b26fe0c6d939010))

### Build and CI

* **site:** deploy the playground and Storybook on Vercel ([46daf66](https://github.com/mrksbnc/livekit-vue/commit/46daf6661c4cec8f612c9f933cee197d0072cc29))

## [1.0.0](https://github.com/mrksbnc/livekit-vue/compare/v0.0.4...v1.0.0) (2026-12-02)

### Breaking Changes

* **build:** publish ES module, CommonJS and UMD builds with a Sass stylesheet ([8361d95](https://github.com/mrksbnc/livekit-vue/commit/8361d9536f149fb47e375458781309df87b1472d))
* **components:** remove the prototype components ([b41c22b](https://github.com/mrksbnc/livekit-vue/commit/b41c22b5db055c4731456012b213b5c5f2490c48))
* **styles:** rename the CSS variables from --lk- to --vlk- ([724b05e](https://github.com/mrksbnc/livekit-vue/commit/724b05e0c92045a064a06df2fff10d5b8f7079d6))

### Features

* **agents:** add the voice assistant, agent expression and agent control bar ([1e10208](https://github.com/mrksbnc/livekit-vue/commit/1e10208b9d758569510e7bb05af8de0903b71146))
* **background:** blur or replace the camera background ([110e12e](https://github.com/mrksbnc/livekit-vue/commit/110e12e018773dc60b0ad54ec170a63745c84d7f))
* **background:** blur the background harder by default ([88a509d](https://github.com/mrksbnc/livekit-vue/commit/88a509d59e6096e43213873ec5d7184599a75c17))
* **background:** upload a custom background image ([73e4e39](https://github.com/mrksbnc/livekit-vue/commit/73e4e3937282730d2b5bbcf4dfd324ec3a098324))
* **chat:** a wider chat panel with a textarea and an empty state ([489383c](https://github.com/mrksbnc/livekit-vue/commit/489383cb4e3123bda402a9daf7879e6e8155f0d2))
* **components:** add the chat, control bar and device menu prefabs ([45145ef](https://github.com/mrksbnc/livekit-vue/commit/45145ef8bc2e167bae886de2b511933ea2b769b4))
* **components:** add the control components ([8f16193](https://github.com/mrksbnc/livekit-vue/commit/8f16193fa411a2af5d691752b6ac7898e5815832))
* **components:** add the layout components ([8d444e9](https://github.com/mrksbnc/livekit-vue/commit/8d444e930d240145386b519b187fb3e973b889e8))
* **components:** add the participant tiles, indicators and visualizers ([dc94cda](https://github.com/mrksbnc/livekit-vue/commit/dc94cda7172a5221dd471e68178573f84c89c0c4))
* **components:** add the pre-join and conference prefabs ([cab13df](https://github.com/mrksbnc/livekit-vue/commit/cab13df23ed3fafae9e5a15e5730c446dd1c6a0f))
* **components:** add the room, loop, toast and chat entry components ([0c057a6](https://github.com/mrksbnc/livekit-vue/commit/0c057a6dd37581189a8c2d7edd2595fbcab5c86e))
* **composables:** add the event, transcription and sequential connect composables ([c511d79](https://github.com/mrksbnc/livekit-vue/commit/c511d7996198346db6e9e310905b8d92fac66deb))
* **controls:** set the video quality from a settings menu ([98cf059](https://github.com/mrksbnc/livekit-vue/commit/98cf059c4db4dccf68a9cd781b40aadfd4dc7aa7))
* **controls:** square, outlined control bar buttons ([f2647d3](https://github.com/mrksbnc/livekit-vue/commit/f2647d31c5b4c62ddb74bb24557af28f3bdf6f2d))
* **krisp:** add useKrispNoiseFilter under the krisp subpath ([aa11373](https://github.com/mrksbnc/livekit-vue/commit/aa1137339aaaffc0935161527a10793f7e445e30))
* **library:** re-export the shared types and helpers of components-core ([2d0cf96](https://github.com/mrksbnc/livekit-vue/commit/2d0cf96b27f59f7c0cc56cda1eea0c1920a47949))
* new contexts and composebles added to project ([8195aed](https://github.com/mrksbnc/livekit-vue/commit/8195aed0c3c039969bbb0223339d0edf6bbf1dff))
* **participant:** show an avatar on tiles without video ([9c90164](https://github.com/mrksbnc/livekit-vue/commit/9c901648b61dd8d4a4899857955eaacdfdb92a24))
* **playground:** add a demo for each prefab, the agents and Krisp ([b9e7f16](https://github.com/mrksbnc/livekit-vue/commit/b9e7f16b22b47753d00d71bdfd399c67fc867fbb))
* **prefabs:** add slots for extra items in the device menus ([bc767e5](https://github.com/mrksbnc/livekit-vue/commit/bc767e5062404e309f9d01940862013173a64530))
* **prefabs:** fit AudioConference to its room with controls and chat ([0ed27eb](https://github.com/mrksbnc/livekit-vue/commit/0ed27eb2c02478f82d268ef4453e000ab0d30c1c))
* **room:** remember whether the camera and microphone were on ([ae93f8b](https://github.com/mrksbnc/livekit-vue/commit/ae93f8bf096ccc14f7dba31f92a7f5b7500e3510))
* **session:** add the session, agent, RPC and session-messages composables ([089cd67](https://github.com/mrksbnc/livekit-vue/commit/089cd67a3a69a17d11897b4c5bd9039956486593))
* **site:** highlight the code samples ([8f86f13](https://github.com/mrksbnc/livekit-vue/commit/8f86f138783c95eb89563dcc7068155f3b69a09c))
* **site:** install tabs, a two-line headline and Storybook in dev ([0e13cf2](https://github.com/mrksbnc/livekit-vue/commit/0e13cf2e5b87462b5793e9c21fe628d2a76754bb))
* **site:** turn the playground into a documentation site ([78666a1](https://github.com/mrksbnc/livekit-vue/commit/78666a1c92872652ed639a507ccdd063acdc01a8))
* **storybook:** add stories for the components and prefabs ([902ad10](https://github.com/mrksbnc/livekit-vue/commit/902ad109193d00b3f9d97d5975a404c6f7716ac5))
* **styles:** a clearer light theme ([082b6d2](https://github.com/mrksbnc/livekit-vue/commit/082b6d2fc4431f5871f08baab07dc8a319737a94))
* **styles:** add design tokens, sizes, button styles and icons ([99f07d1](https://github.com/mrksbnc/livekit-vue/commit/99f07d17a63e032f4e4136f695f364ed1b34fa64))
* **styles:** bring the room UI in line with the playground design ([c3d3a53](https://github.com/mrksbnc/livekit-vue/commit/c3d3a5332af1514a617c0ceb6e293cd9fc335994))
* **styles:** make the control bar buttons rounded squares ([2af0031](https://github.com/mrksbnc/livekit-vue/commit/2af00317d9b04563935c03b2e3204ccf5f525d6a))
* **styles:** restyle the conference controls, tiles and chat ([99be2ad](https://github.com/mrksbnc/livekit-vue/commit/99be2ad7e00a4aa166ace8c4ca3c0839f02d6865))
* **styles:** turn the control bar into a floating dock ([8c4686b](https://github.com/mrksbnc/livekit-vue/commit/8c4686b94f86a8aa09a7331c27508373b6559c0a))

### Bug Fixes

* bugfixes after type updates ([4d000b9](https://github.com/mrksbnc/livekit-vue/commit/4d000b9f8f2d8b018f137e6181f945377b845650))
* composable update & build fix ([af08796](https://github.com/mrksbnc/livekit-vue/commit/af087962ed5fcfe2a5a7e8f7cb763753f43efbb9))
* **composables:** follow reactive props and stop reading stale state ([836c471](https://github.com/mrksbnc/livekit-vue/commit/836c4714c4900f2ccef57f25e9106b2314614f09))
* **context:** stop layout and connection state composables from throwing ([8ef6241](https://github.com/mrksbnc/livekit-vue/commit/8ef62410ebecce82d932149ecc0ee228300d0a65))
* **controls:** keep a track toggle on after a click outside a room ([c9a4bf3](https://github.com/mrksbnc/livekit-vue/commit/c9a4bf3475fbc3753c59ff0910714912141f9029))
* **layout:** show only the remaining tiles on the last grid page ([d2dc039](https://github.com/mrksbnc/livekit-vue/commit/d2dc0393e0bee4d5645b347c0e97315a64993046))
* **participant:** stop mirroring the local screen share ([ab59939](https://github.com/mrksbnc/livekit-vue/commit/ab5993959e5dd430ea68193e51437129510bd268))
* **playground:** fit the demo pages to the viewport ([42fd78c](https://github.com/mrksbnc/livekit-vue/commit/42fd78c943d7a9153d3035f6a9cad42bd6c2dbc9))
* **playground:** sign participant tokens on the dev server ([9a2c962](https://github.com/mrksbnc/livekit-vue/commit/9a2c962300fb01bbd0d7d0d972bf533953ecb249))
* **prefabs:** leave focus when the pinned participant leaves ([f7d843b](https://github.com/mrksbnc/livekit-vue/commit/f7d843b718759d583e3a91553dd0f76017a6a0dc))
* release ci update ([29569e6](https://github.com/mrksbnc/livekit-vue/commit/29569e6dd2b7e4203f62aa3a67500bf867480990))
* reused already defined observable based on PR comment ([7a88399](https://github.com/mrksbnc/livekit-vue/commit/7a88399bc0a289a773e41aaf1f33c5a100658e6b))
* **storybook:** highlight Vue code samples ([6533321](https://github.com/mrksbnc/livekit-vue/commit/65333212e3ef2ec5d6b471583103ec5926ea49cb))
* **storybook:** type-check and lint the Vue grammar ([fb0b329](https://github.com/mrksbnc/livekit-vue/commit/fb0b32926a6e8aa3f3a5d7862ca2b96ea767baf1))
* **styles:** give the control bar one button size and solid groups ([5486de9](https://github.com/mrksbnc/livekit-vue/commit/5486de964ad756ed536f136b6b8ee4891307d3ab))
* **types:** resolve the type declarations under node16 and nodenext ([bd32b5d](https://github.com/mrksbnc/livekit-vue/commit/bd32b5d0bb89e6e8184b65e3f2b3075c03e002e0))

### Refactoring

* adopt the dvarion lint rules and code style ([9a053fd](https://github.com/mrksbnc/livekit-vue/commit/9a053fda92493952f4685a64c783b45e7e8d732c))
* all composables refactored to recieve a props object as argument | cleanup and other refactor tasks ([abaf5d7](https://github.com/mrksbnc/livekit-vue/commit/abaf5d7bcee8c973dc8bc164642bae7f108b6412))
* ci changes and boilerplate ([5821fa7](https://github.com/mrksbnc/livekit-vue/commit/5821fa7370af4836223f483bf07e6f1ae3963367))
* ci script update ([4f5f659](https://github.com/mrksbnc/livekit-vue/commit/4f5f659619c0e9da430949f8f9b2a468c2abff47))
* ci script update ([1163751](https://github.com/mrksbnc/livekit-vue/commit/1163751ab78552af38631735c6a8fa72f814efa4))
* cleanup ([45882bd](https://github.com/mrksbnc/livekit-vue/commit/45882bddd0ac6b73d6c81b41804da30d99988bd6))
* cleanup ([0b06483](https://github.com/mrksbnc/livekit-vue/commit/0b0648392c60bac9d7c1863b6d83a33e05e08ffc))
* composable updates and changes ([6ac9d20](https://github.com/mrksbnc/livekit-vue/commit/6ac9d20deefaeda58e4f19c1437b6d49b6b4591f))
* composable updates and rework to better support native vue features ([68760dd](https://github.com/mrksbnc/livekit-vue/commit/68760ddb407c565e84269e80a65a84b2e56aeb0d))
* content update ([2ce0ef0](https://github.com/mrksbnc/livekit-vue/commit/2ce0ef0f3b7417f58b2c4a9301ddc0a29f77f63e))
* **internal:** add an observable bridge for the core observables ([5512e3f](https://github.com/mrksbnc/livekit-vue/commit/5512e3f3c18efa4120a2a36478c9b20e0346ae67))
* temp removal of release script ([a050156](https://github.com/mrksbnc/livekit-vue/commit/a0501563ae193d5b21e0ed3b4962514ba92ffa41))

### Documentation

* **contributing:** list the build and ci types, and describe the manual release ([894e12c](https://github.com/mrksbnc/livekit-vue/commit/894e12c48c32b0e628fe4a9aadb56d10b9ff2daf))
* document the library and its flows ([e4dd41f](https://github.com/mrksbnc/livekit-vue/commit/e4dd41f66fb45c480c9e9cc5f8c18a3b8af0885a))
* **playground:** offer background effects in the PreJoin demo ([0e850de](https://github.com/mrksbnc/livekit-vue/commit/0e850def63db5a2025acbb2f8f30255ae1c0e051))
* **site:** list every CSS variable on its own page ([a9298f8](https://github.com/mrksbnc/livekit-vue/commit/a9298f82d6ea48fccb4411fb2f0c3e776bd416dc))
* stop tracking the Python bytecode cache of the diagrams ([72d6b4a](https://github.com/mrksbnc/livekit-vue/commit/72d6b4adb6e0d1d93d9a63b3e3b229712f897df9))

### Build and CI

* **deps:** type Node against the 26 LTS ([c03257d](https://github.com/mrksbnc/livekit-vue/commit/c03257d8bb41b201a043bd3c8dd8f84755b3a79e))
* **deps:** update @livekit/track-processors to 0.9.0 ([d73204e](https://github.com/mrksbnc/livekit-vue/commit/d73204e3b0d1c5595f385ea5ea30db0e65d4b90b))
* **release:** publish the library with semantic-release after the tests pass on main ([c7fe892](https://github.com/mrksbnc/livekit-vue/commit/c7fe892c2fdcd3206b0b3422f716ce653ab5a2ec))
* **release:** publish to npm with trusted publishing only ([ca2d7f9](https://github.com/mrksbnc/livekit-vue/commit/ca2d7f9da1e55aa205dc1604c972d3d8eac891d8))
* report bundle size and coverage on pull requests, pin actions ([6098979](https://github.com/mrksbnc/livekit-vue/commit/60989799e3e7d875cf5df7bd74a8be4481ab8761))
* **workspace:** move to a pnpm and Turbo workspace ([d0b91de](https://github.com/mrksbnc/livekit-vue/commit/d0b91de5fd87cc2619b4ccd1a2e6871fdae65251))
