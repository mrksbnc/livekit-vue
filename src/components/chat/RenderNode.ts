import { defineComponent, type PropType, type VNodeChild } from 'vue';

/** Renders a value a formatter returned: text, a node, or a list of them. */
export default defineComponent({
  name: 'LkRenderNode',
  props: {
    node: { type: [String, Number, Object, Array] as PropType<VNodeChild>, default: undefined },
  },
  setup(props) {
    return () => props.node;
  },
});
