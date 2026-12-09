import { ComponentProps, forwardRef, useEffect, useMemo, useState, type ReactElement } from 'react';
import { getCommonProps } from '../../utils';
import classnames from 'classnames';
import { SupportedLanguages } from '../../types/commonTypes';
import { differenceInDays } from 'date-fns/differenceInDays';
import { differenceInHours } from 'date-fns/differenceInHours';
import { differenceInMilliseconds } from 'date-fns/differenceInMilliseconds';
import { differenceInMinutes } from 'date-fns/differenceInMinutes';
import { differenceInSeconds } from 'date-fns/differenceInSeconds';
import { enUS } from 'date-fns/locale/en-US';
import { zhCN } from 'date-fns/locale/zh-CN';
import { CountdownVariants } from './types';
import { Duration } from './Duration'; // Import the Duration component
import { Text, TextVariants } from '../Text';
import './_countdown.scss';

// You'll need to change the ComponentProps<"htmlelementname"> to match the top-level element of your component
export interface CountdownProps extends ComponentProps<'div'> {
  /**
   * The date the countdown should end
   */
  endDateTime: Date;
  /**
   * Function to modify strings coming from date-fns (Minutes -> Mins etc)
   */
  formatDurationStr?: (duration: string) => string;
  /**
   * Any descriptor to appear below the coundown
   */
  intervalDescription?: string;
  /**
   * Text translation for what the countdown is for
   */
  label?: string;
  /**
   * Locale to use to format date strings
   */
  locale?: SupportedLanguages;
  /**
   * Displays a border below the Countdown if true
   */
  showBottomBorder?: boolean;
  /**
   * Variant of the countdown
   */
  variant?: CountdownVariants;
  /**
   * Function to get the current date time
   */
  getCurrentDateTime?: () => Date | null;
  /**
   * Centers label and durationwithin the countdown row
   */
  centerAlign?: boolean;
}
/**
 * ## Overview
 *
 * Overview of this widget
 *
 * [Figma Link](https://www.figma.com/design/hMu9IWH5N3KamJy8tLFdyV/EASEL-Compendium%3A-Tokens%2C-Components-%26-Patterns?node-id=10850-35410&m=dev)
 *
 * [Storybook Link](https://phillips-seldon.netlify.app/?path=/docs/components-countdown--overview)
 */
const Countdown = forwardRef<HTMLDivElement, CountdownProps>(
  (
    {
      endDateTime,
      formatDurationStr,
      label = 'Lots Close in',
      intervalDescription,
      className,
      locale = 'en',
      showBottomBorder = true,
      variant = CountdownVariants.default,
      getCurrentDateTime = () => new Date(),
      centerAlign = false,
      ...props
    },
    ref,
  ) => {
    const { className: baseClassName, ...commonProps } = getCommonProps(props, 'Countdown');
    const [currentDateTime, setCurrentDateTime] = useState(getCurrentDateTime() || new Date());

    const dateFnsLocale = locale === SupportedLanguages.zh ? zhCN : enUS;

    const timeLeft = {
      days: differenceInDays(endDateTime, currentDateTime) > 0 ? differenceInDays(endDateTime, currentDateTime) : 0,
      hours:
        differenceInHours(endDateTime, currentDateTime) > 0 ? differenceInHours(endDateTime, currentDateTime) % 24 : 0,
      minutes:
        differenceInMinutes(endDateTime, currentDateTime) > 0
          ? differenceInMinutes(endDateTime, currentDateTime) % 60
          : 0,
      seconds:
        (differenceInSeconds(endDateTime, currentDateTime) > 0
          ? differenceInSeconds(endDateTime, currentDateTime) % 60
          : 0) % 60,
    };

    useEffect(() => {
      const timer = setInterval(() => {
        setCurrentDateTime(getCurrentDateTime() || new Date());
      }, 1000);

      return () => clearInterval(timer);
    }, [endDateTime, getCurrentDateTime]);

    const showTimer = useMemo(() => {
      // we use the prop instead of the state variable to avoid hiding the timer when it hits 0
      const currentDateTime = getCurrentDateTime();
      return !!currentDateTime && new Date(endDateTime).getTime() > currentDateTime.getTime();
    }, [endDateTime, getCurrentDateTime]);

    const isClosingTag = differenceInMilliseconds(endDateTime, currentDateTime) <= 3 * 60 * 1000;

    const textVariant = variant === CountdownVariants.sm ? TextVariants.labelSmall : TextVariants.labelMedium;

    const durationGroupContent = [
      timeLeft.days > 0 ? (
        <Duration
          key="days"
          duration={timeLeft}
          unit="days"
          locale={dateFnsLocale}
          formatDurationStr={formatDurationStr}
          textVariant={textVariant}
        />
      ) : null,
      timeLeft.days > 0 || timeLeft.hours > 0 ? (
        <Duration
          key="hours"
          duration={timeLeft}
          unit="hours"
          locale={dateFnsLocale}
          formatDurationStr={formatDurationStr}
          textVariant={textVariant}
        />
      ) : null,
      timeLeft.days === 0 ? (
        <Duration
          key="minutes"
          duration={timeLeft}
          unit="minutes"
          locale={dateFnsLocale}
          formatDurationStr={formatDurationStr}
          textVariant={textVariant}
        />
      ) : null,
      timeLeft.days === 0 && timeLeft.hours === 0 ? (
        <Duration
          key="seconds"
          duration={timeLeft}
          unit="seconds"
          locale={dateFnsLocale}
          formatDurationStr={formatDurationStr}
          textVariant={textVariant}
        />
      ) : null,
    ].filter((node): node is ReactElement => node != null);

    return showTimer ? (
      <div
        data-chromatic="ignore"
        {...commonProps}
        className={classnames(baseClassName, className, {
          [`${baseClassName}--compact`]: variant === CountdownVariants.compact,
          [`${baseClassName}--sm`]: variant === CountdownVariants.sm,
          [`${baseClassName}--show-bottom-border`]: showBottomBorder,
          [`${baseClassName}--closing-lot`]: isClosingTag,
          [`${baseClassName}--center-align`]: centerAlign,
        })}
        {...props}
        ref={ref}
      >
        <div className={`${baseClassName}__countdown-container`} role="timer" aria-label={label}>
          <Text variant={textVariant}>{label}</Text>
          {durationGroupContent.length > 0 ? (
            <div className={`${baseClassName}__duration-group`}>{durationGroupContent}</div>
          ) : null}
        </div>
        {variant === CountdownVariants.default ? <span>{intervalDescription}</span> : null}
      </div>
    ) : null;
  },
);

Countdown.displayName = 'Countdown';

export default Countdown;
