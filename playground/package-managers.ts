export const PACKAGE_MANAGER = {
	PNPM: 'pnpm',
	NPM: 'npm',
	YARN: 'yarn',
	BUN: 'bun',
} as const;

export type PackageManager = (typeof PACKAGE_MANAGER)[keyof typeof PACKAGE_MANAGER];

export interface PackageManagerInfo {
	readonly id: PackageManager;
	readonly addCommand: string;
}

export const PACKAGE_MANAGERS: readonly PackageManagerInfo[] = [
	{ id: PACKAGE_MANAGER.PNPM, addCommand: 'pnpm add' },
	{ id: PACKAGE_MANAGER.NPM, addCommand: 'npm install' },
	{ id: PACKAGE_MANAGER.YARN, addCommand: 'yarn add' },
	{ id: PACKAGE_MANAGER.BUN, addCommand: 'bun add' },
];

export function isPackageManager(value: unknown): value is PackageManager {
	return PACKAGE_MANAGERS.some((manager) => manager.id === value);
}

export function installCommand(manager: PackageManager, packages: string): string {
	const info = PACKAGE_MANAGERS.find((candidate) => candidate.id === manager);

	return `${info?.addCommand ?? 'pnpm add'} ${packages}`;
}
