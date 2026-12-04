import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CountryPicker from './CountryPicker';
import { Country, toConfig } from './types';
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
    { mode: 'country', isPhone: false, start: 'United States', picked: 'Hong Kong' },
    { mode: 'phone', isPhone: true, start: 'US', picked: 'HK' },
  ])('$mode mode: a clicked country is a draft until Select', ({ isPhone, start, picked }) => {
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
        expect(radio('US')).toBeChecked();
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
});
