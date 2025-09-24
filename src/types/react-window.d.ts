declare module 'react-window' {
  // minimal types to satisfy TS in this project scope
  import * as React from 'react'
  export interface ListChildComponentProps {
    index: number
    style: React.CSSProperties
    data?: any
  }
  export interface FixedSizeListProps {
    height: number
    itemCount: number
    itemSize: number
    width: number | string
    children: React.ComponentType<ListChildComponentProps>
  }
  export const FixedSizeList: React.ComponentType<FixedSizeListProps>
}
