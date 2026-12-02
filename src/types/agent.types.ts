export type AgentSdkState = 'initializing' | 'idle' | 'listening' | 'thinking' | 'speaking';

export type AgentState =
	| 'disconnected'
	| 'connecting'
	| 'pre-connect-buffering'
	| 'failed'
	| AgentSdkState;
