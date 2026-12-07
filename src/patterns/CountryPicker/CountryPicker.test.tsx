import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CountryPicker from './CountryPicker';
import { Country, CountryPickerVariants, toConfig } from './types';
import { ComponentProps, useState } from 'react';

describe('CountryPicker Component', () => {
  const defaultProps: React.ComponentProps<typeof CountryPicker> = {
    triggerLabelText: 'Select Country',
    triggerDisplayValue: 'US',
    modalTitle: 'Select a Country',
    searchInputLabel: 'Search for a country',
    searchInputPlaceholder: 'Type to search...',
    selectButtonLabel: 'Select',
    onChange: vi.fn(),
    isPhone: false,
    value: undefined,
  };

  it('renders the trigger button with the correct label', () => {
    render(<CountryPicker {...defaultProps} />);
    expect(screen.getByText('Select Country')).toBeInTheDocument();
  });

  it('opens the modal when the trigger button is clicked', async () => {
    render(<CountryPicker {...defaultProps} />);
    const triggerButton = screen.getByRole('button', { name: 'Select Country' });
    await userEvent.click(triggerButton);
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });

  it('displays an error message if hasTriggerError is true', () => {
    render(<CountryPicker {...defaultProps} hasTriggerError={true} triggerErrorMsg="Error occurred" />);
    expect(screen.getByText('Error occurred')).toBeInTheDocument();
  });

  type Value = ComponentProps<typeof CountryPicker>['value'];
  const StatefulCountryPicker = (props: ComponentProps<typeof CountryPicker>) => {
    const [testValue, setTestValue] = useState<Value>(props.value);

    const handleChange = (v: Value) => {
      setTestValue(v);
      (props.onChange as (v: Value) => void)(v);
    };
    const typedConfig = props.isPhone
      ? toConfig(true, testValue as Country['code'], handleChange as (v: Country['code']) => void)
      : toConfig(false, testValue as Country['name'], handleChange as (v: Country['name']) => void);
    return <CountryPicker {...props} {...typedConfig} triggerDisplayValue="" />;
  };

  async function selectCountryAndConfirm(
    props: React.ComponentProps<typeof CountryPicker>,
    optionText: string,
    expectedValue: string,
  ) {
    const onChange = vi.fn();
    render(<StatefulCountryPicker {...props} onChange={onChange} />);

    // Open modal
    const triggerButton = screen.getByRole('button', { name: 'Select Country' });
    await userEvent.click(triggerButton);
    expect(await screen.findByRole('dialog')).toBeInTheDocument();

    // Select an option
    const option = await screen.findByText(optionText);
    await userEvent.click(option);

    // Click the select button
    const selectButton = screen.getByRole('button', { name: 'Select' });
    await userEvent.click(selectButton);

    // onChange should be called with the selected value
    expect(onChange).toHaveBeenCalledWith(expectedValue);

    const hiddenInput = screen.getByTestId('country-picker-hidden-input');

    // The hidden input should have the updated value
    expect(hiddenInput).toHaveValue(expectedValue);
  }

  it('opens country-mode modal, selects an option, confirms selection, and updates value', async () => {
    await selectCountryAndConfirm(
      { ...defaultProps, ...toConfig(false, undefined, vi.fn()) },
      'Hong Kong',
      'Hong Kong',
    );
  });

  it('opens phone-mode modal, selects an option, confirms selection, and updates value', async () => {
    await selectCountryAndConfirm({ ...defaultProps, ...toConfig(true, undefined, vi.fn()) }, 'Hong Kong', 'HK');
  });

  // L3-17148: a click in the list is only a draft. The form field must keep its value until
  // Select is pressed, so abandoning the picker (X, Escape) never changes what the client entered.
  describe.each([
    { mode: 'country', isPhone: false, start: 'United States', startCode: 'US', picked: 'Hong Kong' },
    { mode: 'phone', isPhone: true, start: 'US', startCode: 'US', picked: 'HK' },
  ])('$mode mode: a clicked country is a draft until Select', ({ isPhone, start, startCode, picked }) => {
    // Radios and the close button are looked up by selector: role and label queries walk every
    // labelled radio in the full country list, which takes seconds (getByLabelText timed out on CI)
    const radio = (code: string) => document.querySelector(`input[type="radio"][id$="__radio-${code}"]`);
    const closeButton = () => document.querySelector('button[aria-label="Close Modal"]') as HTMLButtonElement;
    const props = {
      ...defaultProps,
      ...(isPhone
        ? toConfig(true, start as Country['code'], vi.fn())
        : toConfig(false, start as Country['name'], vi.fn())),
    };

    const openAndClickHongKong = async (onChange: (v: string) => void) => {
      render(<StatefulCountryPicker {...props} onChange={onChange} />);
      await userEvent.click(screen.getByRole('button', { name: 'Select Country' }));
      await screen.findByRole('dialog');
      await userEvent.click(radio('HK') as HTMLInputElement);
      expect(radio('HK')).toBeChecked();
    };

    it.each([
      ['the X button', () => userEvent.click(closeButton())],
      ['Escape', () => userEvent.keyboard('{Escape}')],
      ['a click outside', () => userEvent.click(screen.getByTestId('modal-overlay'))],
    ])(
      'leaves the field unchanged when closed with %s, and reopens on the field value',
      async (_, close) => {
        const onChange = vi.fn();
        await openAndClickHongKong(onChange);

        expect(onChange).not.toHaveBeenCalled();
        expect(screen.getByTestId('country-picker-hidden-input')).toHaveValue(start);

        await close();
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(onChange).not.toHaveBeenCalled();
        expect(screen.getByTestId('country-picker-hidden-input')).toHaveValue(start);

        await userEvent.click(screen.getByRole('button', { name: 'Select Country' }));
        await screen.findByRole('dialog');
        expect(radio(startCode)).toBeChecked();
        expect(radio('HK')).not.toBeChecked();
      },
      15000,
    );

    it('applies the clicked country and closes when Select is pressed', async () => {
      const onChange = vi.fn();
      await openAndClickHongKong(onChange);

      await userEvent.click(screen.getByTestId('country-picker-modal-select-button'));
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith(picked);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.getByTestId('country-picker-hidden-input')).toHaveValue(picked);
    }, 15000);
  });

  // The combobox variant exists for pickers that already sit inside a modal, where opening the
  // "Select a Country" modal would stack a second dialog on top of the first (L3-16896).
  describe('combobox variant', () => {
    const comboBoxProps = { ...defaultProps, variant: CountryPickerVariants.combobox };
    const getField = () => screen.getByTestId('country-picker-value-input');
    const getOptionNames = () => screen.getAllByRole('option').map((option) => option.textContent);

    it('shows a text field in place of the trigger button and never opens a dialog', async () => {
      render(<StatefulCountryPicker {...comboBoxProps} {...toConfig(false, 'France', vi.fn())} />);

      expect(screen.queryByTestId('country-picker-trigger')).not.toBeInTheDocument();
      expect(getField()).toHaveValue('France');
      // Named after its label, as the trigger button is. Checked on the attribute: the input also points at
      // cmdk's own empty label, which jsdom's name computation stops at and browsers skip.
      expect(getField()).toHaveAttribute('aria-label', 'Select Country');
      expect(screen.getByAltText('France flag')).toBeInTheDocument();

      await userEvent.click(getField());

      expect(await screen.findByRole('option', { name: 'Hong Kong' })).toBeInTheDocument();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('lists the prioritized countries first, in the modal picker order, then a divider, then the rest by name', async () => {
      render(<StatefulCountryPicker {...comboBoxProps} />);
      await userEvent.click(getField());
      await screen.findByRole('option', { name: 'Hong Kong' });

      expect(getOptionNames().slice(0, 6)).toEqual([
        'United States',
        'United Kingdom',
        'Hong Kong',
        'Switzerland',
        'Afghanistan',
        'Åland Islands',
      ]);
      // One divider, straight after the last prioritized country, and no country listed twice
      const separator = screen.getByRole('separator');
      expect(separator.previousElementSibling).toHaveTextContent('Switzerland');
      expect(separator.nextElementSibling).toHaveTextContent('Afghanistan');
      expect(screen.getAllByRole('option', { name: 'United States' })).toHaveLength(1);
    });

    it('filters the list as the user types', async () => {
      render(<StatefulCountryPicker {...comboBoxProps} />);
      await userEvent.type(getField(), 'fra');

      expect(await screen.findByRole('option', { name: 'France' })).toBeInTheDocument();
      expect(getOptionNames()).toEqual(['France']);
    });

    it('country mode: picking an option reports the country name and fills the field and the hidden input', async () => {
      const onChange = vi.fn();
      render(<StatefulCountryPicker {...comboBoxProps} {...toConfig(false, undefined, vi.fn())} onChange={onChange} />);
      await userEvent.click(getField());
      await userEvent.click(await screen.findByRole('option', { name: 'Hong Kong' }));

      expect(onChange).toHaveBeenCalledWith('Hong Kong');
      expect(getField()).toHaveValue('Hong Kong');
      expect(screen.getByTestId('country-picker-hidden-input')).toHaveValue('Hong Kong');
      expect(screen.queryByRole('option')).not.toBeInTheDocument();
    });

    it('phone mode: options show the dial code, and picking one reports the country code and shows the dial code', async () => {
      const onChange = vi.fn();
      render(<StatefulCountryPicker {...comboBoxProps} {...toConfig(true, undefined, vi.fn())} onChange={onChange} />);
      await userEvent.click(getField());
      await userEvent.click(await screen.findByRole('option', { name: 'Hong Kong +852' }));

      expect(onChange).toHaveBeenCalledWith('HK');
      expect(getField()).toHaveValue('+852');
      expect(screen.getByAltText('Hong Kong flag')).toBeInTheDocument();
      expect(screen.getByTestId('country-picker-hidden-input')).toHaveValue('HK');
    });

    it('phone mode: finds a country by its dial code', async () => {
      render(<StatefulCountryPicker {...comboBoxProps} {...toConfig(true, undefined, vi.fn())} />);
      await userEvent.type(getField(), '+852');

      expect(await screen.findByRole('option', { name: 'Hong Kong +852' })).toBeInTheDocument();
      expect(screen.getAllByRole('option')).toHaveLength(1);
    });

    it('selects with the arrow keys and Enter', async () => {
      const onChange = vi.fn();
      render(<StatefulCountryPicker {...comboBoxProps} onChange={onChange} />);
      await userEvent.click(getField());
      await screen.findByRole('option', { name: 'Hong Kong' });

      // With no country picked the first option starts highlighted, so one ArrowDown lands on the second
      await userEvent.keyboard('{ArrowDown}{Enter}');

      expect(onChange).toHaveBeenCalledWith('United Kingdom');
      expect(getField()).toHaveFocus();
    });

    // Tabbing into the field opens the list, and Enter picks the highlighted option. With a country
    // already saved, the list must open on that country, or Tab then Enter would replace it with the
    // first one listed (United States) and the form would post a country the user never chose.
    it.each([
      ['country', false, 'United Kingdom', 'United Kingdom', 'Hong Kong'],
      ['phone', true, 'United Kingdom +44', 'GB', 'HK'],
    ])(
      '%s mode: the list opens on the picked country, so Enter keeps it and the arrow keys start from it',
      async (_, isPhone, pickedOptionName, pickedValue, nextValue) => {
        const onChange = vi.fn();
        const config = isPhone ? toConfig(true, 'GB', vi.fn()) : toConfig(false, 'United Kingdom', vi.fn());
        render(<StatefulCountryPicker {...comboBoxProps} {...config} onChange={onChange} />);

        await userEvent.tab();
        // findByRole fails on more than one match: exactly one option is highlighted
        expect(await screen.findByRole('option', { selected: true })).toHaveAccessibleName(pickedOptionName);
        await userEvent.keyboard('{Enter}');

        await waitFor(() => expect(screen.queryByRole('option')).not.toBeInTheDocument());
        expect(onChange).not.toHaveBeenCalled();
        expect(screen.getByTestId('country-picker-hidden-input')).toHaveValue(pickedValue);

        // The first ArrowDown opens the list again, the second moves one option down from the picked country
        await userEvent.keyboard('{ArrowDown}');
        await screen.findByRole('option', { selected: true });
        await userEvent.keyboard('{ArrowDown}{Enter}');

        expect(onChange).toHaveBeenCalledWith(nextValue);
      },
    );

    it('Escape closes the list and keeps the picked country', async () => {
      const onChange = vi.fn();
      render(<StatefulCountryPicker {...comboBoxProps} {...toConfig(false, 'France', vi.fn())} onChange={onChange} />);
      await userEvent.click(getField());
      await screen.findByRole('option', { name: 'Hong Kong' });

      await userEvent.keyboard('{ArrowDown}{Escape}');

      await waitFor(() => expect(screen.queryByRole('option')).not.toBeInTheDocument());
      expect(onChange).not.toHaveBeenCalled();
      expect(getField()).toHaveValue('France');
      expect(getField()).toHaveFocus();
      expect(screen.getByTestId('country-picker-hidden-input')).toHaveValue('France');
    });

    // The form value is always a real country: text that matches none must not reach onChange
    it('keeps the picked country when the typed text matches no country', async () => {
      const onChange = vi.fn();
      render(<StatefulCountryPicker {...comboBoxProps} {...toConfig(false, 'France', vi.fn())} onChange={onChange} />);
      await userEvent.clear(getField());
      await userEvent.type(getField(), 'Atlantis');
      await userEvent.tab();

      expect(onChange).not.toHaveBeenCalled();
      expect(getField()).toHaveValue('France');
      expect(screen.getByTestId('country-picker-hidden-input')).toHaveValue('France');
    });

    // Two letters typed to search are also some country's code ("ge" is Georgia). Leaving the field
    // then must not post that country as the phone's country.
    it.each([
      ['Escape', () => userEvent.keyboard('{Escape}')],
      ['Tab', () => userEvent.tab()],
    ])('phone mode: %s after typing two letters of a search keeps the picked country', async (_, leaveField) => {
      const onChange = vi.fn();
      render(<StatefulCountryPicker {...comboBoxProps} {...toConfig(true, 'GB', vi.fn())} onChange={onChange} />);
      await userEvent.clear(getField());
      await userEvent.type(getField(), 'ge');
      expect(await screen.findByRole('option', { name: 'Germany +49' })).toBeInTheDocument();

      await leaveField();

      await waitFor(() => expect(screen.queryByRole('option')).not.toBeInTheDocument());
      expect(onChange).not.toHaveBeenCalled();
      expect(getField()).toHaveValue('+44');
      expect(screen.getByTestId('country-picker-hidden-input')).toHaveValue('GB');
    });

    // A field that holds a picked country is clicked to pick another one. The click must select the text, or the
    // first keystroke is added to it ("+44France") and the list comes up empty. Typed with real keystrokes after
    // the click: fill() and clear() replace the text themselves and would pass without the fix.
    it.each([
      ['country', false, 'France'],
      ['phone', true, 'France +33'],
    ])('%s mode: typing after a click on a field with a picked country replaces its text', async (_, isPhone, name) => {
      const config = isPhone ? toConfig(true, 'GB', vi.fn()) : toConfig(false, 'United Kingdom', vi.fn());
      render(<StatefulCountryPicker {...comboBoxProps} {...config} />);

      await userEvent.click(getField());
      await userEvent.keyboard('France');

      expect(getField()).toHaveValue('France');
      expect(await screen.findByRole('option', { name })).toBeInTheDocument();
      expect(screen.getAllByRole('option')).toHaveLength(1);
    });

    // The two texts ComboBox words itself. A site in another language passes its own.
    describe.each([
      ['country', toConfig(false, 'France', vi.fn())],
      ['phone', toConfig(true, 'FR', vi.fn())],
    ])('%s mode: empty-list text and clear button name', (_, config) => {
      const typeNoMatch = async () => {
        await userEvent.click(getField());
        await userEvent.keyboard('Atlantis');
      };

      it('are English unless the texts are passed', async () => {
        render(<StatefulCountryPicker {...comboBoxProps} {...config} />);
        expect(screen.getByTestId('country-picker-value-clear-button')).toHaveAttribute('aria-label', 'Clear');

        await typeNoMatch();
        expect(await screen.findByText('No Options.')).toBeInTheDocument();
      });

      it('are the texts passed in', async () => {
        render(
          <StatefulCountryPicker
            {...comboBoxProps}
            {...config}
            noOptionsMessage="没有匹配的国家"
            clearButtonLabel="清除"
          />,
        );
        expect(screen.getByTestId('country-picker-value-clear-button')).toHaveAttribute('aria-label', '清除');

        await typeNoMatch();
        expect(await screen.findByText('没有匹配的国家')).toBeInTheDocument();
        expect(screen.queryByText('No Options.')).not.toBeInTheDocument();
      });
    });

    it('shows the error message', () => {
      render(<CountryPicker {...comboBoxProps} hasTriggerError triggerErrorMsg="Please select a country." />);
      expect(screen.getByText('Please select a country.')).toBeInTheDocument();
    });
  });
});
