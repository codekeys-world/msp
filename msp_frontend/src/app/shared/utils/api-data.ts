import {AppResponse} from '../../app-response';

/** Reject incomplete responses instead of presenting them as an empty collection. */
export function requirePageResponse<T>(response: AppResponse<T>): AppResponse<T> {
  const page = response?.donnees?.resultat as Record<string, unknown> | undefined;
  if (!page || !Array.isArray(page['content'])
      || !['number', 'size', 'totalElements', 'totalPages'].every(field => Number.isSafeInteger(page[field]) && Number(page[field]) >= 0)
      || typeof page['first'] !== 'boolean' || typeof page['last'] !== 'boolean') {
    throw new Error('La réponse paginée du serveur est incomplète.');
  }
  return response;
}

export function requireFinancialReport<T>(response: AppResponse<T[]>): AppResponse<T[]> {
  const rows = response?.donnees?.resultat;
  if (!Array.isArray(rows) || rows.some(item => {
    const row = item as Record<string, unknown>;
    return !row || !Number.isFinite(row['montantTotal']) || Number(row['montantTotal']) < 0
      || !Number.isSafeInteger(row['nombre']) || Number(row['nombre']) < 0
      || !Number.isInteger(row['mois']) || Number(row['mois']) < 1 || Number(row['mois']) > 12;
  })) throw new Error('Le rapport financier reçu du serveur est incomplet.');
  return response;
}

export function requireArrayResponse<T>(response: AppResponse<T[]>): AppResponse<T[]> {
  if (!Array.isArray(response?.donnees?.resultat)) throw new Error('La liste reçue du serveur est incomplète.');
  return response;
}

export function formatRecordedAmount(value: number | null | undefined): string {
  return value == null || !Number.isFinite(value) ? '—' : new Intl.NumberFormat('fr-FR').format(value) + ' FCFA';
}
