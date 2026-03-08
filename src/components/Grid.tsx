'use client';

import { useState, useEffect, useRef } from 'react';
import { useStore } from '@/store/useStore';
import { rtdb } from '@/lib/firebase';
import { ref, onValue, set, onDisconnect } from 'firebase/database';
import { cn } from '@/lib/utils';
import { evaluateFormula } from '@/lib/formulaParser';

const COLS = 26; // A-Z
const ROWS = 100;

function getColName(index: number) {
  return String.fromCharCode(65 + index);
}

// Data structures
type CellData = {
  value: string; // raw value, could be =SUM(A1:B2)
  computedValue?: string; // the evaluated result
  format?: {
    bold?: boolean;
    italic?: boolean;
    color?: string;
  };
};

type SheetData = Record<string, CellData>;

export function Grid({ docId }: { docId: string }) {
  const { currentUser } = useStore();
  const [data, setData] = useState<SheetData>({});
  const [activeCell, setActiveCell] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<string>('');
  
  // Presence state
  const [activeUsers, setActiveUsers] = useState<Record<string, { name: string, color: string, cell: string | null }>>({});

  useEffect(() => {
    if (!currentUser) return;

    try {
      // Listen to cell data changes
      const sheetRef = ref(rtdb, `docs/${docId}/cells`);
      const unsubData = onValue(sheetRef, (snapshot) => {
        if (snapshot.exists()) {
          setData(snapshot.val());
        }
      }, (err) => {
        console.warn("RTDB missing, using local state for cells", err);
      });

      // Handle Presence
      const presenceRef = ref(rtdb, `docs/${docId}/presence`);
      const myPresenceRef = ref(rtdb, `docs/${docId}/presence/${currentUser.uid}`);
      
      // Set my presence
      set(myPresenceRef, {
        name: currentUser.displayName,
        color: currentUser.color,
        cell: activeCell
      }).catch(e => console.warn("Cannot set presence:", e));

      // Remove presence on disconnect
      onDisconnect(myPresenceRef).remove().catch(() => {});

      // Listen to others' presence
      const unsubPresence = onValue(presenceRef, (snapshot) => {
        if (snapshot.exists()) {
          const presenceData = snapshot.val();
          setActiveUsers(presenceData);
        } else {
          setActiveUsers({});
        }
      }, () => {});

      return () => {
        unsubData();
        unsubPresence();
        set(myPresenceRef, null).catch(() => {}); // remove on unmount
      };
    } catch (e) {
      console.warn("Firebase RTDB completely failed, operating locally.");
    }
  }, [docId, currentUser, activeCell]);

  // Handle cell selection
  const handleCellClick = (cellId: string, cellData?: CellData) => {
    setActiveCell(cellId);
    setEditValue(cellData?.value || '');

    // Update presence
    if (currentUser) {
       try {
         set(ref(rtdb, `docs/${docId}/presence/${currentUser.uid}/cell`), cellId).catch(() => {});
       } catch (e) {}
    }
  };

  const handleCellChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setEditValue(e.target.value);
  };

  const handleCellBlur = (cellId: string) => {
    if (currentUser && activeCell === cellId) {
      // Optimistic local update
      setData(prev => ({ ...prev, [cellId]: { value: editValue }}));
      
      // Save to Firebase
      try {
        set(ref(rtdb, `docs/${docId}/cells/${cellId}`), {
          value: editValue,
        }).catch(e => console.warn("Failed saving cell to DB:", e));
      } catch (e) {}
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, cellId: string) => {
    const match = cellId.match(/([A-Z]+)(\d+)/);
    if (!match) return;

    const colStr = match[1];
    let col = 0;
    for (let i = 0; i < colStr.length; i++) {
      col = col * 26 + (colStr.charCodeAt(i) - 64);
    }
    col -= 1;
    let row = parseInt(match[2], 10);

    let nextCol = col;
    let nextRow = row;

    if (e.key === 'Enter') {
      (e.target as HTMLElement).blur();
      nextRow += 1;
    } else if (e.key === 'ArrowUp') {
      nextRow -= 1;
    } else if (e.key === 'ArrowDown') {
      nextRow += 1;
    } else if (e.key === 'ArrowLeft' && e.currentTarget.selectionStart === 0) {
      nextCol -= 1;
    } else if (e.key === 'ArrowRight' && e.currentTarget.selectionStart === e.currentTarget.value.length) {
      nextCol += 1;
    } else if (e.key === 'Tab') {
      e.preventDefault();
      if (e.shiftKey) nextCol -= 1;
      else nextCol += 1;
    } else {
      return;
    }

    // Boundaries
    if (nextRow < 1) nextRow = 1;
    if (nextRow > ROWS) nextRow = ROWS;
    if (nextCol < 0) nextCol = 0;
    if (nextCol >= COLS) nextCol = COLS - 1;

    if (nextRow !== row || nextCol !== col) {
      const nextCellId = `${getColName(nextCol)}${nextRow}`;
      handleCellClick(nextCellId, data[nextCellId]);
    }
  };

  // Render top header row (letters)
  const headerCols = Array.from({ length: COLS }).map((_, i) => (
    <div key={`header-${i}`} className="w-24 border-r border-b bg-gray-100 flex items-center justify-center font-medium text-gray-500 text-xs shrink-0 select-none">
      {getColName(i)}
    </div>
  ));

  const rows = [];
  for (let r = 1; r <= ROWS; r++) {
    const cols = [];
    for (let c = 0; c < COLS; c++) {
      const cellId = `${getColName(c)}${r}`;
      const cellData = data[cellId];
      const isActive = activeCell === cellId;
      
      // Find if anyone else is on this cell
      const otherUsersOnCell = Object.entries(activeUsers).filter(([uid, u]) => uid !== currentUser?.uid && u.cell === cellId);
      const ringColor = isActive ? '#2563eb' : (otherUsersOnCell.length > 0 ? otherUsersOnCell[0][1].color : 'transparent');
      
      // Determine what to display (computed vs raw)
      // We evaluate formulas locally on render. (For scaling, you might evaluate on change and save to Firebase, but client render is fine for lightweight).
      let displayValue = cellData?.value || '';
      if (!isActive && displayValue.startsWith('=')) {
        displayValue = evaluateFormula(displayValue, data);
      }

      cols.push(
        <div 
          key={cellId} 
          className="w-24 border-r border-b bg-white relative shrink-0"
          style={{
            boxShadow: isActive || otherUsersOnCell.length > 0 ? `inset 0 0 0 2px ${ringColor}` : 'none',
            zIndex: isActive ? 10 : 1
          }}
          onClick={() => handleCellClick(cellId, cellData)}
        >
          {isActive ? (
            <input
              autoFocus
              className="w-full h-full px-1 outline-none font-sans text-sm text-gray-900 bg-white"
              value={editValue}
              onChange={handleCellChange}
              onBlur={() => handleCellBlur(cellId)}
              onKeyDown={(e) => handleKeyDown(e, cellId)}
            />
          ) : (
            <div className="w-full h-full px-1 overflow-hidden whitespace-nowrap text-sm text-gray-900 flex items-center min-h-[28px]">
              {displayValue}
            </div>
          )}
          
          {/* Presence Indicator Flag */}
          {otherUsersOnCell.length > 0 && !isActive && (
            <div 
              className="absolute -top-[2px] -right-[2px] text-[9px] text-white px-1 leading-tight rounded-sm z-20 pointer-events-none truncate max-w-[80px]"
              style={{ backgroundColor: otherUsersOnCell[0][1].color }}
            >
              {otherUsersOnCell[0][1].name}
            </div>
          )}
        </div>
      );
    }
    
    rows.push(
      <div key={`row-${r}`} className="flex h-7">
        <div className="w-12 bg-gray-100 border-r border-b border-gray-300 flex items-center justify-center font-medium text-gray-500 text-xs shrink-0 select-none sticky left-0 z-20">
          {r}
        </div>
        {cols}
      </div>
    );
  }

  return (
    <div className="inline-block min-w-full">
      <div className="flex sticky top-0 z-30 bg-gray-100 border-b border-gray-300">
        <div className="w-12 border-r bg-gray-200 shrink-0 border-gray-300"></div>
        {headerCols}
      </div>
      <div className="flex flex-col border-r border-gray-300">
        {rows}
      </div>
    </div>
  );
}
