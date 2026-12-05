import type { SegmenterOptions } from '@livekit/track-processors';

/**
 * The script of the warm-up worker. It makes the segmenter that the processor makes later, with
 * the same model and options, and segments one empty frame. That compiles the shaders of the model
 * for the GPU. The browser keeps the compiled shaders for the whole page, so the processor on the
 * main thread finds them ready.
 *
 * The build gives this file to the library as the text of a classic script, with the import
 * `?worker-source`. So it can import and export types only. It is a classic worker because
 * MediaPipe loads its WebAssembly with `importScripts`, which a module worker does not have.
 */

export interface WarmUpRequest {
	/** The module of MediaPipe tasks-vision, as an absolute URL. */
	readonly moduleUrl: string;
	readonly fileSetPath: string;
	readonly modelAssetPath: string;
	readonly segmenterOptions: SegmenterOptions | undefined;
}

export interface WarmUpResponse {
	readonly ok: boolean;
	readonly message?: string;
}

interface SegmenterResult {
	readonly confidenceMasks?: readonly { readonly getAsWebGLTexture: () => unknown }[];
	readonly close: () => void;
}

interface Segmenter {
	readonly segmentForVideo: (
		frame: ImageBitmap,
		timestamp: number,
		callback: (result: SegmenterResult) => void,
	) => void;
	readonly close: () => void;
}

/** What the script uses of MediaPipe tasks-vision, which it loads from a URL. */
interface Vision {
	readonly FilesetResolver: { readonly forVisionTasks: (path: string) => Promise<unknown> };
	readonly ImageSegmenter: {
		readonly createFromOptions: (fileSet: unknown, options: object) => Promise<Segmenter>;
	};
}

// The functions of the scope of a worker that the script uses. The library has the types of a
// page only, where these functions belong to the window.
declare function addEventListener(
	type: 'message',
	listener: (event: MessageEvent<WarmUpRequest>) => void,
): void;
declare function postMessage(response: WarmUpResponse): void;

const FRAME_SIZE = 256;

function isVision(value: unknown): value is Vision {
	return (
		typeof value === 'object' &&
		value !== null &&
		'FilesetResolver' in value &&
		'ImageSegmenter' in value
	);
}

async function compile(request: WarmUpRequest): Promise<void> {
	const vision: unknown = await import(
		/* @vite-ignore */
		request.moduleUrl
	);

	if (!isVision(vision)) {
		throw new TypeError(`${request.moduleUrl} is not the module of MediaPipe tasks-vision`);
	}

	const fileSet = await vision.FilesetResolver.forVisionTasks(request.fileSetPath);
	const segmenter = await vision.ImageSegmenter.createFromOptions(fileSet, {
		baseOptions: {
			modelAssetPath: request.modelAssetPath,
			delegate: 'GPU',
			...request.segmenterOptions,
		},
		canvas: new OffscreenCanvas(1, 1),
		runningMode: 'VIDEO',
		outputCategoryMask: false,
		outputConfidenceMasks: true,
	});
	const frame = new OffscreenCanvas(FRAME_SIZE, FRAME_SIZE);

	frame.getContext('2d')?.fillRect(0, 0, FRAME_SIZE, FRAME_SIZE);
	segmenter.segmentForVideo(frame.transferToImageBitmap(), performance.now(), (result) => {
		// The processor reads the mask as a texture, which compiles one more shader.
		result.confidenceMasks?.[0]?.getAsWebGLTexture();
		result.close();
	});
	segmenter.close();
}

addEventListener('message', (event) => {
	compile(event.data).then(
		() => {
			postMessage({ ok: true });
		},
		(error: unknown) => {
			postMessage({ ok: false, message: String(error) });
		},
	);
});
