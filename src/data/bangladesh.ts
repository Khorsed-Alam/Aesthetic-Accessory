export interface BangladeshDivision {
  name: string;
  districts: string[];
}

/**
 * Standard Bangladesh 8 administrative divisions and major districts for customer
 * delivery address selection.
 */
export const BANGLADESH_DIVISIONS: BangladeshDivision[] = [
  {
    name: 'Dhaka',
    districts: [
      'Dhaka',
      'Gazipur',
      'Narayanganj',
      'Narsingdi',
      'Tangail',
      'Manikganj',
      'Munshiganj',
      'Faridpur',
      'Gopalganj',
      'Kishoreganj',
      'Madaripur',
      'Rajbari',
      'Shariatpur',
    ],
  },
  {
    name: 'Chattogram',
    districts: [
      'Chattogram',
      "Cox's Bazar",
      'Cumilla',
      'Brahmanbaria',
      'Chandpur',
      'Feni',
      'Lakshmipur',
      'Noakhali',
      'Bandarban',
      'Khagrachhari',
      'Rangamati',
    ],
  },
  {
    name: 'Sylhet',
    districts: ['Sylhet', 'Moulvibazar', 'Habiganj', 'Sunamganj'],
  },
  {
    name: 'Rajshahi',
    districts: [
      'Rajshahi',
      'Bogura',
      'Pabna',
      'Sirajganj',
      'Natore',
      'Naogaon',
      'Chapainawabganj',
      'Joypurhat',
    ],
  },
  {
    name: 'Khulna',
    districts: [
      'Khulna',
      'Jashore',
      'Satkhira',
      'Bagerhat',
      'Kushtia',
      'Jhenaidah',
      'Magura',
      'Chuadanga',
      'Meherpur',
      'Narail',
    ],
  },
  {
    name: 'Barishal',
    districts: ['Barishal', 'Bhola', 'Patuakhali', 'Pirojpur', 'Jhalokathi', 'Barguna'],
  },
  {
    name: 'Rangpur',
    districts: [
      'Rangpur',
      'Dinajpur',
      'Kurigram',
      'Gaibandha',
      'Nilphamari',
      'Lalmonirhat',
      'Panchagarh',
      'Thakurgaon',
    ],
  },
  {
    name: 'Mymensingh',
    districts: ['Mymensingh', 'Jamalpur', 'Netrokona', 'Sherpur'],
  },
];

export function getDistrictsForDivision(divisionName: string): string[] {
  return BANGLADESH_DIVISIONS.find((d) => d.name === divisionName)?.districts ?? [];
}
