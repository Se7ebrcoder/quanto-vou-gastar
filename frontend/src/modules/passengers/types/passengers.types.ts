export interface AdditionalExpenses {
  tolls: number;
  parking: number;
  food: number;
  other: number;
}

export interface CostSplitInput {
  fuelCost: number;
  expenses: AdditionalExpenses;
  /** Quantidade de passageiros (sem contar o motorista). */
  passengers: number;
  /** Se o motorista também paga sua parte. */
  includeDriver: boolean;
}

export interface CostSplitResult {
  fuelCost: number;
  expensesTotal: number;
  total: number;
  participants: number;
  /** Valor por pessoa (precisão interna). null quando não há participantes. */
  perPerson: number | null;
}
