const euros = new Intl.NumberFormat('fr', { style: 'currency', currency: 'EUR', minimumFractionDigits: 0, maximumFractionDigits: 2 });
const eurosCents = new Intl.NumberFormat('fr', { style: 'currency', currency: 'EUR' });

/** 30 €, mais 19,50 € */
export const money = (amount: number) => {
  const rounded = Math.round(amount * 100) / 100 || 0;
  return (Number.isInteger(rounded) ? euros : eurosCents).format(rounded).replace(/\u00a0/g, '\u202f'); // espace fine avant €
};

/** « 19,50 € » ou « 19,50 € à 21,60 € », du plus petit au plus grand. */
export function moneyRange(amounts: number[]) {
  const [low, high] = [money(Math.min(...amounts)), money(Math.max(...amounts))];
  return low === high ? low : `${low} à ${high}`;
}

const decimal = new Intl.NumberFormat('fr', { maximumFractionDigits: 2 });

/** « 6,3 kg », « 90 g », « 15 bouteilles 75 cl », ou juste « 4 » pour des pièces. */
export function quantity(amount: number, unit: string) {
  if (unit === 'kg' || unit === 'L') return amount < 1 ? `${decimal.format(amount * (unit === 'kg' ? 1000 : 100))} ${unit === 'kg' ? 'g' : 'cl'}` : `${decimal.format(amount)} ${unit}`;
  if (unit === 'pièce') return decimal.format(amount);
  return `${decimal.format(amount)} ${amount > 1 ? unit.replace(/^\S+/, '$&s') : unit}`.replace(/ (cl|L)$/, '\u00a0$1');
}

export const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count > 1 ? many : one}`;

export const longDate = (date: string) =>
  new Date(`${date}T12:00`).toLocaleDateString('fr', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export const countdown = (days: number) =>
  days > 1 ? `dans ${days} jours` : days === 1 ? 'demain' : days === 0 ? "c'est aujourd'hui" : days === -1 ? "c'était hier" : `il y a ${-days} jours`;
