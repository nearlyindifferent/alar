/** Lets a source be dragged into the tab bar (Home opens it as a tab on drop). */
export const dragKey = (key: string) => ({ draggable: true, onDragStart: (e: { dataTransfer: DataTransfer }) => e.dataTransfer.setData('text/alar-tab', key) })
