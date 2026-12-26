import { fireEvent, render, screen } from '@testing-library/react';

import { AboutPage } from './AboutPage';

const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

const mockAuth = { getSession: jest.fn(), onAuthStateChange: jest.fn() };
jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(() => ({
    auth: mockAuth,
    rpc: jest.fn().mockResolvedValue({ data: null, error: null }),
  })),
}));

describe('AboutPage', () => {
  it('leads someone signed in back to the app', async () => {
    mockAuth.getSession.mockResolvedValue({
      data: { session: { user: { id: 'u', email: 'a@x' } } },
    });
    render(<AboutPage />);

    const [back] = await screen.findAllByRole('button', {
      name: 'กลับเข้าแอป',
    });
    expect(screen.getByText('รู้ทุกบาทที่ใช้ ในที่เดียว')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'เข้าสู่ระบบ' })
    ).not.toBeInTheDocument();

    fireEvent.click(back!);
    expect(mockPush).toHaveBeenCalledWith('/');
  });

  it('leads a visitor to sign up or sign in', async () => {
    mockAuth.getSession.mockResolvedValue({ data: { session: null } });
    render(<AboutPage />);

    fireEvent.click(
      await screen.findByRole('button', { name: 'เริ่มใช้งานฟรี' })
    );
    expect(mockPush).toHaveBeenLastCalledWith('/?auth=signup');

    fireEvent.click(screen.getAllByRole('button', { name: 'เข้าสู่ระบบ' })[0]!);
    expect(mockPush).toHaveBeenLastCalledWith('/?auth=signin');
  });
});
