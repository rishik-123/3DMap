export interface ContactEntry {
  category: string;
  personName: string;
  contact: string;
}

/** Central directory of Saifee Park support contacts. */
export const CONTACT_DIRECTORY: ContactEntry[] = [
  { category: 'Parking Incharge', personName: 'Mulla Huzaifa bhai Mulla Siraj bhai Dahodwala', contact: '9920373552' },
  { category: 'First Aid & Medical Help', personName: 'Dr. Abbasali bhai Akberali bhai Kasarwala', contact: '9098066341' },
  { category: 'Mawaid Incharge', personName: 'Juzer bhai Shaikh Taherali bhai Sodager', contact: '9821150609' },
  { category: 'Lost & Found Incharge', personName: 'Shabbir bhai Jawrawala', contact: '9833026852' },
  { category: 'Wheelchair Assistance', personName: 'Yusuf bhai Shaikh Shabbir bhai Yamani', contact: '9769819001' },
  { category: 'Transport Support', personName: 'Murtaza bhai Ghulamhusain bhai Ginwala', contact: '7738144897' },
  { category: 'Zabhihat Incharge', personName: 'Aliasgar bhai Shaikh Qasimali bhai Manasawala', contact: '9833911071' },
  { category: 'Emergency Support', personName: 'Mulla Burhanuddin bhai Shaikh Siraj bhai Taskeen', contact: '8104725253' },
  { category: 'Helpline', personName: 'Murtaza bhai Siraj bhai Jamboora', contact: '9820478621' },
];
