import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { I18nProvider } from '@/lib/i18n';
import { Pagination } from './Pagination';

describe('Pagination', () => {
  it('displays range info, navigates pages, and changes page size between 10, 20, and 50', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    const onPageSizeChange = vi.fn();

    render(
      <I18nProvider>
        <Pagination
          currentPage={1}
          pageSize={10}
          totalItems={25}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
        />
      </I18nProvider>,
    );

    expect(screen.getByText('1–10')).toBeInTheDocument();
    expect(screen.getByText('25')).toBeInTheDocument();
    expect(screen.getByLabelText('Предыдущая страница')).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Страница 2' }));
    expect(onPageChange).toHaveBeenCalledWith(2);

    await user.click(screen.getByLabelText('Следующая страница'));
    expect(onPageChange).toHaveBeenCalledWith(2);

    const sizeSelect = screen.getByLabelText('На странице:');
    await user.selectOptions(sizeSelect, '20');
    expect(onPageSizeChange).toHaveBeenCalledWith(20);

    await user.selectOptions(sizeSelect, '50');
    expect(onPageSizeChange).toHaveBeenCalledWith(50);
  });
});
