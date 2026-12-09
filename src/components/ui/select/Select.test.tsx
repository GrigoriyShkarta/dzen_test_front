import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Select } from './Select';

const options = [
  { value: 'all', label: 'Все типы' },
  { value: 'Monitors', label: 'Monitors' },
  { value: 'Keyboards', label: 'Keyboards' },
];

describe('Select', () => {
  it('opens custom listbox, selects an option, and fires onChange', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(
      <Select
        id="type-select"
        label="Тип:"
        options={options}
        value="all"
        onChange={handleChange}
      />,
    );

    const trigger = screen.getByRole('button', { name: 'Тип: Все типы' });
    await user.click(trigger);

    const listbox = screen.getByRole('listbox', { name: 'Тип:' });
    expect(listbox).toBeInTheDocument();

    const monitorsOption = within(listbox).getByRole('option', {
      name: 'Monitors',
    });
    await user.pointer({ keys: '[MouseLeft>]', target: monitorsOption });

    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('supports keyboard navigation and selection', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();

    render(
      <Select
        id="type-select-kbd"
        label="Тип:"
        options={options}
        defaultValue="all"
        onChange={handleChange}
      />,
    );

    const trigger = screen.getByRole('button', { name: 'Тип: Все типы' });
    trigger.focus();

    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');

    expect(handleChange).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole('button', { name: 'Тип: Monitors' }),
    ).toBeInTheDocument();
  });
});
