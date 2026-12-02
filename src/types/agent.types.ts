/** The states an agent reports through its `lk.agent.state` attribute. */
export type AgentSdkState = 'initializing' | 'idle' | 'listening' | 'thinking' | 'speaking';

/**
 * The state of an agent as the client sees it: the states the agent reports, plus the states
 * of the connection to it.
 */
export type AgentState =
	| 'disconnected'
	| 'connecting'
	| 'pre-connect-buffering'
	| 'failed'
	| AgentSdkState;
