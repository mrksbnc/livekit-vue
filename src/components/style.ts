import { computed, type ComputedRef } from 'vue';

/** The sizes every component takes. Each sets the size tokens through `data-lk-size`. */
export type LkSize = 'sm' | 'md' | 'lg';

/** Props every styled component accepts. */
export type LkStyleProps = {
  /** Sets the size tokens of the component and everything inside it. Inherits when unset. */
  size?: LkSize;
  /** Leaves out the `lk-*` classes, so the component renders without the library styles. */
  unstyled?: boolean;
};

export type LkStyleAttrs = {
  class: string[];
  'data-lk-size': LkSize | undefined;
};

/**
 * Returns the class list and size attribute for a component root. `classes` are left out when
 * `unstyled` is set; any class the consumer passes still applies through attribute fallthrough.
 */
export function useStyleAttrs(
  props: LkStyleProps,
  classes: () => (string | false | undefined)[],
): ComputedRef<LkStyleAttrs> {
  return computed<LkStyleAttrs>(() => ({
    class: props.unstyled ? [] : classes().filter((c): c is string => !!c),
    'data-lk-size': props.size,
  }));
}
