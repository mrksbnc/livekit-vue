import vue from '@vitejs/plugin-vue';
import { fileURLToPath, URL } from 'node:url';
import { defineConfig, type UserConfig } from 'vite';
import dts from 'vite-plugin-dts';
import svgLoader from 'vite-svg-loader';

const entry = fileURLToPath(new URL('./src/index.ts', import.meta.url));

/** Peer dependencies: the consumer always provides these, in every format. */
const peers = ['vue', 'livekit-client'];

/** Globals the UMD build expects on `window` for its peer dependencies. */
const umdGlobals: Record<string, string> = {
  vue: 'Vue',
  'livekit-client': 'LivekitClient',
};

/** Matches a package and its subpaths, such as `rxjs` and `rxjs/operators`. */
function packagePattern(name: string): RegExp {
  return new RegExp(`^${name.replace(/[/\\^$*+?.()|[\]{}]/g, '\\$&')}(/.*)?$`);
}

const shared: UserConfig = {
  plugins: [vue(), svgLoader()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
};

/**
 * `vite build` emits the ES module and CommonJS builds with their types and the stylesheet.
 * Every dependency stays external, so the consumer's bundler dedupes Vue and the SDK.
 *
 * `vite build --mode umd` emits a single UMD file for `<script>` use. It bundles every
 * dependency except the peers, which it reads from the globals in `umdGlobals`.
 */
export default defineConfig(({ command, mode }): UserConfig => {
  if (mode === 'umd') {
    return {
      ...shared,
      build: {
        emptyOutDir: false,
        target: 'es2022',
        sourcemap: true,
        lib: {
          entry,
          name: 'LivekitVue',
          formats: ['umd'],
          fileName: () => 'livekit-vue.umd.js',
          cssFileName: 'styles',
        },
        rollupOptions: {
          external: peers.map(packagePattern),
          output: { globals: umdGlobals, exports: 'named' },
        },
      },
    };
  }

  return {
    ...shared,
    plugins: [
      ...(shared.plugins ?? []),
      // Vitest loads this config too; it needs no declarations.
      ...(command === 'build'
        ? [dts({ tsconfigPath: './tsconfig.app.json', entryRoot: 'src' })]
        : []),
    ],
    build: {
      target: 'es2022',
      sourcemap: true,
      lib: {
        entry,
        formats: ['es', 'cjs'],
        fileName: (format) => (format === 'es' ? 'livekit-vue.js' : 'livekit-vue.cjs'),
        cssFileName: 'styles',
      },
      rollupOptions: {
        external: [
          ...peers,
          'rxjs',
          '@livekit/components-core',
          '@livekit/protocol',
          '@vueuse/core',
        ].map(packagePattern),
        output: { exports: 'named' },
      },
    },
  };
});
