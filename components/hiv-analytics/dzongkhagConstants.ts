export type DzongkhagGridRow = {
  dzongkhag: string;
  region: string;
  national_male: string;
  national_female: string;
  lhaksam_male: string;
  lhaksam_female: string;
};

export type EditableCol =
  | 'national_male'
  | 'national_female'
  | 'lhaksam_male'
  | 'lhaksam_female';

export const EDITABLE_COLS: EditableCol[] = [
  'national_male',
  'national_female',
  'lhaksam_male',
  'lhaksam_female',
];

export const DZONGKHAG_LIST: { dzongkhag: string; region: string }[] = [
  { dzongkhag: 'Bumthang', region: 'Central' },
  { dzongkhag: 'Chukha', region: 'Western' },
  { dzongkhag: 'Dagana', region: 'Central' },
  { dzongkhag: 'Gasa', region: 'Western' },
  { dzongkhag: 'Haa', region: 'Western' },
  { dzongkhag: 'Lhuentse', region: 'Eastern' },
  { dzongkhag: 'Mongar', region: 'Eastern' },
  { dzongkhag: 'Paro', region: 'Western' },
  { dzongkhag: 'Pemagatshel', region: 'Eastern' },
  { dzongkhag: 'Punakha', region: 'Western' },
  { dzongkhag: 'Samdrup Jongkhar', region: 'Eastern' },
  { dzongkhag: 'Samtse', region: 'Western' },
  { dzongkhag: 'Sarpang', region: 'Southern' },
  { dzongkhag: 'Thimphu', region: 'Western' },
  { dzongkhag: 'Trashigang', region: 'Eastern' },
  { dzongkhag: 'Trashiyangtse', region: 'Eastern' },
  { dzongkhag: 'Trongsa', region: 'Central' },
  { dzongkhag: 'Tsirang', region: 'Central' },
  { dzongkhag: 'Wangdue Phodrang', region: 'Western' },
  { dzongkhag: 'Zhemgang', region: 'Central' },
  { dzongkhag: 'India,USA,Aus', region: 'Abroad' },
];
