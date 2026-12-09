import { useState, forwardRef } from 'react';
import CountryPickerTrigger, { CountryPickerTriggerProps } from './CountryPickerTrigger';
import CountryPickerModal, { CountryPickerModalProps } from './CountryPickerModal';
import CountryPickerComboBox from './CountryPickerComboBox';
import { getCommonProps } from '../../utils';
import { CommonProps, toConfig, PrependTrigger, PhoneConfig, CountryConfig, CountryPickerVariants } from './types';

/**
 * Props for the CountryPicker component.
 * Combines:
 * - CommonProps (excluding variantConfig, which is provided by PhoneConfig or CountryConfig)
 * - Discriminated union for picker mode (PhoneConfig | CountryConfig)
 * - Modal props
 * - PrependTrigger utility for trigger props
 */
export type CountryPickerProps = Omit<CommonProps, 'variantConfig'> &
  (PhoneConfig | CountryConfig) &
  CountryPickerModalProps &
  PrependTrigger<Omit<CountryPickerTriggerProps, 'baseClassName'>> & {
    /**
     * How the list of countries is presented, in both the country and the phone (`isPhone`) mode.
     * - `modal`: a trigger button that opens the list in a modal.
     * - `combobox`: a text field that filters an inline list, for a picker that already sits inside a modal.
     *   The field shows the selected country's name, or its dial code in phone mode, so `triggerDisplayValue`
     *   is not used; `modalTitle` names the list, the other modal texts are not used, and the ref is not attached.
     * @default CountryPickerVariants.modal
     */
    variant?: CountryPickerVariants;
    /**
     * Combobox variant only: the text shown in place of the list when the typed text matches no country.
     * @default "No Options."
     */
    noOptionsMessage?: string;
    /**
     * Combobox variant only: the accessible name of the button that clears the field.
     * @default "Clear"
     */
    clearButtonLabel?: string;
  };

const CountryPicker = forwardRef<HTMLButtonElement, CountryPickerProps>(
  (
    {
      triggerLabelText,
      triggerAriaLabel,
      hasTriggerError,
      triggerErrorMsg,
      triggerDisplayValue,
      modalTitle,
      searchInputLabel,
      searchInputPlaceholder,
      selectButtonLabel,
      inputName,
      baseClassName: componentBaseClassName = 'CountryPicker',
      value,
      onChange,
      isPhone,
      variant = CountryPickerVariants.modal,
      noOptionsMessage,
      clearButtonLabel,
      ...props
    },
    ref,
  ) => {
    const [isOpen, setIsOpen] = useState(false);
    const { className: baseClassName } = getCommonProps(props, componentBaseClassName);

    const modalProps = {
      modalTitle,
      searchInputLabel,
      searchInputPlaceholder,
      selectButtonLabel,
      inputName,
      ...props,
    };

    /**
     * Create the discriminated union config for picker mode.
     * - If isPhone, config expects country code and phone-specific onChange.
     * - Otherwise, config expects country name and country-specific onChange.
     * This ensures type safety for all operations.
     */
    const variantConfig = isPhone ? toConfig(true, value, onChange) : toConfig(false, value, onChange);

    return (
      <>
        {variant === CountryPickerVariants.combobox ? (
          <CountryPickerComboBox
            labelText={triggerLabelText}
            ariaLabel={triggerAriaLabel}
            listLabel={modalTitle}
            hasError={hasTriggerError}
            errorMsg={triggerErrorMsg}
            inputName={inputName || 'value'}
            noOptionsMessage={noOptionsMessage}
            clearButtonLabel={clearButtonLabel}
            variantConfig={variantConfig}
            baseClassName={baseClassName}
          />
        ) : (
          <>
            <CountryPickerTrigger
              ref={ref}
              labelText={triggerLabelText}
              ariaLabel={triggerAriaLabel}
              displayValue={triggerDisplayValue}
              onClick={() => setIsOpen(true)}
              hasError={hasTriggerError}
              errorMsg={triggerErrorMsg}
              variantConfig={variantConfig}
              baseClassName={baseClassName}
            />
            <CountryPickerModal
              {...modalProps}
              isOpen={isOpen}
              onClose={() => setIsOpen(false)}
              variantConfig={variantConfig}
              baseClassName={baseClassName}
            />
          </>
        )}
        <input
          type="hidden"
          name={inputName || 'value'}
          value={variantConfig.value ?? ''}
          data-testid="country-picker-hidden-input"
        />
      </>
    );
  },
);
CountryPicker.displayName = 'CountryPicker';
export default CountryPicker;
