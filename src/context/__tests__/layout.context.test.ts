import { createLayoutContext } from '@/context/layout.context';
import { Participant, Track } from 'livekit-client';
import { describe, expect, it } from 'vitest';

describe('createLayoutContext', () => {
  it('creates its own pin and widget state without a provider', () => {
    const layout = createLayoutContext();
    const trackReference = {
      participant: new Participant('sid', 'identity'),
      source: Track.Source.Camera,
    };

    layout.pin.dispatch({ msg: 'set_pin', trackReference });
    expect(layout.pin.state.value).toEqual([trackReference]);

    layout.widget.dispatch({ msg: 'toggle_settings' });
    expect(layout.widget.state.value.showSettings).toBe(true);
  });

  it('gives every call independent state', () => {
    const first = createLayoutContext();
    const second = createLayoutContext();

    first.widget.dispatch({ msg: 'show_chat' });
    expect(second.widget.state.value.showChat).toBe(false);
  });
});
