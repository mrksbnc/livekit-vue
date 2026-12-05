import {
	RpcError,
	serializers,
	type PerformRpcParams,
	type RpcInvocationData,
	type Serializer,
} from 'livekit-client';
import { getCurrentScope, onScopeDispose } from 'vue';

import { useEnsureSession } from '#/context/session.context.ts';

import type { UseSession } from './useSession.ts';

export type RpcHandler<Input, Output> = (
	payload: Input,
	data: RpcInvocationData,
) => Promise<Output>;

export interface RpcCallParams<Payload> extends Omit<PerformRpcParams, 'payload'> {
	readonly payload: Payload;
}

export interface UseRpcProps<Input = unknown, Output = unknown> {
	readonly session?: UseSession;
	readonly method?: string;
	readonly handler?: RpcHandler<Input, Output>;
	readonly fromIdentity?: string;
	readonly serializer?: Serializer<Input, Output>;
}

export interface UseRpc {
	readonly perform: (params: PerformRpcParams) => Promise<string>;
	readonly performWith: <Response, Payload>(
		params: RpcCallParams<Payload>,
		serializer: Serializer<Response, Payload>,
	) => Promise<Response>;
}

function errorMessage(error: unknown): string {
	return error instanceof Error ? error.message : String(error);
}

function applicationError(message: string, error: unknown): RpcError {
	return RpcError.builtIn('APPLICATION_ERROR', `${message}: ${errorMessage(error)}`);
}

export function useRpc<Input = unknown, Output = unknown>(
	props: UseRpcProps<Input, Output> = {},
): UseRpc {
	const { room } = useEnsureSession(props.session).value;

	async function handle(data: RpcInvocationData): Promise<string> {
		if (props.fromIdentity !== undefined && data.callerIdentity !== props.fromIdentity) {
			throw RpcError.builtIn(
				'UNSUPPORTED_METHOD',
				`Method not available for caller ${data.callerIdentity}`,
			);
		}

		const serializer = props.serializer ?? serializers.json<Input, Output>();
		let payload: Input;

		try {
			payload = serializer.parse(data.payload);
		} catch (error) {
			throw applicationError('Failed to parse RPC payload', error);
		}

		if (props.handler === undefined) {
			throw RpcError.builtIn('UNSUPPORTED_METHOD');
		}

		const result = await props.handler(payload, data);

		try {
			return serializer.serialize(result);
		} catch (error) {
			throw applicationError('Failed to serialize RPC response', error);
		}
	}

	function perform(params: PerformRpcParams): Promise<string> {
		return room.localParticipant.performRpc(params);
	}

	async function performWith<Response, Payload>(
		params: RpcCallParams<Payload>,
		serializer: Serializer<Response, Payload>,
	): Promise<Response> {
		let payload: string;

		try {
			payload = serializer.serialize(params.payload);
		} catch (error) {
			throw applicationError('Failed to serialize RPC payload', error);
		}

		const response = await room.localParticipant.performRpc({
			destinationIdentity: params.destinationIdentity,
			method: params.method,
			payload,
			responseTimeout: params.responseTimeout,
		});

		try {
			return serializer.parse(response);
		} catch (error) {
			throw applicationError('Failed to parse RPC response', error);
		}
	}

	const method = props.method;

	if (method !== undefined && props.handler !== undefined) {
		room.registerRpcMethod(method, handle);

		if (getCurrentScope() !== undefined) {
			onScopeDispose(() => {
				room.unregisterRpcMethod(method);
			});
		}
	}

	const rpc: UseRpc = {
		perform,
		performWith,
	};

	return rpc;
}
