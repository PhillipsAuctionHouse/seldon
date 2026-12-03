import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Modal from '../../components/Modal/Modal';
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

  // A keyboard or screen-reader user must land in the search field on open and
  // back on the field they came from on close, or they lose their place in the form
  describe('focus', () => {
    it('moves to the search field on open and back to the trigger on Escape', async () => {
      render(<CountryPicker {...defaultProps} />);
      const triggerButton = screen.getByRole('button', { name: 'Select Country' });
      await userEvent.click(triggerButton);
      expect(await screen.findByRole('searchbox')).toHaveFocus();

      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(triggerButton).toHaveFocus());
    });

    it('returns to the trigger after a country is selected', async () => {
      render(<CountryPicker {...defaultProps} {...toConfig(false, 'Hong Kong', vi.fn())} />);
      const triggerButton = screen.getByRole('button', { name: 'Select Country' });
      await userEvent.click(triggerButton);
      await userEvent.click(await screen.findByRole('button', { name: 'Select' }));

      await waitFor(() => expect(triggerButton).toHaveFocus());
    });

    // The address form opens the picker from inside another Modal, whose focus
    // trap is still active while the picker mounts
    it('moves to the search field and back when opened from inside another modal', async () => {
      render(
        <Modal isOpen title="New Shipping Address">
          <input aria-label="Label" />
          <CountryPicker {...defaultProps} />
        </Modal>,
      );
      const triggerButton = screen.getByRole('button', { name: 'Select Country' });
      await userEvent.click(triggerButton);
      expect(await screen.findByRole('searchbox')).toHaveFocus();

      // Escape closes only the picker, the topmost modal
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(triggerButton).toHaveFocus());
      expect(screen.getByRole('dialog', { name: 'New Shipping Address' })).toBeInTheDocument();
    });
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
});
