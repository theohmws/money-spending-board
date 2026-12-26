import { fireEvent, render, screen } from '@testing-library/react';

import Index from './page';

const mockSession = {
  user: { email: 'demo@example.com', id: 'user-1' },
};

const mockAuth = {
  getSession: jest.fn().mockResolvedValue({ data: { session: null } }),
  onAuthStateChange: jest.fn().mockReturnValue({
    data: { subscription: { unsubscribe: jest.fn() } },
  }),
  signInWithPassword: jest
    .fn()
    .mockResolvedValue({ data: { session: mockSession }, error: null }),
  signUp: jest
    .fn()
    .mockResolvedValue({ data: { session: mockSession }, error: null }),
  signOut: jest.fn().mockResolvedValue({ error: null }),
};

const mockFrom = jest.fn((table: string) => {
  if (table === 'board_settings') {
    return {
      select: jest.fn(() => ({
        maybeSingle: jest.fn().mockResolvedValue({ data: null, error: null }),
      })),
      upsert: jest.fn().mockResolvedValue({ error: null }),
    };
  }
  return {
    select: jest.fn(() =>
      Object.assign(Promise.resolve({ data: [], error: null }), {
        // Awaitable for single-order queries (api_tokens); chainable for the
        // paged transactions query (.order().order().range()).
        order: jest.fn(() =>
          Object.assign(Promise.resolve({ data: [], error: null }), {
            order: jest.fn(() => ({
              range: jest.fn().mockResolvedValue({ data: [], error: null }),
            })),
          })
        ),
      })
    ),
    insert: jest.fn(() => ({
      select: jest.fn().mockResolvedValue({ data: [], error: null }),
    })),
    delete: jest.fn(() => ({
      eq: jest.fn().mockResolvedValue({ error: null }),
    })),
  };
});

const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(() => ({ auth: mockAuth, from: mockFrom })),
}));

describe('Index page', () => {
  beforeEach(() => {
    localStorage.clear();
    window.history.replaceState(null, '', '/');
    jest.clearAllMocks();
    mockAuth.getSession.mockResolvedValue({ data: { session: null } });
  });

  describe('Render method', () => {
    it('should show the sign-in screen once booting settles', async () => {
      render(<Index />);

      fireEvent.click(
        (await screen.findAllByRole('button', { name: 'เข้าสู่ระบบ' }))[0]!
      );

      expect(await screen.findByLabelText('อีเมล')).toBeInTheDocument();
      expect(screen.getByLabelText('รหัสผ่าน')).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'เข้าสู่ระบบ' })
      ).toBeInTheDocument();
    });

    it('should show the landing page with features before login', async () => {
      render(<Index />);

      expect(
        await screen.findByText('รู้ทุกบาทที่ใช้ ในที่เดียว')
      ).toBeInTheDocument();
      expect(screen.getByText('แบ่งงบ 50/30/20')).toBeInTheDocument();
      expect(screen.getByText('รองรับเฉพาะ KTC')).toBeInTheDocument();
      expect(
        screen.getByText('รองรับ K PLUS, BBL และ TTB')
      ).toBeInTheDocument();
      expect(screen.queryByLabelText('อีเมล')).not.toBeInTheDocument();
    });

    it('should open the form that a button on /about asked for', async () => {
      window.history.replaceState(null, '', '/?auth=signup');
      render(<Index />);

      expect(await screen.findByLabelText('อีเมล')).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: 'สมัครสมาชิก' })
      ).toBeInTheDocument();
    });

    it('should open /about from the profile page', async () => {
      mockAuth.getSession.mockResolvedValue({ data: { session: mockSession } });
      render(<Index />);

      fireEvent.click(await screen.findByRole('button', { name: 'โปรไฟล์' }));
      fireEvent.click(
        await screen.findByRole('button', { name: /เกี่ยวกับแอป/ })
      );

      expect(mockPush).toHaveBeenCalledWith('/about/');
    });

    it('should return to the landing page after signing out', async () => {
      render(<Index />);

      fireEvent.click(
        (await screen.findAllByRole('button', { name: 'เข้าสู่ระบบ' }))[0]!
      );
      fireEvent.change(await screen.findByLabelText('อีเมล'), {
        target: { value: 'demo@example.com' },
      });
      fireEvent.change(screen.getByLabelText('รหัสผ่าน'), {
        target: { value: 'password123' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'เข้าสู่ระบบ' }));
      expect(await screen.findByText('กิจกรรมล่าสุด')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: 'โปรไฟล์' }));
      fireEvent.click(
        await screen.findByRole('button', { name: 'ออกจากระบบ' })
      );

      expect(
        await screen.findByText('รู้ทุกบาทที่ใช้ ในที่เดียว')
      ).toBeInTheDocument();
      expect(localStorage.getItem('msb_has_logged_in')).toBeNull();
    });

    it('should skip the landing page for users who have logged in before', async () => {
      localStorage.setItem('msb_has_logged_in', '1');
      render(<Index />);

      expect(await screen.findByLabelText('อีเมล')).toBeInTheDocument();
      expect(
        screen.queryByText('รู้ทุกบาทที่ใช้ ในที่เดียว')
      ).not.toBeInTheDocument();
    });

    it('should sign in against the configured Supabase project and show the dashboard', async () => {
      render(<Index />);

      fireEvent.click(
        (await screen.findAllByRole('button', { name: 'เข้าสู่ระบบ' }))[0]!
      );
      fireEvent.change(await screen.findByLabelText('อีเมล'), {
        target: { value: 'demo@example.com' },
      });
      fireEvent.change(screen.getByLabelText('รหัสผ่าน'), {
        target: { value: 'password123' },
      });
      fireEvent.click(screen.getByRole('button', { name: 'เข้าสู่ระบบ' }));

      expect(await screen.findByText('กิจกรรมล่าสุด')).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: /เพิ่มรายการ/ })
      ).toBeInTheDocument();
      expect(mockAuth.signInWithPassword).toHaveBeenCalledWith({
        email: 'demo@example.com',
        password: 'password123',
      });

      fireEvent.click(screen.getByRole('button', { name: 'โปรไฟล์' }));
      fireEvent.click(await screen.findByRole('tab', { name: 'English' }));
      fireEvent.click(screen.getByRole('button', { name: 'Overview' }));

      expect(screen.getByText('Recent activity')).toBeInTheDocument();
    });
  });

  describe('when Supabase env vars are missing', () => {
    const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const originalKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    afterEach(() => {
      process.env.NEXT_PUBLIC_SUPABASE_URL = originalUrl;
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = originalKey;
    });

    it('shows a config-missing message instead of the sign-in screen', async () => {
      delete process.env.NEXT_PUBLIC_SUPABASE_URL;
      delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

      render(<Index />);

      expect(
        await screen.findByText(/NEXT_PUBLIC_SUPABASE_URL/)
      ).toBeInTheDocument();
      expect(screen.queryByLabelText('อีเมล')).not.toBeInTheDocument();
    });
  });
});
