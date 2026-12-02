import { describe, expect, it, vi } from 'vitest';
import { startCamera, type Detector } from './adapter';
import { CameraError, classifyCameraError, FAILURE_MESSAGES } from './errors';

const named = (name: string) => Object.assign(new Error(name), { name });
const options = { video: {} as HTMLVideoElement, onSignal: () => {} };

const failure = async (p: Promise<unknown>) => {
  try {
    await p;
  } catch (e) {
    return e instanceof CameraError ? e.kind : 'other';
  }
  return 'none';
};

describe('startCamera failures (R2)', () => {
  it('reports unsupported when mediaDevices is missing', async () => {
    expect(await failure(startCamera(options, { mediaDevices: undefined }))).toBe('unsupported');
  });

  it('reports unsupported when getUserMedia is not a function', async () => {
    const deps = { mediaDevices: {} as MediaDevices };
    expect(await failure(startCamera(options, deps))).toBe('unsupported');
  });

  it('reports denied for NotAllowedError', async () => {
    const getUserMedia = vi.fn().mockRejectedValue(named('NotAllowedError'));
    expect(await failure(startCamera(options, { mediaDevices: { getUserMedia } }))).toBe('denied');
    expect(getUserMedia).toHaveBeenCalledTimes(1);
  });

  it('reports no-device for NotFoundError', async () => {
    const getUserMedia = vi.fn().mockRejectedValue(named('NotFoundError'));
    expect(await failure(startCamera(options, { mediaDevices: { getUserMedia } }))).toBe('no-device');
  });

  it('stops every track when the detector fails to load', async () => {
    const stop = vi.fn();
    const stream = { getTracks: () => [{ stop }, { stop }] } as unknown as MediaStream;
    const deps = {
      mediaDevices: { getUserMedia: vi.fn().mockResolvedValue(stream) },
      loadDetector: (): Promise<Detector> => Promise.reject(new Error('chunk failed')),
    };
    expect(await failure(startCamera(options, deps))).toBe('error');
    expect(stop).toHaveBeenCalledTimes(2);
  });

  it('fails and stops tracks, without scheduling frames, when the canvas has no 2d context', async () => {
    const stop = vi.fn();
    const stream = { getTracks: () => [{ stop }] } as unknown as MediaStream;
    const video = { play: vi.fn().mockResolvedValue(undefined), srcObject: null } as unknown as HTMLVideoElement;
    const raf = vi.fn();
    vi.stubGlobal('requestAnimationFrame', raf);
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
    try {
      const deps = {
        mediaDevices: { getUserMedia: vi.fn().mockResolvedValue(stream) },
        loadDetector: async (): Promise<Detector> => ({ detect: () => [] }),
      };
      expect(await failure(startCamera({ video, onSignal: () => {} }, deps))).toBe('error');
      expect(stop).toHaveBeenCalledTimes(1);
      expect(raf).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  describe('abort during start stops the camera (privacy)', () => {
    const makeStream = () => {
      const stop = vi.fn();
      return { stop, stream: { getTracks: () => [{ stop }, { stop }] } as unknown as MediaStream };
    };
    const makeVideo = (play: () => Promise<void>) => ({ play, srcObject: null }) as unknown as HTMLVideoElement;

    it('stops tracks when aborted while the detector is still loading', async () => {
      const { stop, stream } = makeStream();
      const controller = new AbortController();
      let release!: (d: Detector) => void;
      const loadDetector = () => new Promise<Detector>((resolve) => (release = resolve));
      const deps = { mediaDevices: { getUserMedia: vi.fn().mockResolvedValue(stream) }, loadDetector };
      const started = startCamera({ video: makeVideo(async () => {}), onSignal: () => {}, signal: controller.signal }, deps);
      await vi.waitFor(() => expect(release).toBeTypeOf('function'));
      controller.abort();
      expect(stop).toHaveBeenCalledTimes(2);
      release({ detect: () => [] });
      expect(await failure(started)).toBe('error');
      expect(stop.mock.calls.length).toBeGreaterThanOrEqual(2);
    });

    it('stops tracks when aborted while video.play() is pending', async () => {
      const { stop, stream } = makeStream();
      const controller = new AbortController();
      let resolvePlay!: () => void;
      const play = () => new Promise<void>((resolve) => (resolvePlay = resolve));
      const deps = {
        mediaDevices: { getUserMedia: vi.fn().mockResolvedValue(stream) },
        loadDetector: async (): Promise<Detector> => ({ detect: () => [] }),
      };
      const started = startCamera({ video: makeVideo(play), onSignal: () => {}, signal: controller.signal }, deps);
      await vi.waitFor(() => expect(resolvePlay).toBeTypeOf('function'));
      controller.abort();
      expect(stop).toHaveBeenCalledTimes(2);
      resolvePlay();
      expect(await failure(started)).toBe('error');
    });

    it('stops tracks when aborted while getUserMedia is pending', async () => {
      const { stop, stream } = makeStream();
      const controller = new AbortController();
      let grant!: (s: MediaStream) => void;
      const getUserMedia = vi.fn(() => new Promise<MediaStream>((resolve) => (grant = resolve)));
      const started = startCamera({ video: makeVideo(async () => {}), onSignal: () => {}, signal: controller.signal }, { mediaDevices: { getUserMedia } });
      controller.abort();
      grant(stream);
      expect(await failure(started)).toBe('error');
      expect(stop).toHaveBeenCalledTimes(2);
    });
  });

  it('each failure kind has a distinct message', () => {
    const msgs = Object.values(FAILURE_MESSAGES);
    expect(new Set(msgs).size).toBe(msgs.length);
  });

  it('classifies browser error names', () => {
    expect(classifyCameraError(named('NotAllowedError'))).toBe('denied');
    expect(classifyCameraError(named('SecurityError'))).toBe('denied');
    expect(classifyCameraError(named('NotFoundError'))).toBe('no-device');
    expect(classifyCameraError(named('NotReadableError'))).toBe('error');
    expect(classifyCameraError(null)).toBe('error');
  });
});
