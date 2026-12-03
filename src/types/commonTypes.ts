// Published as `@phillips/seldon/types` (see package.json `exports`). Consumers import it to read
// these enums without loading the whole library, so this module must not import anything.
export enum SupportedLanguages {
  en = 'en',
  zh = 'zh',
}

export enum AuctionStatus {
  ready = 'READY',
  live = 'LIVE',
  past = 'PAST',
}

export enum LotStatus {
  ready = 'READY',
  live = 'LIVE',
  past = 'PAST',
}
