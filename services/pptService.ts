
import PptxGenJS from 'pptxgenjs';
import { Transaction, KPI } from '../types';

interface PPTExportOptions {
  transactions: Transaction[]; 
  kpi: KPI;
  periodStr: string;
  currencySymbol: string;
  reportTitle: string;
}

export const generatePowerPoint = async ({ 
  transactions, 
  kpi, 
  periodStr, 
  currencySymbol,
  reportTitle 
}: PPTExportOptions) => {
  
  const pres = new PptxGenJS();
  
  pres.title = reportTitle;
  pres.subject = 'Financial Budget Analysis';
  pres.author = 'Financial BI';
  pres.company = 'Finance Dept';

  const BG_COLOR = '0F172A'; 
  const TEXT_COLOR = 'F8FAFC'; 
  const ACCENT_COLOR = '3B82F6'; 
  const CAPITAL_COLOR = '3B82F6'; // Blue
  const OPERATIONAL_COLOR = 'F97316'; // Orange
  const SUCCESS_COLOR = '10B981'; // Green
  const CARD_BG = '1E293B'; 

  pres.defineSlideMaster({
    title: 'MASTER_DARK',
    background: { color: BG_COLOR },
    objects: [
      {
        text: { 
            text: 'Financial Intelligence Budget', 
            options: { x: 0.5, y: 0.2, fontSize: 10, color: '94A3B8' } 
        }
      },
      {
        line: { x: 0.5, y: 0.6, w: '90%', h: 0, line: { color: ACCENT_COLOR, width: 2 } }
      }
    ]
  });

  // SLIDE 1
  const slide1 = pres.addSlide({ masterName: 'MASTER_DARK' });
  slide1.addText(reportTitle, { x: 1, y: 2.5, w: '80%', h: 1, fontSize: 44, color: TEXT_COLOR, bold: true, align: 'center' });
  slide1.addText(`Period: ${periodStr.toUpperCase()}`, { x: 1, y: 3.5, w: '80%', h: 0.5, fontSize: 18, color: '94A3B8', align: 'center' });

  // SLIDE 2: KPI
  const slide2 = pres.addSlide({ masterName: 'MASTER_DARK' });
  slide2.addText('Budget Summary', { x: 0.5, y: 0.3, fontSize: 24, color: TEXT_COLOR, bold: true });

  const createKpiCard = (label: string, value: string, subValue: string, x: number, color: string) => {
    slide2.addShape(pres.ShapeType.rect, { x: x, y: 1.5, w: 2.2, h: 1.5, fill: { color: CARD_BG }, line: { color: color, width: 3 } });
    slide2.addText(label, { x: x + 0.1, y: 1.6, w: 2, h: 0.3, fontSize: 12, color: '94A3B8' });
    slide2.addText(value, { x: x + 0.1, y: 2.0, w: 2, h: 0.5, fontSize: 20, color: TEXT_COLOR, bold: true });
    slide2.addText(subValue, { x: x + 0.1, y: 2.5, w: 2, h: 0.3, fontSize: 10, color: color });
  };

  createKpiCard('Total Capex', `${kpi.totalCapitalSpend.toLocaleString()}`, `Asset Investment`, 0.5, CAPITAL_COLOR);
  createKpiCard('Total Opex', `${kpi.totalOperationalSpend.toLocaleString()}`, `Running Costs`, 2.9, OPERATIONAL_COLOR);
  createKpiCard('Total Spend', `${kpi.totalSpend.toLocaleString()}`, 'Aggregated', 5.3, 'F59E0B');
  createKpiCard('Efficiency', `${kpi.efficiencyScore.toFixed(1)}`, 'Score', 7.7, SUCCESS_COLOR);

  slide2.addText('Controller Notes:', { x: 0.5, y: 3.5, fontSize: 14, color: TEXT_COLOR, bold: true });
  slide2.addText(
    `Financial analysis indicates a ${kpi.operationalTrend > 0 ? 'increase' : 'decrease'} in operational overheads relative to previous periods. Capital expenditure is tracking at ${currencySymbol} ${kpi.totalCapitalSpend.toLocaleString()}.`,
    { x: 0.5, y: 3.8, w: '90%', h: 1.5, fontSize: 12, color: 'CBD5E1', valign: 'top' }
  );

  // SLIDE 3: Charts
  const slide3 = pres.addSlide({ masterName: 'MASTER_DARK' });
  slide3.addText('Expense Category Analysis', { x: 0.5, y: 0.3, fontSize: 24, color: TEXT_COLOR, bold: true });

  const chartDataMap: Record<string, { cap: number; op: number }> = {};
  transactions.forEach(t => {
    const key = t.date.substring(0, 7); 
    if (!chartDataMap[key]) chartDataMap[key] = { cap: 0, op: 0 };
    if (t.type === 'Capital') chartDataMap[key].cap += t.value;
    else chartDataMap[key].op += t.value;
  });

  const sortedKeys = Object.keys(chartDataMap).sort();
  const displayKeys = sortedKeys.length > 12 ? sortedKeys.slice(sortedKeys.length - 12) : sortedKeys;

  slide3.addChart(pres.ChartType.bar, [
    { name: 'Capital Exp', labels: displayKeys, values: displayKeys.map(k => chartDataMap[k].cap) },
    { name: 'Operational Exp', labels: displayKeys, values: displayKeys.map(k => chartDataMap[k].op) }
  ], {
    x: 0.5, y: 1.2, w: '90%', h: '75%',
    barDir: 'col',
    barGrouping: 'clustered',
    dataLabelColor: 'FFFFFF',
    chartColors: [CAPITAL_COLOR, OPERATIONAL_COLOR],
    showValueAxis: true,
    gridLineColor: '334155'
  });

  await pres.writeFile({ fileName: `Financial_Report_${new Date().toISOString().split('T')[0]}.pptx` });
};
