import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import ContentPage from '../pages/ContentPage.jsx';

const service = vi.hoisted(() => ({
  list: vi.fn(async () => [{ id: '1', title: 'About', body: '', status: 'draft' }]),
  remove: vi.fn(async () => null),
}));
vi.mock('../services/pagesService.js', () => ({ createPagesService: () => service }));

describe('ContentPage', () => {
  it('deletes only after confirmation', async () => {
    render(<ContentPage />);
    fireEvent.click(await screen.findByRole('button', { name: /About/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(service.remove).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm delete' }));
    await vi.waitFor(() => expect(service.remove).toHaveBeenCalledWith('1'));
  });
});
