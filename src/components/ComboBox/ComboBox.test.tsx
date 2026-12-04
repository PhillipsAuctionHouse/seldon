import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ComboBox, { type ComboBoxProps } from './ComboBox';
import { ComboBoxOption } from './types';

describe('ComboBox', () => {
  const mockOptions = [
    { value: 'apple', label: 'Apple' },
    { value: 'banana', label: 'Banana' },
    { value: 'cherry', label: 'Cherry', filterTerms: ['fruit', 'red'] },
    { value: 'date', label: 'Date' },
    { value: 'elderberry', label: 'Elderberry', displayValue: 'Purple Elderberry' },
  ];

  const defaultProps = {
    id: 'fruit-selector',
    labelText: 'Select a fruit',
    options: mockOptions,
    placeholder: 'Choose a fruit',
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders with default props', () => {
    render(<ComboBox {...defaultProps} />);

    expect(screen.getByTestId('fruit-selector-label')).toHaveTextContent('Select a fruit');
    expect(screen.getByTestId('fruit-selector-input')).toBeInTheDocument();
    expect(screen.getByTestId('fruit-selector-dropdown')).toBeInTheDocument();
  });

  it('opens dropdown when clicking the dropdown button', async () => {
    render(<ComboBox {...defaultProps} />);

    const dropdownButton = screen.getByTestId('fruit-selector-dropdown');
    await userEvent.click(dropdownButton);

    await waitFor(() => {
      expect(screen.getByText('Apple')).toBeInTheDocument();
      expect(screen.getByText('Banana')).toBeInTheDocument();
    });
  });

  it('filters options based on input value', async () => {
    render(<ComboBox {...defaultProps} />);

    const input = screen.getByTestId('fruit-selector-input');
    await userEvent.click(input);
    await userEvent.type(input, 'ber');

    await waitFor(() => {
      expect(screen.getByText('Elderberry')).toBeInTheDocument();
      expect(screen.queryByText('Apple')).not.toBeInTheDocument();
    });
  });

  it('if input value matches selected option display all', async () => {
    render(<ComboBox {...defaultProps} value="apple" />);

    const input = screen.getByTestId('fruit-selector-input');
    await userEvent.click(input);

    await waitFor(() => {
      mockOptions.forEach((option) => {
        expect(screen.getByText(option.label)).toBeInTheDocument();
      });
    });
  });

  it('clears input value if nothing was selected before leaving', async () => {
    render(<ComboBox {...defaultProps} />);

    const input = screen.getByTestId('fruit-selector-input');
    await userEvent.click(input);
    await userEvent.type(input, 'ber');
    await userEvent.tab(); // Leave input without selecting
    await waitFor(() => {
      expect(input).toHaveValue('');
    });
  });

  it('controlled: clears input value if nothing was selected before leaving', async () => {
    render(<ComboBox {...defaultProps} value="" />);

    const input = screen.getByTestId('fruit-selector-input');
    await userEvent.click(input);
    await userEvent.type(input, 'ber');
    await userEvent.tab(); // Leave input without selecting
    await waitFor(() => {
      expect(input).toHaveValue('');
    });
  });

  it('backspace should remove one character at a time', async () => {
    render(<ComboBox {...defaultProps} value="apple" />);

    const input = screen.getByTestId('fruit-selector-input');
    await userEvent.click(input);
    await userEvent.type(input, '{backspace}'); // Remove one char
    expect(input).toHaveValue('Appl'); // Should still show partial input
  });

  it('filters options using filterTerms', async () => {
    render(<ComboBox {...defaultProps} />);

    const input = screen.getByTestId('fruit-selector-input');
    await userEvent.click(input);
    await userEvent.type(input, 'red');

    await waitFor(() => {
      expect(screen.getByText('Cherry')).toBeInTheDocument();
      expect(screen.queryByText('Apple')).not.toBeInTheDocument();
    });
  });

  it('selects an option when clicked', async () => {
    const onChange = vi.fn();
    render(<ComboBox {...defaultProps} onChange={onChange} />);

    const input = screen.getByTestId('fruit-selector-input');
    await userEvent.click(input);

    await waitFor(() => {
      expect(screen.getByText('Apple')).toBeInTheDocument();
    });

    await userEvent.click(screen.getByText('Apple'));

    expect(onChange).toHaveBeenCalledWith('apple', expect.objectContaining({ value: 'apple', label: 'Apple' }));
    expect(input).toHaveValue('Apple');
  });

  it('displays custom displayValue when option is selected', async () => {
    render(<ComboBox {...defaultProps} />);

    const input = screen.getByTestId('fruit-selector-input');
    await userEvent.click(input);

    await waitFor(() => {
      expect(screen.getByText('Elderberry')).toBeInTheDocument();
    });

    await userEvent.click(screen.getByText('Elderberry'));

    expect(input).toHaveValue('Purple Elderberry');
  });

  it('clears the input when clear button is clicked', async () => {
    let value = 'apple';
    const onChange = vi.fn().mockImplementation((newValue) => {
      value = newValue;
    });
    const { rerender } = render(<ComboBox {...defaultProps} onChange={onChange} value={value} />);

    const input = screen.getByTestId('fruit-selector-input');
    expect(input).toHaveValue('Apple');

    const clearButton = screen.getByTestId('fruit-selector-clear-button');
    await userEvent.click(clearButton);

    rerender(<ComboBox {...defaultProps} onChange={onChange} value={value} />);

    await waitFor(() => {
      expect(input).toHaveValue('');
      expect(onChange).toHaveBeenCalledWith('', null);
    });
  });

  it('works in controlled mode', () => {
    const onChange = vi.fn();
    const { rerender } = render(<ComboBox {...defaultProps} value="apple" onChange={onChange} />);

    const input = screen.getByTestId('fruit-selector-input');
    expect(input).toHaveValue('Apple');

    // Simulate controlled update
    rerender(<ComboBox {...defaultProps} value="banana" onChange={onChange} />);

    expect(input).toHaveValue('Banana');
  });

  it('controlled mode: if selected option then type a new filter but tab out it should reset', async () => {
    const onChange = vi.fn();
    render(<ComboBox {...defaultProps} value="apple" onChange={onChange} />);

    const input = screen.getByTestId('fruit-selector-input');
    expect(input).toHaveValue('Apple');

    // Simulate typing a new filter
    await userEvent.type(input, 'red');

    // Simulate leaving the input
    await userEvent.tab();

    // Check that the input value has reset
    expect(input).toHaveValue('Apple');
  });

  it('controlled mode: if selected option then type a new filter but do not select and press Escape, it should reset', async () => {
    const onChange = vi.fn();
    render(<ComboBox {...defaultProps} value="apple" onChange={onChange} />);

    const input = screen.getByTestId('fruit-selector-input');
    expect(input).toHaveValue('Apple');

    // Simulate typing a new filter
    await userEvent.type(input, 'red');

    // Press Escape
    await userEvent.type(input, '{escape}');

    // Check that the input value has reset
    expect(input).toHaveValue('Apple');
  });

  it('controlled mode: if selected option then type a new filter but do not select but click outside it should reset', async () => {
    const onChange = vi.fn();
    render(<ComboBox {...defaultProps} value="apple" onChange={onChange} />);

    const input = screen.getByTestId('fruit-selector-input');
    expect(input).toHaveValue('Apple');

    // Simulate typing a new filter
    await userEvent.type(input, 'red');

    // Click outside
    await userEvent.click(document.body);

    // Check that the input value has reset
    expect(input).toHaveValue('Apple');
  });

  // L3-16596: a closed ComboBox used to re-select its value on every outside mousedown, calling onChange.
  // In a form that re-render dropped other ComboBoxes' outside-click listeners, so they stayed open.
  it('does not call onChange on an outside mousedown when closed and unedited', async () => {
    const onChange = vi.fn();
    render(<ComboBox {...defaultProps} value="apple" onChange={onChange} />);

    await userEvent.pointer({ keys: '[MouseLeft]', target: document.body });

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByTestId('fruit-selector-input')).toHaveValue('Apple');
  });

  describe('controlled value is not reverted by a later commit', () => {
    // Holds value in parent state, like a real form.
    const ControlledComboBox = ({
      onChange,
      ...props
    }: { onChange: (v: string) => void } & Partial<Omit<ComboBoxProps, 'onChange' | 'value'>>) => {
      const [value, setValue] = useState('apple');
      return (
        <>
          <button type="button" onClick={() => setValue('banana')}>
            Pick banana outside
          </button>
          <ComboBox
            {...defaultProps}
            {...props}
            value={value}
            onChange={(v) => {
              setValue(v);
              onChange(v);
            }}
          />
        </>
      );
    };

    it.each([
      ['an outside click', () => userEvent.click(document.body)],
      ['Escape', () => userEvent.keyboard('{Escape}')],
      ['Tab', () => userEvent.keyboard('{Tab}')],
    ])('keeps a typed exact match committed by %s on the next outside click', async (_, commit) => {
      const onChange = vi.fn();
      // countOfCharsBeforeDropdown keeps the dropdown closed while typing, so the commit path does the selecting
      render(<ControlledComboBox onChange={onChange} countOfCharsBeforeDropdown={10} />);
      const input = screen.getByTestId('fruit-selector-input');

      await userEvent.clear(input);
      await userEvent.type(input, 'Date');
      await commit();
      expect(onChange).toHaveBeenLastCalledWith('date');
      expect(input).toHaveValue('Date');

      await userEvent.click(document.body);

      expect(onChange).toHaveBeenLastCalledWith('date');
      expect(input).toHaveValue('Date');
    });

    it('uncontrolled: keeps a typed exact match instead of resetting to the previous option', async () => {
      const onChange = vi.fn();
      render(<ComboBox {...defaultProps} onChange={onChange} countOfCharsBeforeDropdown={10} />);
      const input = screen.getByTestId('fruit-selector-input');

      await userEvent.type(input, 'Apple');
      await userEvent.click(document.body);
      await userEvent.clear(input);
      await userEvent.type(input, 'Date');
      await userEvent.click(document.body);

      expect(onChange).toHaveBeenLastCalledWith('date', expect.objectContaining({ value: 'date' }));
      expect(input).toHaveValue('Date');
    });

    it('shows the real value again when the parent ignores onChange', async () => {
      const onChange = vi.fn();
      // Controlled with a value the parent never updates, e.g. a read-only or validated field
      render(<ComboBox {...defaultProps} value="apple" onChange={onChange} countOfCharsBeforeDropdown={10} />);
      const input = screen.getByTestId('fruit-selector-input');

      await userEvent.clear(input);
      await userEvent.type(input, 'Date');
      await userEvent.click(document.body);
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(input).toHaveValue('Apple');

      await userEvent.click(document.body);

      expect(onChange).toHaveBeenCalledTimes(1);
    });

    it('does not undo a value the parent changed when the user clicks outside', async () => {
      const onChange = vi.fn();
      render(<ControlledComboBox onChange={onChange} />);
      const input = screen.getByTestId('fruit-selector-input');

      await userEvent.click(screen.getByRole('button', { name: 'Pick banana outside' }));
      expect(input).toHaveValue('Banana');

      await userEvent.click(document.body);

      expect(onChange).not.toHaveBeenCalled();
      expect(input).toHaveValue('Banana');
    });
  });

  it('shows invalid state when specified', () => {
    render(<ComboBox {...defaultProps} invalid={true} invalidText="Please select a valid fruit" />);

    expect(screen.getByText('Please select a valid fruit')).toBeInTheDocument();
    expect(screen.getByTestId('fruit-selector-label')).toHaveClass('seldon-combo-box__label--invalid');
  });

  it('handles keyboard navigation', async () => {
    render(<ComboBox {...defaultProps} />);

    const input = screen.getByTestId('fruit-selector-input');
    await userEvent.click(input);

    // Press down arrow to open dropdown
    await userEvent.type(input, '{arrowdown}');

    await waitFor(() => {
      expect(screen.getByText('Apple')).toBeInTheDocument();
    });

    // Press escape to close dropdown
    await userEvent.type(input, '{escape}');

    await waitFor(() => {
      expect(screen.queryByText('Apple')).not.toBeInTheDocument();
    });
  });

  // Enter picks the highlighted option. If the list opened on the first option, Tab into the field
  // then Enter would silently replace the selected option with the first one.
  describe('highlighted option when a value is selected', () => {
    const getHighlighted = () => screen.findByRole('option', { selected: true });

    it('opens on the selected option, so Enter keeps the value', async () => {
      const onChange = vi.fn();
      render(<ComboBox {...defaultProps} value="cherry" onChange={onChange} />);

      await userEvent.tab();
      expect(await getHighlighted()).toHaveTextContent('Cherry');
      await userEvent.keyboard('{Enter}');

      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith('cherry', expect.objectContaining({ value: 'cherry' }));
    });

    it('moves from the selected option with the arrow keys', async () => {
      const onChange = vi.fn();
      render(<ComboBox {...defaultProps} value="cherry" onChange={onChange} />);

      await userEvent.tab();
      await getHighlighted();
      await userEvent.keyboard('{ArrowDown}{Enter}');

      expect(onChange).toHaveBeenCalledWith('date', expect.objectContaining({ value: 'date' }));
    });

    it('goes back to the selected option when the list is opened again', async () => {
      render(<ComboBox {...defaultProps} value="cherry" />);

      await userEvent.tab();
      await getHighlighted();
      await userEvent.keyboard('{ArrowDown}');
      expect(await getHighlighted()).toHaveTextContent('Date');
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('option')).not.toBeInTheDocument());
      await userEvent.keyboard('{ArrowDown}');

      expect(await getHighlighted()).toHaveTextContent('Cherry');
    });

    it('still starts on the first match once the user types', async () => {
      render(<ComboBox {...defaultProps} value="cherry" />);

      await userEvent.clear(screen.getByTestId('fruit-selector-input'));
      await userEvent.type(screen.getByTestId('fruit-selector-input'), 'e');

      expect(await getHighlighted()).toHaveTextContent('Apple');
    });
  });

  it('allows custom option rendering', async () => {
    const renderOption = (option: ComboBoxOption) => (
      <div data-testid={`custom-option-${option.value}`}>Custom: {option.label}</div>
    );

    render(<ComboBox {...defaultProps} renderOption={renderOption} />);

    const input = screen.getByTestId('fruit-selector-input');
    await userEvent.click(input);

    await waitFor(() => {
      expect(screen.getByTestId('custom-option-apple')).toBeInTheDocument();
      expect(screen.getByText('Custom: Apple')).toBeInTheDocument();
    });
  });

  it('shows no options message when no matches found', async () => {
    render(<ComboBox {...defaultProps} noOptionsMessage="No fruits found" />);

    const input = screen.getByTestId('fruit-selector-input');
    await userEvent.click(input);
    await userEvent.type(input, 'xyz');

    await waitFor(() => {
      expect(screen.getByText('No fruits found')).toBeInTheDocument();
    });
  });

  it('uses default no options message when prop not provided', async () => {
    render(<ComboBox {...defaultProps} />);

    const input = screen.getByTestId('fruit-selector-input');
    await userEvent.click(input);
    await userEvent.type(input, 'xyz');

    await waitFor(() => {
      expect(screen.getByText('No Options.')).toBeInTheDocument();
    });
  });

  it('toggles dropdown when clicking the dropdown button multiple times', async () => {
    render(<ComboBox {...defaultProps} />);

    const dropdownButton = screen.getByTestId('fruit-selector-dropdown');

    // First click - open
    await userEvent.click(dropdownButton);
    await waitFor(() => {
      expect(screen.getByText('Apple')).toBeInTheDocument();
    });

    // Second click - close
    await userEvent.click(dropdownButton);
    await waitFor(() => {
      expect(screen.queryByText('Apple')).not.toBeInTheDocument();
    });

    // Third click - open again
    await userEvent.click(dropdownButton);
    await waitFor(() => {
      expect(screen.getByText('Apple')).toBeInTheDocument();
    });
  });
  it('selects exact match on outside click', async () => {
    const onChange = vi.fn();
    render(<ComboBox {...defaultProps} onChange={onChange} />);

    const input = screen.getByTestId('fruit-selector-input');
    await userEvent.click(input);
    await userEvent.type(input, 'Apple');

    // Click outside (should select the exact match)
    await userEvent.click(document.body);

    expect(onChange).toHaveBeenCalledWith('apple', expect.objectContaining({ value: 'apple' }));
  });
  it('selects option on Enter key when there is exactly one match', async () => {
    const onChange = vi.fn();
    render(<ComboBox {...defaultProps} onChange={onChange} />);

    const input = screen.getByTestId('fruit-selector-input');
    await userEvent.click(input);
    await userEvent.type(input, 'ban');

    // Press Enter (should select Banana as it's the only match)
    await userEvent.type(input, '{enter}');

    expect(onChange).toHaveBeenCalledWith('banana', expect.objectContaining({ value: 'banana' }));
    expect(input).toHaveValue('Banana');
  });
  it('does not open dropdown when no options match', async () => {
    render(<ComboBox {...defaultProps} />);

    const input = screen.getByTestId('fruit-selector-input');

    // Type something that doesn't match any option
    await userEvent.type(input, 'zzzzzz');

    // Try to open dropdown by clicking input
    await userEvent.click(input);

    // Verify dropdown shows "no options" message instead of options
    await waitFor(() => {
      expect(screen.getByText('No Options.')).toBeInTheDocument();
      expect(screen.queryByText('Apple')).not.toBeInTheDocument();
    });
  });
  it('handles typing in the input correctly', async () => {
    const onChange = vi.fn();
    render(<ComboBox {...defaultProps} onChange={onChange} />);

    const input = screen.getByTestId('fruit-selector-input');

    // Type in the input
    await userEvent.type(input, 'App');

    // Input should show what was typed
    expect(input).toHaveValue('App');

    // Type more to complete the word
    await userEvent.type(input, 'le');

    // Input should show the complete word
    expect(input).toHaveValue('Apple');

    // Press Enter to select the option
    await userEvent.type(input, '{enter}');

    // Verify selection was made
    expect(onChange).toHaveBeenCalledWith('apple', expect.objectContaining({ value: 'apple' }));
  });

  it('filters correctly while typing even without inputValue prop', async () => {
    render(<ComboBox {...defaultProps} />);

    const input = screen.getByTestId('fruit-selector-input');
    await userEvent.click(input);

    // Type to filter
    await userEvent.type(input, 'Eld');

    // Dropdown should show filtered options
    await waitFor(() => {
      expect(screen.getByText('Elderberry')).toBeInTheDocument();
      expect(screen.queryByText('Apple')).not.toBeInTheDocument();
    });

    // Click the option
    await userEvent.click(screen.getByText('Elderberry'));

    // Input should show displayValue of selected option
    expect(input).toHaveValue('Purple Elderberry');
  });

  it('maintains focus when typing character by character', async () => {
    render(<ComboBox {...defaultProps} />);

    const input = screen.getByTestId('fruit-selector-input');

    // Initial focus
    await userEvent.click(input);
    expect(document.activeElement).toBe(input);

    // Type one character at a time with small delays to simulate real typing
    await userEvent.type(input, 'A', { delay: 50 });
    expect(document.activeElement).toBe(input);
    expect(input).toHaveValue('A');

    await userEvent.type(input, 'p', { delay: 50 });
    expect(document.activeElement).toBe(input);
    expect(input).toHaveValue('Ap');

    await userEvent.type(input, 'p', { delay: 50 });
    expect(document.activeElement).toBe(input);
    expect(input).toHaveValue('App');

    await userEvent.type(input, 'l', { delay: 50 });
    expect(document.activeElement).toBe(input);
    expect(input).toHaveValue('Appl');

    await userEvent.type(input, 'e', { delay: 50 });
    expect(document.activeElement).toBe(input);
    expect(input).toHaveValue('Apple');

    // Verify dropdown shows filtered options during typing
    await waitFor(() => {
      expect(screen.getByText('Apple')).toBeInTheDocument();
    });

    // Check we can still interact with dropdown after typing
    await userEvent.click(screen.getByText('Apple'));

    // Verify selection works after character-by-character typing
    await waitFor(() => {
      expect(input).toHaveValue('Apple');
    });
  });

  it('focuses the input on initial click', async () => {
    render(<ComboBox {...defaultProps} />);

    const input = screen.getByTestId('fruit-selector-input');
    await userEvent.click(input);

    expect(document.activeElement).toBe(input);
  });

  it('maintains focus on input after clearing via clear button', async () => {
    render(<ComboBox {...defaultProps} value="apple" />);

    // First verify the input has the selected value
    const input = screen.getByTestId('fruit-selector-input');
    expect(input).toHaveValue('Apple');

    // Click the clear button
    const clearButton = screen.getByTestId('fruit-selector-clear-button');
    await userEvent.click(clearButton);

    // Input should be cleared and still have focus
    expect(input).toHaveValue('');
    expect(document.activeElement).toBe(input);
  });

  it('maintains focus after selection is made', async () => {
    render(<ComboBox {...defaultProps} />);

    const input = screen.getByTestId('fruit-selector-input');
    await userEvent.click(input);

    // Open dropdown
    await waitFor(() => {
      expect(screen.getByText('Apple')).toBeInTheDocument();
    });

    // Select an option
    await userEvent.click(screen.getByText('Banana'));

    // Input should have the selected value and retain focus
    expect(input).toHaveValue('Banana');
    expect(document.activeElement).toBe(input);
  });

  it('loses focus when clicking outside', async () => {
    render(<ComboBox {...defaultProps} />);

    const input = screen.getByTestId('fruit-selector-input');
    await userEvent.click(input);

    // Verify input has focus
    expect(document.activeElement).toBe(input);

    // Click outside
    await userEvent.click(document.body);

    // Input should no longer have focus
    expect(document.activeElement).not.toBe(input);
  });

  it('focuses back on the input when clicking dropdown button', async () => {
    render(<ComboBox {...defaultProps} />);

    // Click dropdown button
    const dropdownButton = screen.getByTestId('fruit-selector-dropdown');
    await userEvent.click(dropdownButton);

    // Input should have focus
    const input = screen.getByTestId('fruit-selector-input');

    await waitFor(() => {
      expect(document.activeElement).toBe(input);
    });
  });

  it('opens dropdown when clicking the input', async () => {
    render(<ComboBox {...defaultProps} />);

    const input = screen.getByTestId('fruit-selector-input');
    await userEvent.click(input);

    await waitFor(() => {
      expect(screen.getByText('Apple')).toBeInTheDocument();
      expect(screen.getByText('Banana')).toBeInTheDocument();
    });
  });

  it('closes dropdown when clicking outside', async () => {
    render(<ComboBox {...defaultProps} />);

    // Open dropdown
    const input = screen.getByTestId('fruit-selector-input');
    await userEvent.click(input);

    // Verify dropdown is open
    await waitFor(() => {
      expect(screen.getByText('Apple')).toBeInTheDocument();
    });

    // Click outside
    await userEvent.click(document.body);

    // Verify dropdown is closed
    await waitFor(() => {
      expect(screen.queryByText('Apple')).not.toBeInTheDocument();
    });
  });

  it('reopens dropdown after typing to filter with exactly one match', async () => {
    render(<ComboBox {...defaultProps} />);

    const input = screen.getByTestId('fruit-selector-input');
    await userEvent.click(input);

    // Close dropdown
    await userEvent.keyboard('{Escape}');

    // Type something that matches exactly one option
    await userEvent.type(input, 'ban');

    // Verify dropdown reopens with just that option
    await waitFor(() => {
      expect(screen.getByText('Banana')).toBeInTheDocument();
      expect(screen.queryByText('Apple')).not.toBeInTheDocument();
    });

    // Press Enter to select
    await userEvent.keyboard('{Enter}');

    // Verify option selected
    expect(input).toHaveValue('Banana');
  });

  it('does not open until the required number of characters are typed (countOfCharsBeforeDropdown)', async () => {
    render(<ComboBox {...defaultProps} countOfCharsBeforeDropdown={3} />);

    const input = screen.getByTestId('fruit-selector-input');

    // Clicking input should not open when threshold > 0 and no characters yet
    await userEvent.click(input);
    await waitFor(() => {
      expect(screen.queryByText('Banana')).not.toBeInTheDocument();
    });

    // Type first character - still should not open
    await userEvent.type(input, 'b');
    expect(screen.queryByText('Banana')).not.toBeInTheDocument();

    // Type second character - still should not open (threshold is 3)
    await userEvent.type(input, 'an');
    expect(input).toHaveValue('ban');
    await waitFor(() => expect(screen.getByText('Banana')).toBeInTheDocument());
  });

  it('opens after first character when countOfCharsBeforeDropdown is 1', async () => {
    render(<ComboBox {...defaultProps} countOfCharsBeforeDropdown={1} />);

    const input = screen.getByTestId('fruit-selector-input');

    // Initially closed on click
    await userEvent.click(input);
    await waitFor(() => {
      expect(screen.queryByText('Apple')).not.toBeInTheDocument();
    });

    // After one character typed, dropdown should open
    await userEvent.type(input, 'a');
    await waitFor(() => {
      expect(screen.getByText('Apple')).toBeInTheDocument();
    });
  });

  describe('grouped options', () => {
    const groupedOptions: ComboBoxOption[] = [
      { value: 'apple', label: 'Apple', group: 'favourites' },
      { value: 'banana', label: 'Banana', group: 'favourites' },
      { value: 'cherry', label: 'Cherry', group: 'others' },
      { value: 'date', label: 'Date', group: 'others' },
    ];

    it('draws one divider where the group changes', async () => {
      render(<ComboBox {...defaultProps} options={groupedOptions} />);
      await userEvent.click(screen.getByTestId('fruit-selector-input'));

      const separator = await screen.findByRole('separator');
      expect(separator.previousElementSibling).toHaveTextContent('Banana');
      expect(separator.nextElementSibling).toHaveTextContent('Cherry');
      expect(screen.getAllByRole('separator')).toHaveLength(1);
    });

    // A divider with options on only one side of it would separate nothing
    it('draws no divider when the filter leaves options from a single group', async () => {
      render(<ComboBox {...defaultProps} options={groupedOptions} />);
      await userEvent.type(screen.getByTestId('fruit-selector-input'), 'a');
      await screen.findByText('Banana');
      expect(screen.getByRole('separator')).toBeInTheDocument();

      await userEvent.type(screen.getByTestId('fruit-selector-input'), 'pp');

      await waitFor(() => expect(screen.queryByText('Banana')).not.toBeInTheDocument());
      expect(screen.getByText('Apple')).toBeInTheDocument();
      expect(screen.queryByRole('separator')).not.toBeInTheDocument();
    });

    it('draws no divider between options without a group', async () => {
      render(<ComboBox {...defaultProps} />);
      await userEvent.click(screen.getByTestId('fruit-selector-input'));
      await screen.findByText('Apple');

      expect(screen.queryByRole('separator')).not.toBeInTheDocument();
    });
  });

  it('shows the input adornment and leaves room for it in the input', () => {
    render(<ComboBox {...defaultProps} inputAdornment={<img src="flag.png" alt="France flag" />} />);

    expect(screen.getByTestId('fruit-selector-adornment')).toContainElement(screen.getByAltText('France flag'));
    expect(screen.getByTestId('fruit-selector-input')).toHaveClass('seldon-combo-box__input--has-adornment');
  });

  it('renders no adornment element by default', () => {
    render(<ComboBox {...defaultProps} />);

    expect(screen.queryByTestId('fruit-selector-adornment')).not.toBeInTheDocument();
    expect(screen.getByTestId('fruit-selector-input')).not.toHaveClass('seldon-combo-box__input--has-adornment');
  });

  // Typed with real keystrokes after a click: a click puts the caret in the text, it does not replace it
  describe('selectTextOnClick', () => {
    it('selects the text of the selected option on a click, so typing replaces it', async () => {
      render(<ComboBox {...defaultProps} value="apple" onChange={vi.fn()} selectTextOnClick />);
      const input = screen.getByTestId('fruit-selector-input');

      await userEvent.click(input);
      await userEvent.keyboard('ban');

      expect(input).toHaveValue('ban');
      expect(await screen.findByRole('option', { name: 'Banana' })).toBeInTheDocument();
    });

    it('leaves the caret where a click put it while the user is editing the text', async () => {
      render(<ComboBox {...defaultProps} value="apple" onChange={vi.fn()} selectTextOnClick />);
      const input = screen.getByTestId('fruit-selector-input');

      await userEvent.click(input);
      await userEvent.keyboard('ban');
      await userEvent.click(input);
      await userEvent.keyboard('a');

      expect(input).toHaveValue('bana');
    });

    // Some browsers hold a press on selected text as a possible drag and put the caret there on release,
    // after the click event, which gave "+4fra4" on a second click. jsdom has no such step, so this checks
    // the press is cancelled: fireEvent returns false when the handler called preventDefault.
    it('cancels the press of a second click on the focused field, so the browser cannot collapse the selection', async () => {
      render(<ComboBox {...defaultProps} value="apple" onChange={vi.fn()} selectTextOnClick />);
      const input = screen.getByTestId('fruit-selector-input');

      await userEvent.click(input);
      expect(fireEvent.mouseDown(input)).toBe(false);

      await userEvent.click(input);
      await userEvent.keyboard('ban');
      expect(input).toHaveValue('ban');
    });

    it('lets the press through when the field has no focus yet or the user is editing the text', async () => {
      render(<ComboBox {...defaultProps} value="apple" onChange={vi.fn()} selectTextOnClick />);
      const input = screen.getByTestId('fruit-selector-input');

      // The first press has to give the field focus
      expect(fireEvent.mouseDown(input)).toBe(true);

      await userEvent.click(input);
      await userEvent.keyboard('ban');
      // The press places the caret in the typed text
      expect(fireEvent.mouseDown(input)).toBe(true);
    });

    it('is off by default: typing after a click adds to the text', async () => {
      render(<ComboBox {...defaultProps} value="apple" onChange={vi.fn()} />);
      const input = screen.getByTestId('fruit-selector-input');

      await userEvent.click(input);
      await userEvent.keyboard('ban');

      expect(input).toHaveValue('Appleban');
    });
  });

  // The list renders in a portal, so a consumer cannot reach it from the ComboBox's own className
  it('adds popoverClassName to the list, which is not announced as a dialog', async () => {
    render(<ComboBox {...defaultProps} ariaLabelContent="Fruits" popoverClassName="wide-list" />);
    await userEvent.click(screen.getByTestId('fruit-selector-input'));

    // The listbox is the popup aria-haspopup="listbox" promises, so it is what carries the name
    const list = await screen.findByRole('listbox', { name: 'Fruits' });
    expect(list.closest('.seldon-combo-box__content')).toHaveClass('wide-list');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
