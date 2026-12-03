import { useState, useMemo, useRef, useEffect, forwardRef } from 'react';

import Button from '../../components/Button/Button';
import Input from '../../components/Input/Input';
import Modal from '../../components/Modal/Modal';
import Text from '../../components/Text/Text';
import { TextVariants } from '../../components/Text';
import { Country, ModalBaseProps } from './types';
import { countries } from './constants';
import { getSafeCountryCallingCode } from './utils';
import { ButtonVariants } from '../../components/Button/types';
import Icon from '../../components/Icon/Icon';
import { CountryPickerCountryList } from './CountryPickerCountryList';
import './_countryPickerModal.scss';

export type CountryPickerModalProps = {
  /**
   * The title displayed at the top of the modal.
   */
  modalTitle: string;

  /**
   * The label for the search input field.
   */
  searchInputLabel: string;

  /**
   * Placeholder text for the search input field.
   */
  searchInputPlaceholder: string;

  /**
   * Label for the button used to confirm the selection.
   */
  selectButtonLabel: string;

  /**
   * The name attribute for a hidden input field, if applicable.
   */
  inputName?: string;
};

const PRIORITIZED_CODES: readonly Country['code'][] = ['US', 'GB', 'HK', 'CH'];

// Filtering helper
const filterCountries = (list: Country[], filter: string) => {
  if (!filter) return list;
  // Escape regex special characters
  const sanitizedFilter = filter.replace(/[.*?^${}()|[\]\\]/g, '\\$&');
  // Remove + for matching (but keep original for display)
  const pattern = sanitizedFilter.replace(/\+/g, '');
  if (!pattern) return list;
  const f = new RegExp(pattern, 'gi');
  return list.filter((country) => {
    const name = country.name;
    const code = country.code;
    const callingCode = getSafeCountryCallingCode(code);
    const callingCodeNoPlus = callingCode.replace(/\+/g, '');
    return f.test(name) || f.test(code) || f.test(callingCodeNoPlus) || f.test('+' + callingCodeNoPlus);
  });
};

const CountryPickerModal = forwardRef<HTMLDivElement, ModalBaseProps & CountryPickerModalProps>(
  (
    {
      isOpen = false,
      onClose,
      onCloseAutoFocus,
      modalTitle,
      searchInputLabel,
      searchInputPlaceholder,
      selectButtonLabel,
      inputName = 'value',
      baseClassName,
      variantConfig,
    },
    ref,
  ) => {
    const { value: committedValue, onChange, isPhone } = variantConfig;

    // Draft value for modal selection
    const [draftValue, setDraftValue] = useState(committedValue);
    const isPhoneValue = (v?: string): v is Country['code'] => countries.some((country) => country.code === v);

    // Reset draft when modal opens/closes or committed value changes
    useEffect(() => {
      setDraftValue(committedValue);
    }, [isOpen, committedValue]);

    const [filter, setFilter] = useState('');
    const searchInputRef = useRef<HTMLInputElement>(null);
    const selectButtonRef = useRef<HTMLButtonElement>(null);
    const listRef = useRef<HTMLDivElement>(null);

    // Split out prioritized countries and the rest
    const [prioritized, rest] = useMemo(() => {
      const prioritized = PRIORITIZED_CODES.map((code) => countries.filter((country) => country.code === code)).flat();
      const rest = countries.filter((country) => !PRIORITIZED_CODES.includes(country.code));
      return [
        prioritized, // keep original order for prioritized
        rest.sort((a, b) => a.name.localeCompare(b.name)),
      ];
    }, []);

    // Filtering
    const filteredPrioritized = useMemo(() => filterCountries(prioritized, filter), [prioritized, filter]);

    const filteredRest = useMemo(() => filterCountries(rest, filter), [rest, filter]);

    // Group rest by first letter
    const groupedCountries = useMemo(() => {
      const groups: Record<string, Country[]> = {};
      filteredRest.forEach((country) => {
        const letter = country.name[0].toUpperCase();
        if (!groups[letter]) groups[letter] = [];
        groups[letter].push(country);
      });
      return groups;
    }, [filteredRest]);

    return (
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        // Focus is placed here, once the modal's focus trap is in charge, rather than with `autoFocus` on the
        // input: opened from inside another modal, that modal's trap is still active as the input mounts and
        // pulls focus straight back out, leaving it on the close button.
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          searchInputRef.current?.focus();
        }}
        onCloseAutoFocus={onCloseAutoFocus}
        data-testid="country-picker-modal"
        className={`${baseClassName}__modal`}
        ref={ref}
      >
        <div className={`${baseClassName}__wrapper`}>
          {/* Modal header and search */}
          <div className={`${baseClassName}__header`}>
            <Text variant={TextVariants.headingMedium} className={`${baseClassName}__header-text`}>
              {modalTitle}
            </Text>
            <div className={`${baseClassName}__input-wrapper`}>
              <Input
                id="countrySearch"
                type="search"
                labelText={searchInputLabel}
                hideLabel
                placeholder={searchInputPlaceholder}
                value={filter}
                onChange={(e) => {
                  setFilter(e.target.value);
                }}
                ref={searchInputRef}
                className={`${baseClassName}__input`}
                inputAdornment={
                  <span aria-hidden="true">
                    <Icon icon="Search" width={20} height={20} color="$cta-inactive" />
                  </span>
                }
              />
            </div>
          </div>

          {/* Scrollable country list */}
          <CountryPickerCountryList
            filteredPrioritized={filteredPrioritized}
            groupedCountries={groupedCountries}
            baseClassName={baseClassName}
            modalTitle={modalTitle}
            listRef={listRef}
            variantConfig={variantConfig}
            inputName={inputName}
          />

          {/* Select button pinned at bottom */}
          <div className={`${baseClassName}__button-container`}>
            <Button
              onClick={() => {
                if (!draftValue) return;
                if (isPhone) {
                  if (isPhoneValue(draftValue)) onChange(draftValue);
                } else if (!isPhoneValue(draftValue)) onChange(draftValue);

                onClose?.();
              }}
              className={`${baseClassName}__button`}
              data-testid="country-picker-modal-select-button"
              ref={selectButtonRef}
              type="button"
              variant={ButtonVariants.secondary}
              isDisabled={!draftValue}
            >
              {selectButtonLabel}
            </Button>
          </div>
        </div>
      </Modal>
    );
  },
);

CountryPickerModal.displayName = 'CountryPickerModal';

export default CountryPickerModal;
