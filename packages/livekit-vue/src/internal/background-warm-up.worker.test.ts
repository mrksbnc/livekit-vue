import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { WarmUpRequest, WarmUpResponse } from '#/internal/background-warm-up.worker.ts';
// oxlint-disable-next-line import/default -- the build gives the script of the file as its default export
import workerSource from '#/internal/background-warm-up.worker.ts?worker-source';

type Listener = (event: { data: WarmUpRequest }) => void;

const VISION_MODULE = 'virtual:tasks-vision';

const REQUEST: WarmUpRequest = {
	moduleUrl: VISION_MODULE,
	fileSetPath: 'https://cdn.example/wasm',
	modelAssetPath: 'https://cdn.example/model.tflite',
	segmenterOptions: undefined,
};

class FakeCanvas {
	readonly fillRect = vi.fn();

	constructor(
		readonly width: number,
		readonly height: number,
	) {}

	getContext(): this {
		return this;
	}

	transferToImageBitmap(): string {
		return `frame ${this.width}x${this.height}`;
	}
}

/** Starts the script as a worker does, and returns what it posts for one request. */
async function runWorker(request: WarmUpRequest): Promise<WarmUpResponse> {
	let listener: Listener | undefined;
	let answer: ((response: WarmUpResponse) => void) | undefined;
	const answered = new Promise<WarmUpResponse>((resolve) => {
		answer = resolve;
	});

	vi.stubGlobal('addEventListener', (_type: string, registered: Listener) => {
		listener = registered;
	});
	vi.stubGlobal('postMessage', (response: WarmUpResponse) => {
		answer?.(response);
	});
	vi.resetModules();
	await import('#/internal/background-warm-up.worker.ts');
	listener?.({ data: request });

	return answered;
}

describe('the warm-up worker', () => {
	const mask = { getAsWebGLTexture: vi.fn() };
	const result = { confidenceMasks: [mask], close: vi.fn() };
	const segmenter = {
		segmentForVideo: vi.fn(
			(_frame: unknown, _timestamp: number, callback: (segmented: typeof result) => void) => {
				callback(result);
			},
		),
		close: vi.fn(),
	};
	const forVisionTasks = vi.fn((path: string) => Promise.resolve({ path }));
	const createFromOptions = vi.fn((_fileSet: unknown, _options: unknown) =>
		Promise.resolve(segmenter),
	);

	beforeEach(() => {
		vi.clearAllMocks();
		vi.stubGlobal('OffscreenCanvas', FakeCanvas);
		vi.doMock(VISION_MODULE, () => ({
			FilesetResolver: { forVisionTasks },
			ImageSegmenter: { createFromOptions },
		}));
	});

	afterEach(() => {
		vi.doUnmock(VISION_MODULE);
		vi.unstubAllGlobals();
	});

	it('makes the segmenter of the processor, and segments one frame', async () => {
		await expect(runWorker(REQUEST)).resolves.toEqual({ ok: true });

		expect(forVisionTasks).toHaveBeenCalledWith('https://cdn.example/wasm');
		expect(createFromOptions).toHaveBeenCalledWith(
			{ path: 'https://cdn.example/wasm' },
			expect.objectContaining({
				baseOptions: { modelAssetPath: 'https://cdn.example/model.tflite', delegate: 'GPU' },
				runningMode: 'VIDEO',
				outputCategoryMask: false,
				outputConfidenceMasks: true,
			}),
		);
		expect(segmenter.segmentForVideo).toHaveBeenCalledWith(
			'frame 256x256',
			expect.any(Number),
			expect.any(Function),
		);
		expect(mask.getAsWebGLTexture).toHaveBeenCalledOnce();
		expect(result.close).toHaveBeenCalledOnce();
		expect(segmenter.close).toHaveBeenCalledOnce();
	});

	it('uses the options of the segmenter over its own', async () => {
		await runWorker({ ...REQUEST, segmenterOptions: { delegate: 'CPU' } });

		expect(createFromOptions).toHaveBeenCalledWith(
			expect.anything(),
			expect.objectContaining({
				baseOptions: { modelAssetPath: 'https://cdn.example/model.tflite', delegate: 'CPU' },
			}),
		);
	});

	it('answers with the reason when the segmenter can not be made', async () => {
		createFromOptions.mockRejectedValueOnce(new Error('No WebGL'));

		await expect(runWorker(REQUEST)).resolves.toEqual({ ok: false, message: 'Error: No WebGL' });
	});

	it('answers with the reason when the module is not MediaPipe', async () => {
		vi.doMock(VISION_MODULE, () => ({ other: true }));

		await expect(runWorker(REQUEST)).resolves.toEqual({
			ok: false,
			message: `TypeError: ${VISION_MODULE} is not the module of MediaPipe tasks-vision`,
		});
	});
});

describe('the script of the warm-up worker', () => {
	it('is a classic script, with no module to import or export', () => {
		expect(workerSource).toContain('addEventListener(');
		expect(workerSource).toMatch(/\bimport\(/u);
		expect(workerSource).not.toMatch(/\bexport\b/u);
		expect(workerSource).not.toMatch(/\bimport\b(?!\()/u);
	});
});
