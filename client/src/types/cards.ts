import type { Investment } from "@port-of-mars/shared/types";

export interface AccomplishmentCost {
  influence: Investment;
  required: number;
  available: number;
}

export enum AccomplishmentCardType {
  default,
  purchase,
  discard,
}
