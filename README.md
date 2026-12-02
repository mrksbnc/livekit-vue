# LiveKit Vue

## Installation

Install the package together with its peer dependencies, Vue and the LiveKit client SDK:

```bash
npm install @mrksbnc/livekit-vue vue livekit-client
```

## Usage

Import the stylesheet once, in your `main.ts` or `main.js` file:

```js
import '@mrksbnc/livekit-vue/styles.css';
```

After this, you can use the components like any other after importing them.

```html
<template>
    <lk-room
        :token="token"
        :server-url="serverUrl"
    />
</template>

<script
    setup
    lang="ts"
>
    import { LkRoom } from '@mrksbnc/livekit-vue';
</script>
```
