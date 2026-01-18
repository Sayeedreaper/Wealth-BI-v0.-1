
import { Transaction, BranchProfile, TransactionType, CAPITAL_CATEGORIES, OPERATIONAL_CATEGORIES } from '../types';

const STORAGE_KEY = 'sentinel_finance_data_v1';
const CATEGORIES_KEY = 'sentinel_finance_categories_v1';
const BRANCH_KEY = 'sentinel_finance_branch_v1';

export const saveTransactions = (transactions: Transaction[]): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
  } catch (error) {
    console.error('Failed to save transactions', error);
  }
};

export const loadTransactions = (): Transaction[] => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Failed to load transactions', error);
  }
  return [];
};

export const saveBranchProfile = (profile: BranchProfile): void => {
  try {
    localStorage.setItem(BRANCH_KEY, JSON.stringify(profile));
  } catch (error) {
    console.error('Failed to save branch profile', error);
  }
};

export const loadBranchProfile = (): BranchProfile => {
  try {
    const data = localStorage.getItem(BRANCH_KEY);
    if (data) {
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Failed to load branch profile', error);
  }
  // Default Empty Profile
  return {
    branchName: 'HQ - Sandton',
    country: 'South Africa',
    province: 'Gauteng',
    town: 'Johannesburg',
    departments: ['IT', 'Sales', 'HR', 'Operations', 'Finance'],
    costCenters: ['GL-1001', 'GL-2020', 'GL-3050', 'GL-4100']
  };
};

export const saveCustomCategories = (categories: string[]): void => {
  try {
    localStorage.setItem(CATEGORIES_KEY, JSON.stringify(categories));
  } catch (error) {
    console.error('Failed to save categories', error);
  }
};

export const loadCustomCategories = (): string[] => {
  try {
    const data = localStorage.getItem(CATEGORIES_KEY);
    if (data) {
      return JSON.parse(data);
    }
  } catch (error) {
    console.error('Failed to load categories', error);
  }
  return [];
};

// Generate realistic financial data
export const generateSampleData = (): Transaction[] => {
  const transactions: Transaction[] = [];
  const today = new Date();
  
  for (let i = 0; i < 120; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() - Math.floor(Math.random() * 365));
    const isCapital = Math.random() > 0.7; // 30% Capital, 70% Operational
    
    // Weighted random departments
    const r = Math.random();
    let department = 'General';
    let costCenter = 'GL-0000';
    
    if (r < 0.2) { department = 'IT Services'; costCenter = 'GL-5000'; } 
    else if (r < 0.4) { department = 'Marketing'; costCenter = 'GL-6000'; }
    else if (r < 0.6) { department = 'Operations'; costCenter = 'GL-7000'; }
    else {
        department = `Dept ${Math.floor(Math.random() * 5) + 1}`;
        costCenter = `GL-${Math.floor(Math.random() * 9000) + 1000}`;
    }

    // Random time
    const hour = Math.floor(Math.random() * 9 + 8).toString().padStart(2, '0'); // Business hours
    const min = Math.floor(Math.random() * 60).toString().padStart(2, '0');

    transactions.push({
      id: crypto.randomUUID(),
      date: date.toISOString().split('T')[0],
      time: `${hour}:${min}`,
      value: isCapital ? Math.floor(Math.random() * 50000) + 5000 : Math.floor(Math.random() * 15000) + 500,
      type: isCapital ? 'Capital' : 'Operational',
      category: isCapital 
        ? CAPITAL_CATEGORIES[Math.floor(Math.random() * CAPITAL_CATEGORIES.length)] 
        : OPERATIONAL_CATEGORIES[Math.floor(Math.random() * OPERATIONAL_CATEGORIES.length)],
      location: `${department} - ${costCenter}`,
      suburb: department,
      block: costCenter,
      town: 'Johannesburg',
      province: 'Gauteng',
      country: 'South Africa'
    });
  }
  return transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
};

export const exportToCSV = (transactions: Transaction[]): void => {
  const headers = ['ID', 'Date', 'Time', 'Type', 'Category', 'Amount (R)', 'Location', 'Department', 'Cost Center', 'Branch', 'Province', 'Country'];
  const csvContent = [
    headers.join(','),
    ...transactions.map(t => 
      `${t.id},${t.date},${t.time || ''},${t.type},${t.category},${t.value},"${t.location.replace(/"/g, '""')}","${t.suburb || ''}","${t.block || ''}","${t.town || ''}","${t.province || ''}","${t.country || ''}"`
    )
  ].join('\n');

  downloadFile(csvContent, 'financial_data_export.csv', 'text/csv;charset=utf-8;');
};

export const importFromCSV = async (file: File): Promise<Transaction[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        if (!text) {
          resolve([]);
          return;
        }

        const lines = text.split(/\r?\n/);
        if (lines.length < 2) {
             resolve([]);
             return;
        }

        const parseLine = (line: string): string[] => {
            const result: string[] = [];
            let start = 0;
            let inQuotes = false;
            for (let i = 0; i < line.length; i++) {
                if (line[i] === '"') { 
                    inQuotes = !inQuotes;
                } else if (line[i] === ',' && !inQuotes) { 
                    let field = line.substring(start, i).trim();
                    if (field.startsWith('"') && field.endsWith('"')) {
                        field = field.substring(1, field.length - 1).replace(/""/g, '"');
                    }
                    result.push(field);
                    start = i + 1;
                }
            }
            let field = line.substring(start).trim();
            if (field.startsWith('"') && field.endsWith('"')) {
                field = field.substring(1, field.length - 1).replace(/""/g, '"');
            }
            result.push(field);
            return result;
        };

        const headers = lines[0].split(',').map(h => h.trim().replace(/^"|"$/g, '').toLowerCase());
        const colMap: Record<string, number> = {};
        headers.forEach((h, i) => colMap[h] = i);

        const transactions: Transaction[] = [];

        for (let i = 1; i < lines.length; i++) {
          const line = lines[i].trim();
          if (!line) continue;

          const values = parseLine(line);
          const getValue = (field: string) => {
             const idx = colMap[field];
             if (idx === undefined || idx >= values.length) return '';
             return values[idx];
          };

          const date = getValue('date');
          const time = getValue('time');
          const typeRaw = getValue('type').toLowerCase();
          const valStr = getValue('amount') || getValue('value') || getValue('cost');
          
          let type: TransactionType = 'Operational';
          if (typeRaw.includes('capital')) type = 'Capital';
          
          const department = getValue('department') || getValue('suburb');
          const costCenter = getValue('cost center') || getValue('block');
          const branch = getValue('branch') || getValue('town');
          const province = getValue('province');
          const country = getValue('country');
          
          let location = getValue('location');
          if (!location && department && costCenter) {
              location = `${department} - ${costCenter}`;
          } else if (!location) {
              location = 'General Ledger';
          }

          if (date && valStr) {
             transactions.push({
               id: getValue('id') || crypto.randomUUID(),
               date: date,
               time: time || undefined,
               value: parseFloat(valStr) || 0,
               type: type,
               category: getValue('category') || 'Misc',
               location: location,
               suburb: department,
               block: costCenter,
               town: branch,
               province,
               country
             });
          }
        }
        resolve(transactions);
      } catch (e) {
          reject(e);
      }
    };
    reader.readAsText(file);
  });
};

export const exportToDailyLogExcel = (transactions: Transaction[]): void => {
    let rows = `<Row>
        <Cell><Data ss:Type="String" ss:StyleID="Header">Date</Data></Cell>
        <Cell><Data ss:Type="String" ss:StyleID="Header">Time</Data></Cell>
        <Cell><Data ss:Type="String" ss:StyleID="Header">Type</Data></Cell>
        <Cell><Data ss:Type="String" ss:StyleID="Header">Category</Data></Cell>
        <Cell><Data ss:Type="String" ss:StyleID="Header">Cost Center</Data></Cell>
        <Cell><Data ss:Type="String" ss:StyleID="Header">Department</Data></Cell>
        <Cell><Data ss:Type="String" ss:StyleID="Header">Branch</Data></Cell>
        <Cell><Data ss:Type="String" ss:StyleID="Header">Amount (R)</Data></Cell>
    </Row>`;

    transactions.forEach(t => {
        rows += `<Row>
            <Cell><Data ss:Type="String">${t.date}</Data></Cell>
            <Cell><Data ss:Type="String">${t.time || '-'}</Data></Cell>
            <Cell><Data ss:Type="String">${t.type}</Data></Cell>
            <Cell><Data ss:Type="String">${t.category}</Data></Cell>
            <Cell><Data ss:Type="String">${t.block || '-'}</Data></Cell>
            <Cell><Data ss:Type="String">${t.suburb || '-'}</Data></Cell>
            <Cell><Data ss:Type="String">${t.town || '-'}</Data></Cell>
            <Cell><Data ss:Type="Number">${t.value}</Data></Cell>
        </Row>`;
    });

    const template = `<?xml version="1.0"?>
  <?mso-application progid="Excel.Sheet"?>
  <Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
   xmlns:o="urn:schemas-microsoft-com:office:office"
   xmlns:x="urn:schemas-microsoft-com:office:excel"
   xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
   <Styles>
    <Style ss:ID="Default" ss:Name="Normal">
     <Alignment ss:Vertical="Bottom"/>
     <Borders/>
     <Font ss:FontName="Calibri" x:Family="Swiss" ss:Size="11" ss:Color="#000000"/>
     <Interior/>
     <NumberFormat/>
     <Protection/>
    </Style>
    <Style ss:ID="Header">
     <Font ss:FontName="Calibri" x:Family="Swiss" ss:Size="12" ss:Color="#FFFFFF" ss:Bold="1"/>
     <Interior ss:Color="#1e293b" ss:Pattern="Solid"/>
    </Style>
   </Styles>
   <Worksheet ss:Name="Daily Expense Log">
    <Table>
     <Column ss:Width="80"/>
     <Column ss:Width="60"/>
     <Column ss:Width="80"/>
     <Column ss:Width="150"/>
     <Column ss:Width="80"/>
     <Column ss:Width="120"/>
     <Column ss:Width="100"/>
     <Column ss:Width="100"/>
     ${rows}
    </Table>
   </Worksheet>
  </Workbook>`;
    
    downloadFile(template, `financial_daily_log_${new Date().toISOString().split('T')[0]}.xls`, 'application/vnd.ms-excel');
}

export const exportToMatrixExcel = (transactions: Transaction[], year: number, operationalCategories: string[] = OPERATIONAL_CATEGORIES): void => {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  
  const data: Record<string, number> = {};
  const monthlyCapital = new Array(12).fill(0);
  const monthlyOperational = new Array(12).fill(0);

  transactions.forEach(t => {
    const d = new Date(t.date);
    if (d.getFullYear() === year) {
        const m = d.getMonth();
        const key = `${t.type}-${t.category}-${m}`;
        data[key] = (data[key] || 0) + t.value;
        
        if (t.type === 'Capital') monthlyCapital[m] += t.value;
        if (t.type === 'Operational') monthlyOperational[m] += t.value;
    }
  });

  const getCell = (type: TransactionType, cat: string, m: number) => data[`${type}-${cat}-${m}`] || 0;

  let rows = '';

  rows += `<Row><Cell><Data ss:Type="String" ss:StyleID="Bold">Expense Category</Data></Cell>`;
  months.forEach(m => rows += `<Cell><Data ss:Type="String" ss:StyleID="Bold">${m}</Data></Cell>`);
  rows += `<Cell><Data ss:Type="String" ss:StyleID="Bold">TOTAL (R)</Data></Cell></Row>`;

  // --- CAPITAL SECTION ---
  rows += `<Row><Cell><Data ss:Type="String" ss:StyleID="Bold">-- CAPITAL EXPENDITURE (CAPEX) --</Data></Cell></Row>`;
  
  CAPITAL_CATEGORIES.forEach(cat => {
    rows += `<Row><Cell><Data ss:Type="String">${cat}</Data></Cell>`;
    let rowTotal = 0;
    months.forEach((_, mIdx) => {
      const val = getCell('Capital', cat, mIdx);
      rowTotal += val;
      rows += `<Cell><Data ss:Type="Number">${val}</Data></Cell>`;
    });
    rows += `<Cell><Data ss:Type="Number">${rowTotal}</Data></Cell></Row>`;
  });

  rows += `<Row><Cell><Data ss:Type="String" ss:StyleID="Bold">TOTAL CAPEX</Data></Cell>`;
  let yearTotalCap = 0;
  monthlyCapital.forEach(val => {
      yearTotalCap += val;
      rows += `<Cell><Data ss:Type="Number" ss:StyleID="Bold">${val}</Data></Cell>`;
  });
  rows += `<Cell><Data ss:Type="Number" ss:StyleID="Bold">${yearTotalCap}</Data></Cell></Row>`;

  // --- OPERATIONAL SECTION ---
  rows += `<Row><Cell><Data ss:Type="String" ss:StyleID="Bold">-- OPERATIONAL EXPENDITURE (OPEX) --</Data></Cell></Row>`;
  
  operationalCategories.forEach(cat => {
    rows += `<Row><Cell><Data ss:Type="String">${cat}</Data></Cell>`;
    let rowTotal = 0;
    months.forEach((_, mIdx) => {
      const val = getCell('Operational', cat, mIdx);
      rowTotal += val;
      rows += `<Cell><Data ss:Type="Number">${val}</Data></Cell>`;
    });
    rows += `<Cell><Data ss:Type="Number">${rowTotal}</Data></Cell></Row>`;
  });

  rows += `<Row><Cell><Data ss:Type="String" ss:StyleID="Bold">TOTAL OPEX</Data></Cell>`;
  let yearTotalOp = 0;
  monthlyOperational.forEach(val => {
      yearTotalOp += val;
      rows += `<Cell><Data ss:Type="Number" ss:StyleID="Bold">${val}</Data></Cell>`;
  });
  rows += `<Cell><Data ss:Type="Number" ss:StyleID="Bold">${yearTotalOp}</Data></Cell></Row>`;

  const template = `<?xml version="1.0"?>
  <?mso-application progid="Excel.Sheet"?>
  <Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
   xmlns:o="urn:schemas-microsoft-com:office:office"
   xmlns:x="urn:schemas-microsoft-com:office:excel"
   xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
   <Styles>
    <Style ss:ID="Default" ss:Name="Normal">
     <Alignment ss:Vertical="Bottom"/>
     <Borders/>
     <Font ss:FontName="Calibri" x:Family="Swiss" ss:Size="11" ss:Color="#000000"/>
     <Interior/>
     <NumberFormat/>
     <Protection/>
    </Style>
    <Style ss:ID="Bold">
     <Font ss:FontName="Calibri" x:Family="Swiss" ss:Size="11" ss:Color="#000000" ss:Bold="1"/>
    </Style>
   </Styles>
   <Worksheet ss:Name="Budget Matrix ${year}">
    <Table>
     ${rows}
    </Table>
   </Worksheet>
  </Workbook>`;

  downloadFile(template, `budget_matrix_${year}.xls`, 'application/vnd.ms-excel');
};

const downloadFile = (content: string, fileName: string, mimeType: string) => {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', fileName);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
