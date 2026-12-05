import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { TASKS_VISION_VERSION, warmUpBackgroundEffect } from '#/internal/background-warm-up.ts';

type Listener = (event: { data?: unknown; message?: string }) => void;

class FakeWorker {
	static readonly created: FakeWorker[] = [];

	readonly posted: unknown[] = [];
	readonly terminate = vi.fn();

	private readonly listeners = new Map<string, Listener>();

	constructor(readonly url: string) {
		FakeWorker.created.push(this);
	}

	addEventListener(type: string, listener: Listener): void {
		this.listeners.set(type, listener);
	}

	removeEventListener(type: string): void {
		this.listeners.delete(type);
	}

	postMessage(message: unknown): void {
		this.posted.push(message);
	}

	answer(data: unknown): void {
		this.listeners.get('message')?.({ data });
	}

	fail(message: string): void {
		this.listeners.get('error')?.({ message });
	}
}

function lastWorker(): FakeWorker {
	const worker = FakeWorker.created.at(-1);

	if (worker === undefined) {
		throw new Error('No worker was created');
	}

	return worker;
}

describe('warmUpBackgroundEffect', () => {
	beforeEach(() => {
		FakeWorker.created.length = 0;
		vi.stubGlobal('Worker', FakeWorker);
		vi.stubGlobal('OffscreenCanvas', vi.fn());
		URL.createObjectURL = vi.fn(() => 'blob:warm-up');
		URL.revokeObjectURL = vi.fn();
	});

	afterEach(() => {
		vi.unstubAllGlobals();
		vi.useRealTimers();
	});

	it('compiles on a worker, with the paths that the processor uses', async () => {
		const warmUp = warmUpBackgroundEffect({ assetPaths: { modelAssetPath: '/model-a.tflite' } });
		await Promise.resolve();
		const worker = lastWorker();

		expect(worker.url).toBe('blob:warm-up');
		expect(worker.posted).toEqual([
			{
				moduleUrl: `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${TASKS_VISION_VERSION}/vision_bundle.mjs`,
				fileSetPath: `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${TASKS_VISION_VERSION}/wasm`,
				modelAssetPath: new URL('/model-a.tflite', document.baseURI).href,
				segmenterOptions: undefined,
			},
		]);

		worker.answer({ ok: true });

		await expect(warmUp).resolves.toBe(true);
		expect(worker.terminate).toHaveBeenCalledOnce();
	});

	it('reads the module from next to a file set that the app hosts', async () => {
		const warmUp = warmUpBackgroundEffect({
			assetPaths: { tasksVisionFileSet: '/mediapipe/wasm', modelAssetPath: '/model-b.tflite' },
		});
		await Promise.resolve();
		const worker = lastWorker();

		expect(worker.posted[0]).toMatchObject({
			moduleUrl: new URL('/mediapipe/vision_bundle.mjs', document.baseURI).href,
			fileSetPath: new URL('/mediapipe/wasm', document.baseURI).href,
		});

		worker.answer({ ok: true });
		await warmUp;
	});

	it('runs once for the same options', async () => {
		const options = { assetPaths: { modelAssetPath: '/model-c.tflite' } };
		const first = warmUpBackgroundEffect(options);
		const second = warmUpBackgroundEffect(options);
		await Promise.resolve();

		expect(FakeWorker.created).toHaveLength(1);

		lastWorker().answer({ ok: true });
		await expect(Promise.all([first, second])).resolves.toEqual([true, true]);

		await expect(warmUpBackgroundEffect(options)).resolves.toBe(true);
		expect(FakeWorker.created).toHaveLength(1);
	});

	it('resolves to false when the worker fails, and runs again on the next call', async () => {
		const options = { assetPaths: { modelAssetPath: '/model-d.tflite' } };
		const failed = warmUpBackgroundEffect(options);
		await Promise.resolve();
		lastWorker().answer({ ok: false, message: 'TypeError: Failed to fetch' });

		await expect(failed).resolves.toBe(false);

		const blocked = warmUpBackgroundEffect(options);
		await Promise.resolve();
		expect(FakeWorker.created).toHaveLength(2);
		lastWorker().fail('Refused to create a worker');

		await expect(blocked).resolves.toBe(false);
	});

	it('gives up after the timeout, and stops the worker', async () => {
		vi.useFakeTimers();
		const warmUp = warmUpBackgroundEffect(
			{ assetPaths: { modelAssetPath: '/model-e.tflite' } },
			500,
		);
		await Promise.resolve();
		const worker = lastWorker();

		await vi.advanceTimersByTimeAsync(500);

		await expect(warmUp).resolves.toBe(false);
		expect(worker.terminate).toHaveBeenCalledOnce();
	});

	it('does nothing without a worker, or when the segmenter runs on the CPU', async () => {
		await expect(warmUpBackgroundEffect({ segmenterOptions: { delegate: 'CPU' } })).resolves.toBe(
			false,
		);

		vi.stubGlobal('Worker', undefined);

		await expect(warmUpBackgroundEffect()).resolves.toBe(false);
		expect(FakeWorker.created).toHaveLength(0);
	});
});

describe('TASKS_VISION_VERSION', () => {
	it('is the version that the track processors load', () => {
		const require = createRequire(import.meta.url);
		const manifest: unknown = JSON.parse(
			readFileSync(require.resolve('@livekit/track-processors/package.json'), 'utf8'),
		);

		expect(manifest).toMatchObject({
			dependencies: { '@mediapipe/tasks-vision': TASKS_VISION_VERSION },
		});
	});
});
