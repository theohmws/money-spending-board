import { fireEvent, render, screen } from '@testing-library/react';

import { Avatar } from './avatar';

const photoUrl = 'https://example.com/me.png';
const queryPhoto = () => screen.queryByAltText('');

describe('Avatar', () => {
  it('shows only the initial without a photo', () => {
    render(<Avatar color="#000" initial="A" />);

    expect(screen.getByText('A')).toBeInTheDocument();
    expect(queryPhoto()).not.toBeInTheDocument();
  });

  it('falls back to the initial when the photo fails to load', () => {
    render(<Avatar color="#000" initial="A" photoUrl={photoUrl} />);
    expect(queryPhoto()).toHaveAttribute('src', photoUrl);

    fireEvent.error(queryPhoto()!);

    expect(queryPhoto()).not.toBeInTheDocument();
    expect(screen.getByText('A')).toBeInTheDocument();
  });
});
