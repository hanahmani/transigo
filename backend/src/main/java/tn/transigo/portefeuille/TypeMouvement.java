package tn.transigo.portefeuille;

/** RECHARGE (créditée par l'admin après paiement), COMMISSION (débitée à la confirmation d'une offre),
 *  REMBOURSEMENT (commission rendue si la course est annulée), AJUSTEMENT (correction par l'admin). */
public enum TypeMouvement { RECHARGE, COMMISSION, REMBOURSEMENT, AJUSTEMENT }
