import {describe,expect,it} from 'vitest';
import {AppResponse} from '../../app-response';
import {formatRecordedAmount,requireArrayResponse,requireFinancialReport,requirePageResponse} from './api-data';

const response = <T>(resultat:T) => ({donnees:{resultat}} as AppResponse<T>);

describe('Contrats des données affichées', () => {
  it('distingue un export vide valide d’une liste absente', () => {
    expect(requireArrayResponse(response([])).donnees.resultat).toEqual([]);
    expect(() => requireArrayResponse(response(null) as any)).toThrow();
  });
  it('accepte une page vide réelle et refuse une réponse incomplète', () => {
    const page = {content:[],number:0,size:8,totalElements:0,totalPages:0,first:true,last:true};
    expect(requirePageResponse(response(page)).donnees.resultat.totalElements).toBe(0);
    expect(() => requirePageResponse(response({}))).toThrow();
    expect(() => requirePageResponse(response({...page,totalElements:null}))).toThrow();
    expect(() => requirePageResponse(response({...page,content:null}))).toThrow();
  });

  it('distingue un montant non renseigné d’un montant réellement nul', () => {
    expect(formatRecordedAmount(null)).toBe('—');
    expect(formatRecordedAmount(undefined)).toBe('—');
    expect(formatRecordedAmount(NaN)).toBe('—');
    expect(formatRecordedAmount(0)).toBe('0 FCFA');
    expect(formatRecordedAmount(12500).replace(/\s/g,'')).toBe('12500FCFA');
  });

  it('refuse un rapport incomplet sans transformer le montant absent en zéro', () => {
    expect(requireFinancialReport(response([])).donnees.resultat).toEqual([]);
    const row = {mois:1,nombre:2,montantTotal:0};
    expect(requireFinancialReport(response([row])).donnees.resultat).toEqual([row]);
    expect(() => requireFinancialReport(response([{...row,montantTotal:null}]))).toThrow();
    expect(() => requireFinancialReport(response([{...row,mois:13}]))).toThrow();
  });
});
