import { read, utils } from 'xlsx';

export const readExcelFile = async (file: File): Promise<any[]> => {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const wb = read(arrayBuffer, { type: 'array', raw: false });
    
    if (!wb.SheetNames.length) {
      throw new Error('Excel file contains no sheets');
    }
    
    const ws = wb.Sheets[wb.SheetNames[0]];
    if (!ws) {
      throw new Error('Could not read first sheet');
    }
    
    const jsonData = utils.sheet_to_json(ws, { raw: false });
    if (!Array.isArray(jsonData)) {
      throw new Error('Failed to parse Excel data');
    }
    
    return jsonData;
  } catch (error) {
    console.error('Error reading Excel file:', error);
    throw new Error('Failed to read Excel file. Please ensure the file is a valid Excel spreadsheet.');
  }
};