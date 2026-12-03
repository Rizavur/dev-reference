import type { ReactNode } from 'react';

interface DataTableProps {
  head: readonly string[];
  rows: readonly (readonly ReactNode[])[];
}

/**
 * A simple table. On phones each row stacks,
 * with the column name shown above each cell (see .stack in styles.css).
 */
export function DataTable({ head, rows }: DataTableProps) {
  return (
    <div className="table-wrap">
      <table className="stack">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j} data-l={head[j]}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
