type CellData = {
  value: string;
};

type SheetData = Record<string, CellData>;

// Parse a cell reference like "A1" into [0, 1] (col index, row index)
function parseCellRef(ref: string): { col: number; row: number } | null {
  const match = ref.match(/^([A-Z]+)(\d+)$/);
  if (!match) return null;
  
  const colStr = match[1];
  let col = 0;
  for (let i = 0; i < colStr.length; i++) {
    col = col * 26 + (colStr.charCodeAt(i) - 64);
  }
  return { col: col - 1, row: parseInt(match[2], 10) };
}

// Convert back to "A1"
function getCellRef(col: number, row: number): string {
  let colStr = '';
  let tempCol = col + 1;
  while (tempCol > 0) {
    const remainder = (tempCol - 1) % 26;
    colStr = String.fromCharCode(65 + remainder) + colStr;
    tempCol = Math.floor((tempCol - 1) / 26);
  }
  return `${colStr}${row}`;
}

// Expand range like "A1:B2" into ["A1", "A2", "B1", "B2"]
function expandRange(range: string): string[] {
  const parts = range.split(':');
  if (parts.length !== 2) return [range];
  
  const start = parseCellRef(parts[0]);
  const end = parseCellRef(parts[1]);
  if (!start || !end) return [];

  const minCol = Math.min(start.col, end.col);
  const maxCol = Math.max(start.col, end.col);
  const minRow = Math.min(start.row, end.row);
  const maxRow = Math.max(start.row, end.row);

  const cells = [];
  for (let c = minCol; c <= maxCol; c++) {
    for (let r = minRow; r <= maxRow; r++) {
      cells.push(getCellRef(c, r));
    }
  }
  return cells;
}

// Safely evaluate math expression
function safeEval(expression: string): string {
  try {
    // Only allow digits, operators, and decimal points
    if (!/^[0-9+\-*/(). ]+$/.test(expression)) {
      return '#ERROR!';
    }
    // eslint-disable-next-line no-new-func
    const result = new Function(`return ${expression}`)();
    return isNaN(result) ? '#ERROR!' : String(result);
  } catch (error) {
    return '#ERROR!';
  }
}

export function evaluateFormula(formula: string, data: SheetData, visited: Set<string> = new Set()): string {
  if (!formula.startsWith('=')) return formula;

  let expression = formula.substring(1).toUpperCase();

  // Handle SUM function
  expression = expression.replace(/SUM\(([^)]+)\)/g, (match, range) => {
    const cells = expandRange(range.trim());
    let sum = 0;
    for (const cellId of cells) {
      if (visited.has(cellId)) return '#CIRCULAR!';
      
      const cellVal = data[cellId]?.value || '0';
      const evalVal = evaluateFormula(cellVal, data, new Set([...visited, cellId]));
      const num = parseFloat(evalVal);
      if (!isNaN(num)) sum += num;
    }
    return String(sum);
  });

  // Replace cell references with their evaluated values
  expression = expression.replace(/[A-Z]+\d+/g, (cellId) => {
    if (visited.has(cellId)) return '#CIRCULAR!';
    const cellVal = data[cellId]?.value || '0';
    const evalVal = evaluateFormula(cellVal, data, new Set([...visited, cellId]));
    return evalVal === '' ? '0' : evalVal;
  });

  // Finally evaluate basic math
  return safeEval(expression);
}
