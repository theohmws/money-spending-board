import { act, fireEvent, render, screen } from '@testing-library/react';

import {
  canRegisterServiceWorker,
  ServiceWorkerRegistration,
} from './ServiceWorkerRegistration';

describe('canRegisterServiceWorker', () => {
  afterEach(() => {
    // @ts-expect-error -- test-only cleanup of a jsdom-defined property
    delete navigator.serviceWorker;
  });

  it('is false outside production', () => {
    jest.replaceProperty(process.env, 'NODE_ENV', 'development');

    expect(canRegisterServiceWorker()).toBe(false);
  });

  it('is true in production when the browser supports service workers', () => {
    jest.replaceProperty(process.env, 'NODE_ENV', 'production');
    Object.defineProperty(navigator, 'serviceWorker', {
      value: {},
      configurable: true,
    });

    expect(canRegisterServiceWorker()).toBe(true);
  });
});

describe('ServiceWorkerRegistration', () => {
  const register = jest.fn().mockResolvedValue(undefined);
  let controllerChangeListeners: (() => void)[];
  let mockServiceWorker: any;

  beforeEach(() => {
    controllerChangeListeners = [];
    mockServiceWorker = {
      register,
      controller: null,
      addEventListener: jest.fn((type: string, cb: () => void) => {
        if (type === 'controllerchange') controllerChangeListeners.push(cb);
      }),
      removeEventListener: jest.fn(),
    };
    Object.defineProperty(navigator, 'serviceWorker', {
      value: mockServiceWorker,
      configurable: true,
    });
  });

  afterEach(() => {
    // Not deleting navigator.serviceWorker here: testing-library's implicit
    // unmount-on-cleanup (which runs after this hook) calls this
    // component's effect cleanup, which reads navigator.serviceWorker —
    // deleting it first would make that crash. beforeEach redefines it
    // fresh before every test regardless.
    register.mockClear();
  });

  const fireControllerChange = () => {
    act(() => {
      controllerChangeListeners.forEach((cb) => cb());
    });
  };

  it('renders nothing', () => {
    const { container } = render(<ServiceWorkerRegistration />);

    expect(container).toBeEmptyDOMElement();
  });

  it('registers /sw.js in production', () => {
    jest.replaceProperty(process.env, 'NODE_ENV', 'production');

    render(<ServiceWorkerRegistration />);

    expect(register).toHaveBeenCalledWith('/sw.js');
  });

  it('does not register outside production', () => {
    jest.replaceProperty(process.env, 'NODE_ENV', 'development');

    render(<ServiceWorkerRegistration />);

    expect(register).not.toHaveBeenCalled();
  });

  it('shows the update bar when another version is live', async () => {
    jest.replaceProperty(process.env, 'NODE_ENV', 'production');
    global.fetch = jest
      .fn()
      .mockResolvedValue({ ok: true, json: async () => ({ version: 'new' }) });

    render(<ServiceWorkerRegistration />);

    expect(await screen.findByText(/มีเวอร์ชันใหม่/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'อัปเดต' })).toBeInTheDocument();
  });

  it('stays silent when only the service worker changes', () => {
    jest.replaceProperty(process.env, 'NODE_ENV', 'production');
    global.fetch = jest.fn().mockRejectedValue(new Error('offline'));
    mockServiceWorker.controller = {};

    const { container } = render(<ServiceWorkerRegistration />);
    fireControllerChange();

    expect(container).toBeEmptyDOMElement();
  });

  describe('icon notice', () => {
    beforeEach(() => {
      jest.replaceProperty(process.env, 'NODE_ENV', 'production');
      localStorage.removeItem('msb_icon_seen');
      global.fetch = jest.fn().mockRejectedValue(new Error('offline'));
    });

    it('stays silent on the first load and records the icon version', () => {
      render(<ServiceWorkerRegistration />);

      expect(screen.queryByText(/ไอคอนแอป/)).not.toBeInTheDocument();
      // CURRENT_ICON_VERSION is '' under jest (no next.config env).
      expect(localStorage.getItem('msb_icon_seen')).toBe('');
    });

    it('shows once when the icon version changed since the last load', () => {
      localStorage.setItem('msb_icon_seen', 'old');

      const { unmount } = render(<ServiceWorkerRegistration />);

      expect(screen.getByText(/ไอคอนแอป/)).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /ปิด/ }));
      expect(screen.queryByText(/ไอคอนแอป/)).not.toBeInTheDocument();

      unmount();
      render(<ServiceWorkerRegistration />);
      expect(screen.queryByText(/ไอคอนแอป/)).not.toBeInTheDocument();
    });
  });
});
