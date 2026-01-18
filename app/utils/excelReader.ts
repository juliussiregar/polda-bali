import * as XLSX from 'xlsx';

export interface ExcelRow {
  [key: string]: any;
}

export interface KejahatanData {
  id: string;
  lat: number;
  lng: number;
  jenisKejadian: string; // Curat, Curanmor, Curas
  satker: string;
  tanggal: string;
  jam: string;
  kronologi: string;
  daerah: string;
  label?: string;
}

// Mapping nama polres ke nama file Excel
const POLRES_TO_FILE: Record<string, string> = {
  'Polda Bali': 'DENPASAR', // Default, bisa disesuaikan
  'Polres Denpasar': 'DENPASAR',
  'Polres Badung': 'BADUNG',
  'Polres Gianyar': 'GIANYAR',
  'Polres Tabanan': 'TABANAN',
  'Polres Buleleng': 'BULELENG',
  'Polres Karangasem': 'KARANG',
  'Polres Klungkung': 'KLUNGKUNG',
  'Polres Jembrana': 'JEMBRANA',
  'Polres Bangli': 'BANGLI',
};

// Mapping file Excel ke nama daerah
const FILE_TO_REGION: Record<string, string> = {
  'DENPASAR': 'Denpasar',
  'BADUNG': 'Badung',
  'GIANYAR': 'Gianyar',
  'TABANAN': 'Tabanan',
  'BULELENG': 'Buleleng',
  'KARANG': 'Karangasem',
  'KLUNGKUNG': 'Klungkung',
  'JEMBRANA': 'Jembrana',
  'BANGLI': 'Bangli',
};

// List semua file Excel yang ada
const EXCEL_FILES = [
  'BADUNG-2026-01-17T044823Z.xlsx',
  'BANGLI-2026-01-17T044819Z.xlsx',
  'BULELENG-2026-01-17T044655Z.xlsx',
  'DENPASAR-2026-01-17T044556Z.xlsx',
  'GIANYAR-2026-01-17T044602Z.xlsx',
  'JEMBRANA-2026-01-17T044702Z.xlsx',
  'KARANG-2026-01-17T044631Z.xlsx',
  'KLUNGKUNG-2026-01-17T044624Z.xlsx',
  'TABANAN-2026-01-17T044814Z.xlsx',
];

export async function readExcelFile(filePath: string): Promise<ExcelRow[]> {
  try {
    const response = await fetch(filePath);
    if (!response.ok) {
      throw new Error(`Failed to fetch ${filePath}: ${response.statusText}`);
    }
    const arrayBuffer = await response.arrayBuffer();
    const workbook = XLSX.read(arrayBuffer, { type: 'array' });
    
    // Ambil sheet pertama
    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];
    
    // Convert ke JSON
    const data = XLSX.utils.sheet_to_json(worksheet);
    return data as ExcelRow[];
  } catch (error) {
    console.error(`Error reading Excel file ${filePath}:`, error);
    return [];
  }
}

export function parseKejahatanData(
  rows: ExcelRow[],
  region: string
): KejahatanData[] {
  const data: KejahatanData[] = [];
  
  rows.forEach((row, index) => {
    // Helper function untuk mencari kolom dengan berbagai variasi nama
    const getValue = (variations: string[]): string => {
      for (const variation of variations) {
        if (row[variation] !== undefined && row[variation] !== null && row[variation] !== '') {
          return String(row[variation]).trim();
        }
      }
      return '';
    };

    // Helper function untuk parse float dengan handle koma sebagai separator desimal
    const parseCoordinate = (value: string): number => {
      if (!value) return NaN;
      
      // Remove whitespace
      let cleanedValue = String(value).trim();
      
      // Handle format Indonesia/Eropa: koma sebagai separator desimal
      // Jika ada koma dan tidak ada titik, replace koma dengan titik
      if (cleanedValue.includes(',') && !cleanedValue.includes('.')) {
        cleanedValue = cleanedValue.replace(',', '.');
      }
      // Jika ada koma dan titik, kemungkinan koma adalah thousand separator
      // Contoh: "115,216.7" -> "115216.7" atau "-8,65" -> "-8.65"
      else if (cleanedValue.includes(',') && cleanedValue.includes('.')) {
        // Jika koma di posisi lebih akhir dari titik, koma adalah separator desimal
        const commaPos = cleanedValue.lastIndexOf(',');
        const dotPos = cleanedValue.lastIndexOf('.');
        if (commaPos > dotPos) {
          // Koma adalah separator desimal, hapus titik (thousand separator)
          cleanedValue = cleanedValue.replace(/\./g, '').replace(',', '.');
        } else {
          // Titik adalah separator desimal, hapus koma (thousand separator)
          cleanedValue = cleanedValue.replace(/,/g, '');
        }
      }
      
      return parseFloat(cleanedValue);
    };

    // Ambil data dari kolom sesuai struktur Excel dengan berbagai variasi nama
    const latStr = getValue(['LATITUDE', 'latitude', 'Latitude', 'Lintang', 'lintang']);
    const lngStr = getValue(['LONGITUDE', 'longitude', 'Longitude', 'Bujur', 'bujur']);
    const lat = parseCoordinate(latStr);
    const lng = parseCoordinate(lngStr);
    const jenisKejadian = getValue(['JENIS KEJADIAN', 'Jenis Kejadian', 'JENIS_KEJADIAN', 'jenis kejadian', 'Jenis_Kejadian']);
    const satker = getValue(['SATKER', 'Satker', 'satker']);
    const tanggal = getValue(['TANGGAL', 'Tanggal', 'tanggal']);
    const jam = getValue(['JAM', 'Jam', 'jam']);
    const kronologi = getValue(['KRONOLOGI', 'Kronologi', 'kronologi']);
    
    // Skip jika tidak ada koordinat yang valid atau di luar range yang valid
    // Latitude harus antara -90 dan 90
    // Longitude harus antara -180 dan 180
    if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      console.warn(`Invalid coordinates at row ${index}: lat=${latStr}, lng=${lngStr} (parsed: lat=${lat}, lng=${lng})`);
      return;
    }
    
    // Validasi jenis kejadian
    if (!['Curat', 'Curanmor', 'Curas'].includes(jenisKejadian)) {
      console.warn(`Unknown jenis kejadian: ${jenisKejadian} at row ${index}`);
    }
    
    data.push({
      id: `${region.toLowerCase()}-${index}`,
      lat,
      lng,
      jenisKejadian,
      satker,
      tanggal,
      jam,
      kronologi,
      daerah: region,
      label: `${jenisKejadian} - ${satker}`,
    });
  });
  
  return data;
}

export async function loadKejahatanByRegion(regionName: string): Promise<KejahatanData[]> {
  // Cari file Excel berdasarkan nama polres
  const filePrefix = POLRES_TO_FILE[regionName];
  if (!filePrefix) {
    console.warn(`No Excel file found for region: ${regionName}`);
    return [];
  }
  
  // Cari file yang sesuai
  const fileName = EXCEL_FILES.find(file => file.startsWith(filePrefix));
  if (!fileName) {
    console.warn(`Excel file not found for prefix: ${filePrefix}`);
    return [];
  }
  
  const rows = await readExcelFile(`/${fileName}`);
  const region = FILE_TO_REGION[filePrefix] || regionName;
  return parseKejahatanData(rows, region);
}

export async function loadAllKejahatanData(): Promise<KejahatanData[]> {
  const allData: KejahatanData[] = [];
  
  for (const fileName of EXCEL_FILES) {
    const filePrefix = fileName.split('-')[0];
    const region = FILE_TO_REGION[filePrefix];
    
    if (region) {
      const rows = await readExcelFile(`/${fileName}`);
      const data = parseKejahatanData(rows, region);
      allData.push(...data);
    }
  }
  
  return allData;
}

export function getJenisKejadianColor(jenisKejadian: string): string {
  switch (jenisKejadian) {
    case 'Curat':
      return '#ef4444'; // Red
    case 'Curanmor':
      return '#f59e0b'; // Orange
    case 'Curas':
      return '#dc2626'; // Dark Red
    default:
      return '#6b7280'; // Gray
  }
}

export function getJenisKejadianIcon(jenisKejadian: string): string {
  switch (jenisKejadian) {
    case 'Curat':
      return '💰'; // Icon untuk Curat (pencurian)
    case 'Curanmor':
      return '🏍️'; // Icon untuk Curanmor (pencurian kendaraan bermotor)
    case 'Curas':
      return '🔪'; // Icon untuk Curas (pencurian dengan kekerasan)
    default:
      return '📍';
  }
}
