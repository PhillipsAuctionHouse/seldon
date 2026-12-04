import { type CountryCode, getCountryCallingCode } from 'libphonenumber-js';
import { countries } from './constants';
import { Country } from './types';

const SPECIAL_CALLING_CODES: Record<string, string> = {
  GS: '500', // South Georgia and the South Sandwich Islands
  // Add more special cases here as needed
};

export const getSafeCountryCallingCode = (countryCode: CountryCode | string): string => {
  if (SPECIAL_CALLING_CODES[countryCode]) {
    return SPECIAL_CALLING_CODES[countryCode];
  }
  return String(getCountryCallingCode(countryCode as CountryCode));
};

const PRIORITIZED_CODES: readonly Country['code'][] = ['US', 'GB', 'HK', 'CH'];

/**
 * The order every picker lists countries in: the prioritized ones first, in their own order, then the rest by name.
 */
export const getOrderedCountries = (): [prioritized: Country[], rest: Country[]] => [
  PRIORITIZED_CODES.flatMap((code) => countries.filter((country) => country.code === code)),
  countries.filter((country) => !PRIORITIZED_CODES.includes(country.code)).sort((a, b) => a.name.localeCompare(b.name)),
];
