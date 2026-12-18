import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from './App';
import { AuthProvider, homeFor } from './context/AuthContext';
import * as api from './helper/api_helper';

jest.mock('./helper/api_helper');

const renderAt = (path) =>
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </AuthProvider>
  );

const signedIn = (access) => {
  localStorage.setItem('authToken', 'token');
  api.getMe.mockResolvedValue({
    data: { user: { id: '1', userName: 'Sam', email: 'sam@example.com' }, ...access },
  });
};

beforeEach(() => {
  localStorage.clear();
  jest.resetAllMocks();
  api.listMovies.mockResolvedValue({ data: { results: [] } });
  api.getMyList.mockResolvedValue({ data: { items: [] } });
  api.listPrice.mockResolvedValue({ data: { prices: [] } });
});

describe('homeFor', () => {
  test('sends members to the catalogue', () => {
    expect(homeFor({ isSubscribed: true, subscription: { status: 'active' } })).toBe('/browse');
  });

  test('sends a failed payment to the account page', () => {
    expect(homeFor({ isSubscribed: false, subscription: { status: 'past_due' } })).toBe('/account');
  });

  test('sends everyone else to plan selection', () => {
    expect(homeFor({ isSubscribed: false, subscription: null })).toBe('/signup');
    expect(homeFor({ isSubscribed: false, subscription: { status: 'canceled' } })).toBe('/signup');
  });
});

describe('route guards', () => {
  test('a visitor sees the landing page', () => {
    renderAt('/');
    expect(screen.getByRole('heading', { name: /unlimited movies/i })).toBeInTheDocument();
  });

  test('a visitor opening the catalogue is sent to sign in', async () => {
    renderAt('/browse');
    expect(await screen.findByRole('heading', { name: /sign in/i })).toBeInTheDocument();
  });

  test('a signed-in user without a plan is sent to plan selection', async () => {
    signedIn({ isSubscribed: false, subscription: null });
    renderAt('/browse');
    expect(await screen.findByRole('heading', { name: /choose your plan/i })).toBeInTheDocument();
  });

  test('a member reaches the catalogue', async () => {
    signedIn({ isSubscribed: true, subscription: { status: 'active' } });
    renderAt('/browse');
    expect(await screen.findByRole('navigation', { name: 'Main' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /choose your plan/i })).not.toBeInTheDocument();
  });

  test('a member visiting sign in is sent to the catalogue', async () => {
    signedIn({ isSubscribed: true, subscription: { status: 'active' } });
    renderAt('/login');
    expect(await screen.findByRole('navigation', { name: 'Main' })).toBeInTheDocument();
  });
});
