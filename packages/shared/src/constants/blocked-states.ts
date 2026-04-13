export const BLOCKED_STATES = [
  { name: 'Telangana', code: 'TG', reason: 'Telangana Gaming Act 2017' },
  { name: 'Andhra Pradesh', code: 'AP', reason: 'AP Gaming Amendment 2020' },
  { name: 'Assam', code: 'AS', reason: 'Assam Game and Betting Act' },
  { name: 'Tamil Nadu', code: 'TN', reason: 'TN Online Gaming Regulation Act 2025' },
  { name: 'Meghalaya', code: 'ML', reason: 'Meghalaya Regulation of Gaming Act 2021' },
  { name: 'Nagaland', code: 'NL', reason: 'Nagaland Online Games of Skill Act 2016' },
] as const;

export type BlockedStateCode = (typeof BLOCKED_STATES)[number]['code'];
