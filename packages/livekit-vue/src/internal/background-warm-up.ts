import { log } from '@livekit/components-core';
import type { SegmenterOptions } from '@livekit/track-processors';
import { useEventListener } from '@vueuse/core';

import type { WarmUpRequest, WarmUpResponse } from './background-warm-up.worker.ts';
// oxlint-disable-next-line import/default -- the build gives the script of the file as its default export
import workerSource from './background-warm-up.worker.ts?worker-source';

/**
 * The version of MediaPipe tasks-vision that `@livekit/track-processors` loads. A test keeps this
 * the same as the dependency of that package: another version would compile other shaders, and the
 * warm-up would be of no use.
 */
export const TASKS_VISION_VERSION = '0.10.14';

const DEFAULT_FILE_SET = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${TASKS_VISION_VERSION}/wasm`;

const DEFAULT_MODEL =
	'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite';

/** How long an effect waits for the warm-up before it starts without it. */
export const WARM_UP_TIMEOUT_MILLISECONDS = 20_000;

export interface BackgroundWarmUpOptions {
	readonly segmenterOptions?: SegmenterOptions;
	readonly assetPaths?: {
		readonly tasksVisionFileSet?: string;
		readonly modelAssetPath?: string;
		readonly tasksVisionModule?: string;
	};
}

const warmUps = new Map<string, Promise<boolean>>();

function isWarmUpResponse(value: unknown): value is WarmUpResponse {
	return typeof value === 'object' && value !== null && 'ok' in value;
}

function canWarmUp(options: BackgroundWarmUpOptions): boolean {
	return (
		typeof Worker !== 'undefined' &&
		typeof OffscreenCanvas !== 'undefined' &&
		typeof Blob !== 'undefined' &&
		typeof URL.createObjectURL === 'function' &&
		// Only the GPU compiles shaders. On the CPU there is nothing to prepare.
		options.segmenterOptions?.delegate !== 'CPU'
	);
}

/** A blob worker has no page address, so its paths must be absolute. */
function absolute(path: string): string {
	return new URL(path, document.baseURI).href;
}

function toRequest(options: BackgroundWarmUpOptions): WarmUpRequest {
	const fileSetPath = absolute(options.assetPaths?.tasksVisionFileSet ?? DEFAULT_FILE_SET);
	const directory = fileSetPath.endsWith('/') ? fileSetPath : `${fileSetPath}/`;
	const request: WarmUpRequest = {
		// In the package of MediaPipe, the module is next to the folder of the file set.
		moduleUrl:
			options.assetPaths?.tasksVisionModule === undefined
				? new URL('../vision_bundle.mjs', directory).href
				: absolute(options.assetPaths.tasksVisionModule),
		fileSetPath,
		modelAssetPath: absolute(options.assetPaths?.modelAssetPath ?? DEFAULT_MODEL),
		segmenterOptions: options.segmenterOptions,
	};

	return request;
}

function run(request: WarmUpRequest, timeoutMilliseconds: number): Promise<boolean> {
	return new Promise<boolean>((resolve) => {
		// The script is a text of the build, so an app needs no worker file and no build step for it.
		const url = URL.createObjectURL(new Blob([workerSource], { type: 'text/javascript' }));
		const worker = new Worker(url);

		function finish(done: boolean, reason?: string): void {
			clearTimeout(timeout);
			stopMessage();
			stopError();
			worker.terminate();
			// Not earlier: a browser can still be loading the script when the worker is created.
			URL.revokeObjectURL(url);

			if (!done) {
				log.warn(`Background effect: the warm-up did not finish (${reason ?? 'unknown'})`);
			}

			resolve(done);
		}

		const timeout = setTimeout(() => {
			finish(false, 'timeout');
		}, timeoutMilliseconds);

		const stopMessage = useEventListener(worker, 'message', (event: MessageEvent<unknown>) => {
			const response = isWarmUpResponse(event.data) ? event.data : { ok: false };

			finish(response.ok, response.message);
		});

		const stopError = useEventListener(worker, 'error', (event: ErrorEvent) => {
			finish(false, event.message);
		});

		// A worker has no target origin: the message goes to the script that this page started.
		// oxlint-disable-next-line unicorn/require-post-message-target-origin
		worker.postMessage(request);
	});
}

/**
 * Compiles the background effect ahead of time, on a worker thread. Resolves to `true` when the
 * shaders are ready, and to `false` when the browser can not do it, or it fails or takes too long.
 * It never rejects: without a warm-up, the effect still works, and compiles on the main thread.
 *
 * One warm-up runs for each set of options. A warm-up that did not finish runs again on the next
 * call.
 */
export function warmUpBackgroundEffect(
	options: BackgroundWarmUpOptions = {},
	timeoutMilliseconds: number = WARM_UP_TIMEOUT_MILLISECONDS,
): Promise<boolean> {
	if (!canWarmUp(options)) {
		return Promise.resolve(false);
	}

	let request: WarmUpRequest;
	let key: string;

	try {
		request = toRequest(options);
		key = JSON.stringify(request);
	} catch (error) {
		log.warn('Background effect: the warm-up can not start', error);

		return Promise.resolve(false);
	}

	const running = warmUps.get(key);

	if (running !== undefined) {
		return running;
	}

	const warmUp = Promise.resolve()
		.then(() => run(request, timeoutMilliseconds))
		.catch((error: unknown) => {
			// The page does not allow the worker, or the options can not be sent to it.
			log.warn('Background effect: the warm-up can not start', error);

			return false;
		})
		.then((done) => {
			if (!done) {
				warmUps.delete(key);
			}

			return done;
		});

	warmUps.set(key, warmUp);

	return warmUp;
}
