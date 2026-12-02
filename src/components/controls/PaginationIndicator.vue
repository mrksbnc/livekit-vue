<script setup lang="ts">
import { useStyleAttrs, type LkStyleProps } from '@/components/style';

export type PaginationIndicatorProps = LkStyleProps & {
  totalPageCount: number;
  /** The current page, counted from 1. */
  currentPage: number;
};

const props = defineProps<PaginationIndicatorProps>();

const styleAttrs = useStyleAttrs(props, () => ['lk-pagination-indicator']);
</script>

<template>
  <div v-bind="styleAttrs">
    <span
      v-for="page in totalPageCount"
      :key="page"
      :data-lk-active="page === currentPage ? true : undefined"
    />
  </div>
</template>
