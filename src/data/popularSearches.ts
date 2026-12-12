export interface PopularSearchItem {
  id: string;
  label: string;
  subtitle: string;
  targetPlaceId: string;
  enabled: boolean;
}

/**
 * Top 3 Popular Searches shown in the search dropdown.
 * Edit slot `popular-3` (`enabled: true`, `label`, `subtitle`, `targetPlaceId`)
 * whenever a third popular search destination is confirmed.
 */
export const POPULAR_SEARCHES: readonly PopularSearchItem[] = [
  {
    id: 'popular-1',
    label: 'Ladies Mawaid – Burj Burhan / Gents Mawaid',
    subtitle: 'Badri Mohalla · Burj Burhan',
    targetPlaceId: 'BADRI_Burj_Burhan',
    enabled: true,
  },
  {
    id: 'popular-2',
    label: 'Mawaid – Taheri Building / Saifee Building',
    subtitle: 'Saifee Mohalla · Al Taheri',
    targetPlaceId: 'SAIFEE_Al_Taheri',
    enabled: true,
  },
  {
    id: 'popular-3',
    label: '',
    subtitle: '',
    targetPlaceId: '',
    enabled: false,
  },
];
