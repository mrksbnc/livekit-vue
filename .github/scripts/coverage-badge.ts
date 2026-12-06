import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { argv } from 'node:process';

/** The JSON that a shields.io endpoint badge reads. */
interface Badge {
	readonly schemaVersion: 1;
	readonly label: string;
	readonly message: string;
	readonly color: string;
}

/** The lowest percentage of each color, from the best color down. */
const COLORS: readonly (readonly [number, string])[] = [
	[95, 'brightgreen'],
	[90, 'green'],
	[80, 'yellowgreen'],
	[70, 'yellow'],
	[60, 'orange'],
];

function property(value: unknown, key: string): unknown {
	if (typeof value !== 'object' || value === null) {
		return undefined;
	}

	const found: unknown = Reflect.get(value, key);

	return found;
}

/** The badge never shows more coverage than the tests have, so the percentage is cut, not rounded. */
function coverageBadge(percent: number): Badge {
	const shown = Math.floor(percent * 10) / 10;
	const color = COLORS.find(([lowest]) => shown >= lowest)?.[1] ?? 'red';

	return { schemaVersion: 1, label: 'coverage', message: `${shown.toFixed(1)}%`, color };
}

/** Writes the badge of the covered lines in a `coverage-summary.json` of Vitest. */
async function writeCoverageBadge(summaryPath: string, badgePath: string): Promise<void> {
	const summary: unknown = JSON.parse(await readFile(summaryPath, 'utf8'));
	const percent = property(property(property(summary, 'total'), 'lines'), 'pct');

	if (typeof percent !== 'number' || !Number.isFinite(percent)) {
		throw new TypeError(`${summaryPath} has no percentage of covered lines`);
	}

	await mkdir(dirname(badgePath), { recursive: true });
	await writeFile(badgePath, `${JSON.stringify(coverageBadge(percent), null, 2)}\n`);
}

const summaryPath = argv.at(2);
const badgePath = argv.at(3);

if (summaryPath === undefined || badgePath === undefined) {
	throw new TypeError('usage: coverage-badge.ts <coverage-summary.json> <badge.json>');
}

await writeCoverageBadge(summaryPath, badgePath);
