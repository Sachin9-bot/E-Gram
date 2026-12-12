export interface BlockCoordinate {
  name: string;
  lgdCode: string;
  lat: number;
  lng: number;
}

// Verified block headquarters coordinates from krishnagiri_public_data.py
export const KRISHNAGIRI_BLOCK_COORDS: BlockCoordinate[] = [
  { name: "Bargur", lgdCode: "KDP-BLK-01", lat: 12.5413, lng: 78.3604 },
  { name: "Hosur", lgdCode: "KDP-BLK-02", lat: 12.7409, lng: 77.8253 },
  { name: "Kaveripattinam", lgdCode: "KDP-BLK-03", lat: 12.4217, lng: 78.2164 },
  { name: "Kelamangalam", lgdCode: "KDP-BLK-04", lat: 12.6029, lng: 77.8521 },
  { name: "Krishnagiri", lgdCode: "KDP-BLK-05", lat: 12.5186, lng: 78.2137 },
  { name: "Mathur", lgdCode: "KDP-BLK-06", lat: 12.3826, lng: 78.4122 },
  { name: "Shoolagiri", lgdCode: "KDP-BLK-07", lat: 12.6648, lng: 78.0127 },
  { name: "Thally", lgdCode: "KDP-BLK-08", lat: 12.5846, lng: 77.6544 },
  { name: "Uthangarai", lgdCode: "KDP-BLK-09", lat: 12.2637, lng: 78.5353 },
  { name: "Veppanapalli", lgdCode: "KDP-BLK-10", lat: 12.7392, lng: 78.0469 },
];
