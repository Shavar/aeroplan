import React from "react";

/**
 * Component for Items in a grid.
 */
interface GridItemProps {
  title: string;
  value: number | string;
  highlight?: boolean;
}

export const GridItem: React.FC<GridItemProps> = ({ title, value, highlight }) => (
  <div className="p-6 bg-gray-50 dark:bg-black/20 rounded-2xl border border-transparent dark:border-subtle-dark hover:border-red-600 hover:shadow-soft transition duration-300">
    <p className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">{title}</p>
    <p className={`text-3xl${highlight ? " text-red-600" : ""}`}>{value}</p>
  </div>
);
