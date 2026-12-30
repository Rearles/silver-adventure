/** "House Test", whether the house was typed as "Test" or as "House Test". */
export function houseLabel(house: string): string {
  return house === '' || /^house\s/i.test(house) ? house : `House ${house}`;
}
