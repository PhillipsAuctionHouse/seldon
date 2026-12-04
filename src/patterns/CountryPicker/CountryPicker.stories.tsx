import { Meta } from '@storybook/react-vite';
import { useState } from 'react';
import CountryPicker, { CountryPickerProps } from './CountryPicker';
import { getSafeCountryCallingCode } from './utils';
import { countries } from './constants';
import { Country, CountryPickerVariants, toConfig } from './types';
import Button from '../../components/Button/Button';
import Modal from '../../components/Modal/Modal';

const meta: Meta<typeof CountryPicker> = {
  title: 'Patterns/CountryPicker',
  component: CountryPicker,
  argTypes: {
    modalTitle: {
      control: 'text',
      description: 'The title displayed at the top of the modal.',
      defaultValue: 'Select a Country',
    },
    searchInputLabel: {
      control: 'text',
      description: 'Label for the search input field.',
      defaultValue: 'Search for a country',
    },
    searchInputPlaceholder: {
      control: 'text',
      description: 'Placeholder text for the search input field.',
      defaultValue: 'Type to search...',
    },
    selectButtonLabel: {
      control: 'text',
      description: 'Label for the select button.',
      defaultValue: 'Select',
    },
    inputName: {
      control: 'text',
      description: 'Name attribute for the input field.',
      defaultValue: 'country',
    },
    variant: {
      control: 'select',
      options: Object.values(CountryPickerVariants),
      description: 'How the list of countries is presented: in a modal, or inline in a combobox.',
      defaultValue: CountryPickerVariants.modal,
    },
    noOptionsMessage: {
      control: 'text',
      description: 'Combobox variant only: the text shown when the typed text matches no country.',
      defaultValue: 'No Options.',
    },
    clearButtonLabel: {
      control: 'text',
      description: 'Combobox variant only: the accessible name of the button that clears the field.',
      defaultValue: 'Clear',
    },
    isPhone: {
      control: 'boolean',
      description: 'Determines if the picker is for phone codes.',
      defaultValue: false,
    },
    onChange: {
      action: 'changed',
      description: 'Callback function triggered when the value changes.',
    },
    value: {
      control: 'text',
      description: 'The currently selected value.',
      defaultValue: '',
    },
    baseClassName: {
      control: 'text',
      description: 'Base class name for styling.',
      defaultValue: 'country-picker-modal',
    },
  },
};

export default meta;

export const Playground = (props: CountryPickerProps) => {
  // Store country name for non-phone picker
  const [selected, setSelected] = useState<Country['name'] | undefined>(undefined);

  const config = toConfig(false, selected, setSelected);

  // Find the country object by name for display
  const selectedCountry = countries.find((c) => c.name === selected);

  return (
    <CountryPicker
      {...props}
      triggerLabelText="Country*"
      triggerDisplayValue={selectedCountry ? selectedCountry.name : 'Select a country'}
      searchInputPlaceholder="Search country or code"
      hasTriggerError={false}
      triggerErrorMsg=""
      {...config}
    />
  );
};

Playground.args = {
  modalTitle: 'Select a Country',
  searchLabel: '',
  searchPlaceholder: 'Search for a country',
  selectButtonLabel: 'Select',
};
export const CountryPhoneCodePicker = (props: CountryPickerProps) => {
  // Store country code for phone picker
  const [selected, setSelected] = useState<Country['code'] | undefined>(undefined);

  const config = toConfig(true, selected, setSelected);

  // Find the country object by code for display
  const selectedCountry = countries.find((c) => c.code === selected);

  return (
    <CountryPicker
      {...props}
      triggerLabelText="Country code"
      triggerDisplayValue={selectedCountry ? `+${getSafeCountryCallingCode(selectedCountry.code)}` : 'Select code'}
      hasTriggerError={false}
      triggerErrorMsg=""
      modalTitle="Country code"
      searchInputLabel=""
      searchInputPlaceholder="Search country"
      selectButtonLabel="Select"
      {...config}
    />
  );
};

export const PreSelectedCountry = () => (
  <CountryPicker
    value="US"
    triggerLabelText="Country"
    triggerDisplayValue="+1"
    modalTitle="Select Country"
    searchInputLabel="Search country"
    searchInputPlaceholder="Search country"
    selectButtonLabel="Select"
    isPhone={true}
    onChange={(code) => console.log('Selected country code:', code)}
  />
);
PreSelectedCountry.storyName = 'Trigger with pre-selected country';

export const TriggerWithError = () => (
  <CountryPicker
    value="US"
    triggerLabelText="Country"
    triggerDisplayValue="+1"
    hasTriggerError={true}
    triggerErrorMsg="Please select a country."
    modalTitle="Select Country"
    searchInputLabel="Search country"
    searchInputPlaceholder="Search country"
    selectButtonLabel="Select"
    isPhone={true}
    onChange={(code) => console.log('Selected country code:', code)}
  />
);
TriggerWithError.storyName = 'Trigger with error';

// The ComboBox list is a popup of the text field, which the aria-controls rule cannot resolve while it is closed
const comboBoxParameters = {
  a11y: { config: { rules: [{ id: 'aria-valid-attr-value', enabled: false }] } },
};

const ComboBoxCountryPicker = ({ initialValue }: { initialValue?: Country['name'] }) => {
  const [selected, setSelected] = useState(initialValue);
  return (
    <CountryPicker
      variant={CountryPickerVariants.combobox}
      triggerLabelText="Country"
      triggerDisplayValue={selected ?? ''}
      triggerErrorMsg="Please select a country."
      modalTitle="Select a Country"
      searchInputLabel="Search for a country"
      searchInputPlaceholder="Search for a country"
      selectButtonLabel="Select"
      inputName="countryName"
      {...toConfig(false, selected, setSelected)}
    />
  );
};

const ComboBoxPhoneCodePicker = ({ initialValue }: { initialValue?: Country['code'] }) => {
  const [selected, setSelected] = useState(initialValue);
  return (
    <CountryPicker
      variant={CountryPickerVariants.combobox}
      triggerLabelText="Country code"
      triggerDisplayValue=""
      modalTitle="Country code"
      searchInputLabel="Search country"
      searchInputPlaceholder="Search country"
      selectButtonLabel="Select"
      inputName="phoneCountryCode"
      {...toConfig(true, selected, setSelected)}
    />
  );
};

/**
 * The combobox variant lists the countries inline, under a text field that filters them, in place of the
 * trigger button and modal. The prioritized countries come first, then a divider, then the rest by name.
 */
export const ComboBoxVariant = () => (
  <div style={{ height: '350px', width: '400px' }}>
    <ComboBoxCountryPicker initialValue="United States" />
  </div>
);
ComboBoxVariant.storyName = 'Combobox variant';
ComboBoxVariant.parameters = comboBoxParameters;

/**
 * In phone mode the field shows the dial code, and the list is wider than the field so that the
 * country names and dial codes can be read.
 */
export const ComboBoxVariantPhoneCode = () => (
  <div style={{ height: '350px', width: '120px' }}>
    <ComboBoxPhoneCodePicker initialValue="GB" />
  </div>
);
ComboBoxVariantPhoneCode.storyName = 'Combobox variant, phone code';
ComboBoxVariantPhoneCode.parameters = comboBoxParameters;

/**
 * The combobox variant words two things itself: the text shown when nothing matches what was typed, and the
 * accessible name of the clear button. Both are English unless `noOptionsMessage` and `clearButtonLabel` are passed.
 */
export const ComboBoxVariantTranslated = () => {
  const [selected, setSelected] = useState<Country['name'] | undefined>('Hong Kong');
  return (
    <div style={{ height: '350px', width: '400px' }}>
      <CountryPicker
        variant={CountryPickerVariants.combobox}
        triggerLabelText="国家"
        triggerDisplayValue=""
        modalTitle="选择国家"
        searchInputLabel=""
        searchInputPlaceholder=""
        selectButtonLabel=""
        inputName="countryNameTranslated"
        noOptionsMessage="没有匹配的选项"
        clearButtonLabel="清除"
        {...toConfig(false, selected, setSelected)}
      />
    </div>
  );
};
ComboBoxVariantTranslated.storyName = 'Combobox variant, translated texts';
ComboBoxVariantTranslated.parameters = comboBoxParameters;

/**
 * What the combobox variant is for: a picker that already sits inside a modal. The list opens over the modal
 * without a second dialog, and may run past the modal's bottom edge.
 */
export const ComboBoxVariantInModal = () => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setIsOpen(true)}>Edit address</Button>
      <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title="Edit address">
        <div style={{ display: 'flex', flexDirection: 'column', paddingTop: '2rem', width: 'min(400px, 80vw)' }}>
          <ComboBoxCountryPicker initialValue="United States" />
          <div style={{ width: '40%' }}>
            <ComboBoxPhoneCodePicker initialValue="US" />
          </div>
        </div>
      </Modal>
    </>
  );
};
ComboBoxVariantInModal.storyName = 'Combobox variant, in a modal';
ComboBoxVariantInModal.parameters = comboBoxParameters;
