package tn.transigo.offre;

/**
 * ENVOYEE (modifiable ou retirable tant que le client n'a pas choisi) → ACCEPTEE (choisie par le client)
 * ou REFUSEE (une autre offre a été choisie, ou l'annonce a été annulée) ; RETIREE (par le transporteur) ;
 * EXPIREE (date passée) ; ANNULEE (course confirmée puis annulée par le client).
 */
public enum StatutOffre { ENVOYEE, ACCEPTEE, REFUSEE, RETIREE, EXPIREE, ANNULEE }
