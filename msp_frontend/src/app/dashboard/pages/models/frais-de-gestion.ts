import {formatRecordedAmount} from '../../../shared/utils/api-data';
export interface FraisDeGestionResponse {
    slug?: string;
    annee?: number;
    montantTotal?: number;
    montantDepense?: number;
    solde?: number;
    observation?: string;
    justificatif?: string | null;
    nomFichierJustificatif?: string;
    typeFichierJustificatif?: string;
    nombreDepenses?: number;
    dateCreation?: string | null;
    dateModification?: string | null;
    creerPar?: string;
    modifierPar?: string;
}

export interface FraisDeGestionPage {
    content: FraisDeGestionResponse[];
    number: number;
    size: number;
    totalElements: number;
    totalPages: number;
    first: boolean;
    last: boolean;
}

export const formatMontant = formatRecordedAmount;
