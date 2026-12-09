import * as Popover from '@radix-ui/react-popover';
import classnames from 'classnames';
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from 'cmdk';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as iconComponents from '../../assets/formatted';
import { getCommonProps, useNormalizedInputProps } from '../../utils';
import IconButton from '../IconButton/IconButton';
import { ButtonVariants } from '../Button/types';
import { ComboBoxOption } from './types';
import { usePrevious } from '../../utils/usePrevious';
import { useOnClickOutsideRef } from '../../utils/useOnClickOutsideRef';
import { Text, TextVariants } from '../Text';
// `.seldon-input__validation`, which useNormalizedInputProps emits for the invalid/warn message,
// is defined in Input's stylesheet rather than ComboBox's.
import '../Input/_input.scss';
import './_combobox.scss';

export interface ComboBoxProps {
  /**
   * Boolean to specify whether you want the underlying label to be visually hidden
   */
  hideLabel?: boolean;
  /**
   * List of options to be displayed in the ComboBox.
   */
  options: ComboBoxOption[];
  /**
   * Unique id for the ComboBox.
   */
  id: string;
  /**
   * Optional className for custom styling.
   */
  className?: string;
  /**
   * Label for the ComboBox.
   */
  labelText: string;
  /**
   * Optional placeholder text for the input.
   */
  placeholder?: string;
  /**
   * Name attribute for form submission
   */
  name?: string;
  /**
   * Value for the selected option for controlled usage.
   */
  value?: string;
  /**
   * Handler for value changes for controlled usage
   */
  onChange?: (value: string, option: ComboBoxOption | null) => void;
  /**
   * Function to render custom option content
   * Similar to MUI's renderOption
   */
  renderOption?: (option: ComboBoxOption) => React.ReactNode;
  /**
   * Sets the invalid state of the input
   * @default false
   */
  invalid?: boolean;
  /**
   * Text to display when input is invalid
   */
  invalidText?: string;
  /**
   * aria-label optional input label
   */
  ariaLabelInput?: string;
  /**
   * aria-label for the clear button
   */
  ariaLabelClear?: string;
  /**
   * aria-label for the dropdown button
   */
  ariaLabelDropdown?: string;
  /**
   * aria-label for content
   */
  ariaLabelContent?: string;
  /**
   * popoverContainer ref for the ComboBox
   */
  popoverContainerRef?: React.RefObject<HTMLElement | null>;
  /**
   * No options message translation
   * @default "No Options."
   */
  noOptionsMessage?: string;

  /**
   * Handler called when the combobox loses focus
   */
  onBlur?: React.FocusEventHandler<HTMLDivElement>;

  /**
   * Number of characters required in the input before the dropdown options are shown.
   * @default 0
   */
  countOfCharsBeforeDropdown?: number;

  /**
   * Optional content shown before the input text, sized for an icon or a flag
   */
  inputAdornment?: React.ReactNode;

  /**
   * Optional className for the dropdown list, which renders in a portal outside the ComboBox element
   */
  popoverClassName?: string;

  /**
   * Select the input's text when a click lands on a field that shows its selected option, so that typing
   * replaces the text instead of adding to it.
   * @default false
   */
  selectTextOnClick?: boolean;
}
/**
 * ## Overview
 *
 * This is a ComboBox component that allows users to select from a list of options or enter a custom value.
 *
 * [Figma Link](https://www.figma.com/design/rIefa3bRPyZbZmtyV9PSQv/My-Account?node-id=1-3&p=f&m=dev)
 *
 * [Storybook Link](https://phillips-seldon.netlify.app/?path=/docs/components-comboBox--overview)
 */
const ComboBox = React.forwardRef<HTMLDivElement, ComboBoxProps>(function ComboBox(
  {
    options = [],
    className,
    id,
    labelText,
    placeholder,
    name,
    value: externalValue,
    onChange,
    onBlur,
    renderOption,
    ariaLabelDropdown,
    ariaLabelInput,
    ariaLabelClear,
    ariaLabelContent,
    hideLabel = false,
    popoverContainerRef,
    noOptionsMessage = 'No Options.',
    invalid = false,
    invalidText,
    countOfCharsBeforeDropdown = 0,
    inputAdornment,
    popoverClassName,
    selectTextOnClick = false,
    ...props
  },
  ref,
) {
  const { className: baseClassName, ...commonProps } = getCommonProps({ id }, 'ComboBox');
  const DropdownIcon = iconComponents['ChevronDown'];
  const CloseIcon = iconComponents['CloseX'];
  const inputProps = useNormalizedInputProps({
    id,
    invalid,
    invalidText,
    type: 'text',
  });

  const [isOpen, setIsOpen] = useState(false);
  const [internalValue, setInternalValue] = useState('');
  const previousExternalValue = usePrevious(externalValue);
  const getOptionLabel = useCallback((option: ComboBoxOption) => option.label || option.value, []);
  /**
   * to support setting an input display value that's different from the label from a selected option
   */
  const [inputValue, setInputValue] = useState(() => {
    if (externalValue !== undefined) {
      const option = options.find((opt) => opt.value === externalValue);
      return option ? option.displayValue || getOptionLabel(option) : '';
    }
    return ''; // default to empty if uncontrolled
  });

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const justSelectedRef = useRef(false);
  const selectedOptionRef = useRef<HTMLDivElement>(null);

  const memoizedGetOptionLabel = useCallback((option: ComboBoxOption) => getOptionLabel(option), [getOptionLabel]);

  // Determine if component is controlled
  const isValueControlled = externalValue !== undefined;

  // Use either controlled or uncontrolled values
  const value = isValueControlled ? externalValue : internalValue;

  // Find the selected option based on value
  const selectedOption = useMemo(() => {
    return options.find((option) => option.value === value) || null;
  }, [options, value]);

  const selectedOptionDisplayValue = useMemo(() => {
    return selectedOption ? selectedOption.displayValue || memoizedGetOptionLabel(selectedOption) : '';
  }, [selectedOption, memoizedGetOptionLabel]);

  // The option the arrow keys are on, which Enter picks. Left to itself cmdk starts on the first option,
  // so Enter on a list that was only opened would replace the selected option with the first one.
  // Set while rendering, not in an effect, so the list never mounts with the first option highlighted.
  const [highlightedValue, setHighlightedValue] = useState('');
  const [wasOpen, setWasOpen] = useState(false);
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    if (isOpen) {
      setHighlightedValue(selectedOption?.value ?? '');
    }
  }

  // Keep the input text in step when the parent changes a controlled value, so a later commit
  // (outside click, Tab, Escape) doesn't re-select the old text and undo the parent's change.
  useEffect(() => {
    if (isValueControlled && selectedOption) {
      setInputValue(selectedOptionDisplayValue);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sync only when the value or its display text changes
  }, [externalValue, selectedOptionDisplayValue]);

  // Filtering with support for filterTerms and getOptionLabel
  const filteredOptions = useMemo(() => {
    if (!inputValue) {
      return options;
    }

    if (selectedOption && inputValue === selectedOptionDisplayValue) {
      return options; // return all options if input matches the selected option's display value
    }

    const searchTerm = inputValue.toLowerCase().trim();

    return options.filter((option) => {
      const labelMatch = memoizedGetOptionLabel(option).toLowerCase().includes(searchTerm);

      const valueMatch = option.value.toLowerCase().includes(searchTerm);

      const displayValueMatch = option.displayValue?.toLowerCase().includes(searchTerm) || false;

      let filterTermsMatch = false;
      if (option.filterTerms && option.filterTerms.length > 0) {
        filterTermsMatch = option.filterTerms.some((term) => term.toLowerCase().includes(searchTerm));
      }

      return labelMatch || valueMatch || displayValueMatch || filterTermsMatch;
    });
  }, [inputValue, selectedOptionDisplayValue, selectedOption, memoizedGetOptionLabel, options]);

  const handleOpen = useCallback(
    (isOpen: boolean, newValue?: string) => {
      // we only have newValue if the value is being actively typed, otherwise use the inputValue to determine
      const hasMetMinimumCharacterCount = (newValue?.length || inputValue.length) >= countOfCharsBeforeDropdown;

      if (!isOpen || (isOpen && hasMetMinimumCharacterCount)) {
        setIsOpen(isOpen);
      }
      if (isOpen && selectedOption && filteredOptions.length > 5) {
        /**
         * Wait for dropdown to render before scrolling
         * to ensure the selected option is visible
         */
        requestAnimationFrame(() => {
          if (selectedOptionRef.current) {
            selectedOptionRef.current.scrollIntoView({
              block: 'nearest',
              behavior: 'auto',
            });
          }
        });
      }
    },
    [countOfCharsBeforeDropdown, inputValue.length, selectedOption, filteredOptions.length],
  );

  // Handle option selection
  const handleOptionSelect = useCallback(
    (option: ComboBoxOption) => {
      // Update internal state if uncontrolled
      if (!isValueControlled) {
        setInternalValue(option.value);
      }

      // Update input display value
      const displayText = option.displayValue || memoizedGetOptionLabel(option);
      setInputValue(displayText);

      // Call external onChange
      if (onChange) {
        onChange(option.value, option);
      }

      // Close dropdown
      handleOpen(false);

      // Focus input after selection
      justSelectedRef.current = true;
      requestAnimationFrame(() => {
        justSelectedRef.current = false;
      });
    },
    [isValueControlled, onChange, handleOpen, memoizedGetOptionLabel],
  );

  // Handle clearing the input
  const handleClear = (e: React.MouseEvent<HTMLButtonElement>) => {
    handleOpen(false);
    // don't reopen the dropdown when cleared
    justSelectedRef.current = true;
    // stop the popover trigger from reopening dropdown
    e.preventDefault();
    e.stopPropagation();

    // Call onChange with empty values
    if (onChange && isValueControlled) {
      onChange('', null);
    }
    setInputValue('');
    // Focus the container
    inputRef.current?.focus();
    requestAnimationFrame(() => {
      justSelectedRef.current = false;
    });
  };

  // Handle toggling the dropdown
  const handleToggleDropdown = () => {
    setIsOpen(!isOpen);
    inputRef.current?.focus();
  };

  const handleInputChange = (newValue: string) => {
    // Always update display value
    setInputValue(newValue);

    // Open dropdown when we have matching options
    if (newValue !== '' && filteredOptions.length > 0) {
      handleOpen(true, newValue);
    }
  };

  const inputDisplayValue = useMemo(() => {
    /**
     * calculate initial input value if the externalValue or options wasn't set when the setState was called to support lazy loading
     * Check selectedOption because if the inputText has been changed and it doesn't match this means we're in the process of editing
     */
    if (isValueControlled) {
      // Handle if the external value was changed OUTSIDE of the Combobox interaction
      if (externalValue !== previousExternalValue) {
        if (!selectedOption) {
          return inputValue;
        }
        const displayText = selectedOptionDisplayValue;
        return displayText;
      } else if (selectedOption) {
        const displayText = selectedOptionDisplayValue;
        // If displayText doesn't equal inputValue this means the user is in progress of typing in the input
        return displayText !== inputValue ? inputValue : displayText;
      } else {
        return inputValue;
      }
    }
    return inputValue;
  }, [isValueControlled, inputValue, externalValue, previousExternalValue, selectedOption, selectedOptionDisplayValue]);

  // Only while the field shows its selected option: text the user is editing keeps the caret a click gives it
  const selectsTextOnClick =
    selectTextOnClick && selectedOption !== null && inputDisplayValue === selectedOptionDisplayValue;

  /**
   * Triggered when changing inputText but leaving the field without selecting a new value should reset to the previous selected option
   */
  const resetInputDisplayValueIfNoMatch = (matchedOption?: ComboBoxOption | null) => {
    // Uncontrolled: a match was just selected, so resetting to the previous option would undo it.
    // Controlled: still reset; the sync effect shows the new option only once the parent accepts it.
    if (matchedOption && !isValueControlled) {
      return;
    }
    if (selectedOption) {
      const displayText = selectedOptionDisplayValue;
      if (displayText !== inputDisplayValue) {
        setInputValue(displayText);
      }
    } else {
      // clear the input if no option was selected
      setInputValue('');
    }
  };

  const selectOptionIfExactMatch = useCallback(() => {
    // Check if input value matches any option
    const matchedOption = options.filter((option) => {
      const optionLabel = memoizedGetOptionLabel(option).toLowerCase();
      const optionValue = option.value.toLowerCase();
      const optionDisplay = option.displayValue?.toLowerCase();
      const inputLower = inputValue.toLowerCase();

      return optionLabel === inputLower || optionValue === inputLower || optionDisplay === inputLower;
    });

    if (matchedOption.length === 1) {
      // If exact match found, select it
      handleOptionSelect(matchedOption[0]);
      return matchedOption[0];
    }
    return null;
  }, [inputValue, options, handleOptionSelect, memoizedGetOptionLabel]);

  // Handle clicks outside the component
  useOnClickOutsideRef(containerRef, (event) => {
    // A closed, unedited ComboBox has nothing to commit or reset, so skip it. Otherwise every
    // closed ComboBox would re-select its current option (and call onChange) on any click on the page.
    if (!isOpen && inputValue === selectedOptionDisplayValue) {
      return;
    }
    // Don't handle clicks on dropdown items or the input itself
    if (
      (event.target as HTMLElement).closest(`.${baseClassName}__item`) ||
      (event.target as HTMLElement).closest(`.${baseClassName}__content`) ||
      containerRef.current?.contains(event.target as Node) ||
      event.target === containerRef.current
    ) {
      return;
    } else {
      resetInputDisplayValueIfNoMatch(selectOptionIfExactMatch());
      // Close dropdown
      handleOpen(false);
    }
  });

  return (
    <div ref={ref} className={classnames(baseClassName, className)} id={id} {...commonProps} {...props}>
      {/* Hidden input for form integration */}
      {name && (
        <input
          type="hidden"
          name={name}
          id={name}
          value={value || ''}
          ref={(el) => {
            // If ref is a callback ref, forward it to the hidden input
            if (typeof ref === 'function' && el) {
              ref(el);
            }
          }}
        />
      )}
      <div ref={containerRef} className={`${baseClassName}__wrapper`}>
        <Text
          element="label"
          variant={TextVariants.labelMedium}
          // @ts-expect-error this is actually a label element
          htmlFor={`${id}-input`}
          className={classnames(`${baseClassName}__label`, {
            [`${baseClassName}__label--hidden`]: hideLabel,
            [`${baseClassName}__label--invalid`]: invalid,
          })}
          data-testid={`${id}-label`}
        >
          {labelText}
        </Text>

        <Command
          loop
          value={highlightedValue}
          onValueChange={setHighlightedValue}
          onKeyDown={(e) => {
            setTimeout(() => {
              if (e.key === 'Escape') {
                handleOpen(false);
              }
            }, 0);
          }}
          shouldFilter={false}
          className={`${baseClassName}__command-wrapper`}
        >
          <Popover.Root open={isOpen} modal={false}>
            <Popover.Trigger asChild>
              <div
                className={classnames(`${baseClassName}__input-wrapper`, {
                  [`${baseClassName}__input-wrapper--invalid`]: invalid,
                })}
                role="combobox"
                aria-haspopup="listbox"
                aria-label={labelText}
              >
                {inputAdornment ? (
                  <span className={`${baseClassName}__adornment`} data-testid={`${id}-adornment`}>
                    {inputAdornment}
                  </span>
                ) : null}
                {/** this input doesn't get used by the form it's just for display **/}
                <CommandInput
                  id={`${id}-input`}
                  placeholder={placeholder}
                  value={inputDisplayValue}
                  onValueChange={handleInputChange}
                  tabIndex={0}
                  onFocus={() => {
                    if (filteredOptions.length > 0 && !justSelectedRef.current && !isOpen) {
                      handleOpen(true);
                    }
                  }}
                  onMouseDown={(e) => {
                    // A press on text that is already selected (a second click on the focused field) is held
                    // by some browsers as a possible drag and collapsed to a caret on release, after the click
                    // event, which would undo the select() below. Cancelling the press leaves the text alone.
                    if (selectsTextOnClick && document.activeElement === e.currentTarget) {
                      e.preventDefault();
                    }
                  }}
                  onClick={(e) => {
                    handleOpen(true);
                    e.preventDefault();
                    // Focus the input to allow typing because when the Popover opens it steals focus
                    e.currentTarget.focus();
                    // On the click, not on focus: a browser puts the caret where the pointer went down after
                    // the focus event. Text the user is editing is left alone, so a click can still place the caret.
                    if (selectsTextOnClick) {
                      e.currentTarget.select();
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Tab') {
                      handleOpen(false);
                      resetInputDisplayValueIfNoMatch(selectOptionIfExactMatch());
                    } else if (e.key === 'Enter' && !isOpen) {
                      // Only handle Enter when dropdown is closed
                      // Always allow submitting the current input value
                      if (onChange) {
                        onChange(inputValue, null);
                      }
                      // If exactly one match, select it
                      if (filteredOptions.length === 1) {
                        handleOptionSelect(filteredOptions[0]);
                      }
                    } else if (e.key === 'Escape') {
                      handleOpen(false);
                      e.preventDefault();
                      resetInputDisplayValueIfNoMatch(selectOptionIfExactMatch());
                    } else if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !isOpen) {
                      if (filteredOptions.length > 0) {
                        handleOpen(true);
                        e.preventDefault();
                      }
                    }
                  }}
                  onBlur={onBlur}
                  className={classnames(`${baseClassName}__input`, {
                    [`${baseClassName}__input--invalid`]: invalid,
                    [`${baseClassName}__input--has-adornment`]: !!inputAdornment,
                  })}
                  aria-label={ariaLabelInput}
                  aria-controls={`${id}-content`}
                  data-testid={`${id}-input`}
                  ref={inputRef}
                />

                {/* Clear button */}
                {inputValue && (
                  <IconButton
                    className={`${baseClassName}__close-button`}
                    data-testid={`${id}-clear-button`}
                    onClick={handleClear}
                    aria-label={ariaLabelClear}
                    tabIndex={-1}
                    variant={ButtonVariants.tertiary}
                  >
                    <CloseIcon
                      color="currentColor"
                      height={18}
                      width={18}
                      className={`${baseClassName}__icon-button`}
                    />
                  </IconButton>
                )}

                {/* Dropdown toggle button */}
                <IconButton
                  aria-label={ariaLabelDropdown}
                  className={classnames(`${baseClassName}__dropdown-button`, {
                    [`${baseClassName}__dropdown-button--open`]: isOpen,
                  })}
                  onClick={handleToggleDropdown}
                  data-testid={`${id}-dropdown`}
                  tabIndex={-1}
                  variant={ButtonVariants.tertiary}
                >
                  <DropdownIcon
                    color="currentColor"
                    height={18}
                    width={18}
                    className={`${baseClassName}__icon-button`}
                    title={ariaLabelDropdown ? ariaLabelDropdown : `${id}-dropdown`}
                  />
                </IconButton>
              </div>
            </Popover.Trigger>

            {/* The dropdown content */}
            {isOpen && (
              <Popover.Portal container={popoverContainerRef?.current || document.body}>
                <Popover.Content
                  id={`${id}-content`}
                  // Radix gives every popover the dialog role, but this one only wraps the listbox: focus stays
                  // in the input, and a ComboBox inside a Modal must not read as a second dialog. The listbox
                  // inside is the popup that aria-haspopup="listbox" announces, so it carries the label.
                  role="presentation"
                  className={classnames(`${baseClassName}__content`, popoverClassName)}
                  side="bottom"
                  sideOffset={-5}
                  align="start"
                  alignOffset={0}
                  // A Modal or Drawer cancels wheel and touch scrolling outside its own element, and this list is
                  // in a portal outside it. Stopping the events here keeps them from the document listener that
                  // would cancel them, so the list still scrolls.
                  onWheel={(event) => event.stopPropagation()}
                  onTouchMove={(event) => event.stopPropagation()}
                  onFocus={() => {
                    // Popover keeps trying to steal focus when it opens from our input so this fixes that
                    if (document.activeElement !== inputRef.current) {
                      inputRef.current?.focus();
                    }
                  }}
                  style={{
                    width: containerRef.current?.offsetWidth || '100%',
                  }}
                >
                  <CommandList className={`${baseClassName}__list`} label={ariaLabelContent}>
                    {filteredOptions.length > 0 ? (
                      <CommandGroup className={`${baseClassName}__group`}>
                        {filteredOptions.map((option, index) => (
                          <React.Fragment key={option.value}>
                            {index > 0 && option.group !== filteredOptions[index - 1].group ? (
                              <div role="separator" className={`${baseClassName}__separator`} />
                            ) : null}
                            <CommandItem
                              className={classnames(`${baseClassName}__item`, {
                                [`${baseClassName}__item--selected`]: selectedOption?.value === option.value,
                              })}
                              value={option.value}
                              onSelect={() => handleOptionSelect(option)}
                              {...(selectedOption?.value === option.value ? { ref: selectedOptionRef } : {})}
                            >
                              {renderOption ? renderOption(option) : memoizedGetOptionLabel(option)}
                            </CommandItem>
                          </React.Fragment>
                        ))}
                      </CommandGroup>
                    ) : (
                      <div className={`${baseClassName}__no-options`}>{noOptionsMessage}</div>
                    )}
                  </CommandList>
                </Popover.Content>
              </Popover.Portal>
            )}
          </Popover.Root>
        </Command>

        {/* Invalid message */}
        {inputProps.validation ? (
          inputProps.validation
        ) : (
          <p className={classnames(`${baseClassName}__empty-validation`)}>&nbsp;</p>
        )}
      </div>
    </div>
  );
});

ComboBox.displayName = 'ComboBox';

export default ComboBox;
