export interface BlockCoordinate {
  name: string;
  lgdCode: string;
  lat: number;
  lng: number;
}

// Official TNRD / LGD block codes & HQ coordinates for all 11 Krishnagiri blocks
export const KRISHNAGIRI_BLOCK_COORDS: BlockCoordinate[] = [
  { name: "Bargur", lgdCode: "6510", lat: 12.5413, lng: 78.3604 },
  { name: "Hosur", lgdCode: "6511", lat: 12.7409, lng: 77.8253 },
  { name: "Kaveripattinam", lgdCode: "6512", lat: 12.4217, lng: 78.2164 },
  { name: "Kelamangalam", lgdCode: "6513", lat: 12.6029, lng: 77.8521 },
  { name: "Krishnagiri", lgdCode: "6514", lat: 12.5186, lng: 78.2137 },
  { name: "Mathur", lgdCode: "6515", lat: 12.3826, lng: 78.4122 },
  { name: "Shoolagiri", lgdCode: "6516", lat: 12.6648, lng: 78.0127 },
  { name: "Thally", lgdCode: "6517", lat: 12.5846, lng: 77.6544 },
  { name: "Uthangarai", lgdCode: "6518", lat: 12.2637, lng: 78.5353 },
  { name: "Veppanapalli", lgdCode: "6519", lat: 12.7392, lng: 78.0469 },
  { name: "Anchetty", lgdCode: "306216", lat: 12.354, lng: 77.7221 },
];
