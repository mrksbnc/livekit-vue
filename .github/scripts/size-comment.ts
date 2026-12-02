import { readFile } from 'node:fs/promises';

export interface SizeResult {
	readonly name: string;
	readonly passed: boolean;
	readonly size: number;
	readonly sizeLimit?: number;
}

export interface IssueComment {
	readonly id: number;
	readonly body?: string | null;
}

export interface IssueParams {
	readonly owner: string;
	readonly repo: string;
	readonly issue_number: number;
}

export interface ListCommentsParams extends IssueParams {
	readonly per_page: number;
}

export interface CreateCommentParams extends IssueParams {
	readonly body: string;
}

export interface UpdateCommentParams {
	readonly owner: string;
	readonly repo: string;
	readonly comment_id: number;
	readonly body: string;
}

export interface CommentsClient {
	readonly paginate: (route: unknown, params: ListCommentsParams) => Promise<IssueComment[]>;
	readonly rest: {
		readonly issues: {
			readonly listComments: unknown;
			readonly createComment: (params: CreateCommentParams) => Promise<unknown>;
			readonly updateComment: (params: UpdateCommentParams) => Promise<unknown>;
		};
	};
}

export interface PullRequestContext {
	readonly repo: { readonly owner: string; readonly repo: string };
	readonly issue: { readonly number: number };
}

export interface PostSizeCommentProps {
	readonly github: CommentsClient;
	readonly context: PullRequestContext;
	readonly headPath: string;
	readonly basePath: string;
}

const MARKER = '<!-- size-limit -->';

function isSizeResult(value: unknown): value is SizeResult {
	return (
		typeof value === 'object' &&
		value !== null &&
		'name' in value &&
		typeof value.name === 'string' &&
		'passed' in value &&
		typeof value.passed === 'boolean' &&
		'size' in value &&
		typeof value.size === 'number'
	);
}

async function readResults(path: string): Promise<SizeResult[]> {
	try {
		const parsed: unknown = JSON.parse(await readFile(path, 'utf8'));

		return Array.isArray(parsed) ? parsed.filter(isSizeResult) : [];
	} catch {
		return [];
	}
}

function formatBytes(bytes: number): string {
	if (Math.abs(bytes) < 1000) {
		return `${bytes} B`;
	}

	return `${(bytes / 1000).toFixed(2)} kB`;
}

function formatChange(size: number, baseSize: number | undefined): string {
	if (baseSize === undefined) {
		return 'new';
	}

	const difference = size - baseSize;

	if (difference === 0) {
		return 'no change';
	}

	const sign = difference > 0 ? '+' : '-';
	const percent =
		baseSize > 0 ? ` (${sign}${((Math.abs(difference) / baseSize) * 100).toFixed(1)}%)` : '';

	return `${sign}${formatBytes(Math.abs(difference))}${percent}`;
}

function formatRow(entry: SizeResult, baseSizes: Map<string, number>): string {
	const status = entry.passed ? '✅' : '❌';
	const limit = entry.sizeLimit === undefined ? '-' : formatBytes(entry.sizeLimit);
	const change = formatChange(entry.size, baseSizes.get(entry.name));

	return `| ${status} ${entry.name} | ${formatBytes(entry.size)} | ${change} | ${limit} |`;
}

function formatBody(head: SizeResult[], base: SizeResult[]): string {
	const baseSizes = new Map(base.map((entry) => [entry.name, entry.size]));
	const comparison =
		base.length > 0
			? 'compared with the base branch'
			: 'the base branch could not be measured, so there is no comparison';
	const lines = [
		MARKER,
		'## Bundle size',
		'',
		`Brotli-compressed sizes from size-limit, ${comparison}.`,
		'',
	];

	if (head.length === 0) {
		return [...lines, 'size-limit produced no results. See the job log.'].join('\n');
	}

	return [
		...lines,
		'| Entry | Size | Change | Limit |',
		'| --- | ---: | ---: | ---: |',
		...head.map((entry) => formatRow(entry, baseSizes)),
	].join('\n');
}

export async function postSizeComment(props: PostSizeCommentProps): Promise<void> {
	const { github, context } = props;
	const body = formatBody(await readResults(props.headPath), await readResults(props.basePath));
	const { owner, repo } = context.repo;
	const issueNumber = context.issue.number;
	const comments = await github.paginate(github.rest.issues.listComments, {
		owner,
		repo,
		issue_number: issueNumber,
		per_page: 100,
	});
	const existing = comments.find((comment) => comment.body?.startsWith(MARKER) === true);

	if (existing !== undefined) {
		await github.rest.issues.updateComment({ owner, repo, comment_id: existing.id, body });

		return;
	}

	await github.rest.issues.createComment({ owner, repo, issue_number: issueNumber, body });
}
