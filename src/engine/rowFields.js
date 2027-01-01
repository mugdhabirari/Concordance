// The questions brought along by the table rows that are in play. A row whose cancer type is
// still unsettled counts as in play, so the form keeps asking for it.
export function rowFields(table, situationId, typeId) {
  return table
    .filter((row) => row.when.includes(situationId))
    .filter((row) => row.types === 'any' || typeId === null || row.types.includes(typeId))
    .flatMap((row) => [...(row.asks || []), row.field])
    .filter(Boolean)
}
