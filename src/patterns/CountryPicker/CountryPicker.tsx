import { useState, forwardRef, useRef } from 'react';
import CountryPickerTrigger, { CountryPickerTriggerProps } from './CountryPickerTrigger';
import CountryPickerModal, { CountryPickerModalProps } from './CountryPickerModal';
import { getCommonProps } from '../../utils';
import { CommonProps, toConfig, PrependTrigger, PhoneConfig, CountryConfig } from './types';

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
  PrependTrigger<Omit<CountryPickerTriggerProps, 'baseClassName'>>;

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
      ...props
    },
    ref,
  ) => {
    const [isOpen, setIsOpen] = useState(false);
    // The button that opened the picker, so focus can return to it on close. The modal is a controlled dialog
    // with no trigger of its own, so nothing else sends focus back. Taken from the click because `ref` belongs
    // to the consumer.
    const triggerRef = useRef<HTMLButtonElement | null>(null);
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
        <CountryPickerTrigger
          ref={ref}
          labelText={triggerLabelText}
          ariaLabel={triggerAriaLabel}
          displayValue={triggerDisplayValue}
          onClick={(event) => {
            triggerRef.current = event.currentTarget;
            setIsOpen(true);
          }}
          hasError={hasTriggerError}
          errorMsg={triggerErrorMsg}
          variantConfig={variantConfig}
          baseClassName={baseClassName}
        />
        <CountryPickerModal
          {...modalProps}
          isOpen={isOpen}
          onClose={() => setIsOpen(false)}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            triggerRef.current?.focus();
          }}
          variantConfig={variantConfig}
          baseClassName={baseClassName}
        />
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
