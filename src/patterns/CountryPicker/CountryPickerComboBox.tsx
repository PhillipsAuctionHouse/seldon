import { useMemo } from 'react';
import classNames from 'classnames';
import ComboBox from '../../components/ComboBox/ComboBox';
import { ComboBoxOption } from '../../components/ComboBox/types';
import { countries } from './constants';
import { CommonProps, Country } from './types';
import { getOrderedCountries, getSafeCountryCallingCode } from './utils';
import './_countryPickerComboBox.scss';

type CountryPickerComboBoxProps = CommonProps & {
  /**
   * The label text displayed above the field.
   */
  labelText: string;
  /**
   * The aria-label for the text input, defaults to the label.
   */
  ariaLabel?: string;
  /**
   * The accessible name of the list of countries and of the button that opens it.
   */
  listLabel: string;
  /**
   * Optional flag to indicate if there is an error.
   */
  hasError?: boolean;
  /**
   * Optional error message to display when there is an error.
   */
  errorMsg?: string;
  /**
   * The name of the picker's form field, used to build the ids of the field's elements.
   */
  inputName: string;
  /**
   * The text shown in place of the list when the typed text matches no country.
   */
  noOptionsMessage?: string;
  /**
   * The accessible name of the button that clears the field.
   */
  clearButtonLabel?: string;
};

const Flag = ({ code, alt, className }: { code: Country['code']; alt: string; className: string }) => (
  <img
    src={`https://flagcdn.com/h20/${code.toLowerCase()}.png`}
    srcSet={`https://flagcdn.com/h40/${code.toLowerCase()}.png 2x`}
    alt={alt}
    className={className}
  />
);

/**
 * The combobox variant of the CountryPicker: a text field that filters an inline list of countries,
 * in place of the trigger button and modal.
 */
const CountryPickerComboBox = ({
  labelText,
  ariaLabel = labelText,
  listLabel,
  hasError = false,
  errorMsg,
  inputName,
  noOptionsMessage,
  clearButtonLabel = 'Clear',
  baseClassName,
  variantConfig,
}: CountryPickerComboBoxProps) => {
  const { isPhone, value } = variantConfig;

  // The option value is the country name in both modes. ComboBox selects an option when the typed text
  // equals its value and the field is left, so a country code as the value would turn two letters typed
  // to search ("ge") into a pick (Georgia).
  const [options, countryByName] = useMemo(() => {
    const countryByName = new Map<string, Country>();
    const options = getOrderedCountries().flatMap((group, groupIndex) =>
      group.map((country): ComboBoxOption => {
        countryByName.set(country.name, country);
        return {
          value: country.name,
          label: country.name,
          // Phone mode shows the dial code in the field once a country is picked
          displayValue: isPhone ? `+${getSafeCountryCallingCode(country.code)}` : undefined,
          filterTerms: [country.code],
          group: groupIndex === 0 ? 'prioritized' : 'rest',
        };
      }),
    );
    return [options, countryByName];
  }, [isPhone]);

  // The picker's own value is the country code in phone mode and the name otherwise
  const selectedCountry = isPhone
    ? countries.find((country) => country.code === value)
    : countryByName.get(value ?? '');

  return (
    <ComboBox
      id={`country-picker-${inputName}`}
      className={classNames(`${baseClassName}__combobox`, { [`${baseClassName}__combobox--is-phone`]: isPhone })}
      popoverClassName={classNames(`${baseClassName}__combobox-list`, {
        [`${baseClassName}__combobox-list--is-phone`]: isPhone,
      })}
      labelText={labelText}
      ariaLabelInput={ariaLabel}
      ariaLabelDropdown={listLabel}
      ariaLabelContent={listLabel}
      ariaLabelClear={clearButtonLabel}
      noOptionsMessage={noOptionsMessage}
      // The field holds the picked country's name or dial code, which typing is meant to replace
      selectTextOnClick
      options={options}
      // An empty string keeps the ComboBox controlled while no country is picked
      value={selectedCountry?.name ?? ''}
      onChange={(_, option) => {
        // Typed text that matches no country, or a cleared field, leaves the picked country as it is.
        // ComboBox also re-selects the current option when the field is left, which is not a change.
        const country = countryByName.get(option?.value ?? '');
        if (!country || country.code === selectedCountry?.code) return;
        if (variantConfig.isPhone) variantConfig.onChange(country.code);
        else variantConfig.onChange(country.name);
      }}
      renderOption={(option) => {
        const country = countryByName.get(option.value);
        if (!country) return option.label;
        return (
          <span className={`${baseClassName}__combobox-option`}>
            <Flag code={country.code} alt="" className={`${baseClassName}__combobox-flag`} />
            <span className={`${baseClassName}__combobox-option-name`}>{country.name}</span>
            {isPhone ? <span>{option.displayValue}</span> : null}
          </span>
        );
      }}
      inputAdornment={
        selectedCountry ? (
          <Flag
            code={selectedCountry.code}
            alt={`${selectedCountry.name} flag`}
            className={`${baseClassName}__combobox-flag`}
          />
        ) : undefined
      }
      invalid={hasError}
      invalidText={errorMsg}
    />
  );
};

export default CountryPickerComboBox;
