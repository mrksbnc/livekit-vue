import type { VNodeChild } from 'vue';

export interface RenderNodeProps {
	readonly node?: VNodeChild;
}

export function RenderNode(props: RenderNodeProps): VNodeChild {
	return props.node;
}

RenderNode.props = ['node'];
