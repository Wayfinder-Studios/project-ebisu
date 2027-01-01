const peso = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });

/** Amounts are stored as whole centavos, never as fractional pesos. */
export function formatPeso(centavos: number) {
  return peso.format(centavos / 100);
}
