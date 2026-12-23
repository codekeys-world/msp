import {TestBed} from '@angular/core/testing';
import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {provideRouter} from '@angular/router';
import {afterEach, describe, expect, it} from 'vitest';
import {Home} from './home';
import {AuthentificationService} from '../../../authentification/services/authentification-service';
import {environment} from '../../../../environments/environment';

const base = environment.apiUrl;
const stats: Record<string, unknown> = {
  'assemblees/statistiques': {total: 6},
  'adherents/statistiques': {total: 120, hommes: 80, femmes: 40},
  'ordre-missions/statistiques': {total: 10, enAttenteValidation: 2, approuvees: 7, refusees: 1, enCours: 3, terminees: 4},
  'pvs/statistiques': {total: 8, enAttenteValidation: 2, approuves: 5, refuses: 1},
  'courriers/statistiques': {total: 5, courriersArrives: 3, courriersDepart: 2, enAttente: 1, traites: 3, refuses: 1},
  'plaintes/statistiques': {total: 4, enAttente: 1, traitees: 1, refusees: 2},
  'manuels/liste': [],
  'journal-actions': {content: [{slug: 'action-reelle', action: 'Modification du dossier MSP-2026-008',
    nomComplet: 'Aminata TRAORÉ', module: 'ADHERENTS', statut: 'SUCCES', dateAction: '2026-11-22T10:15:00'}],
    number:0,size:6,totalElements:1,totalPages:1,first:true,last:true},
};

function setup(allowed = true) {
  TestBed.configureTestingModule({imports: [Home], providers: [
    provideRouter([]), provideHttpClient(), provideHttpClientTesting(),
    {provide: AuthentificationService, useValue: {
      hasRole: () => allowed, canManageAssemblees: () => allowed,
      canListAdherents: () => allowed, canManageAdherents: () => allowed,
    }},
  ]});
  const fixture = TestBed.createComponent(Home);
  const http = TestBed.inject(HttpTestingController);
  fixture.detectChanges();
  return {fixture, http, component: fixture.componentInstance};
}

function flushData(http: HttpTestingController, overrides: Record<string, unknown> = {}, failed: string[] = []) {
  for (const [path, data] of Object.entries({...stats, ...overrides})) {
    for (const request of http.match(req => req.url === base + path)) {
      if (failed.includes(path)) request.flush({}, {status: 503, statusText: 'Service unavailable'});
      else request.flush({donnees: {resultat: data}});
    }
  }
}

afterEach(() => TestBed.inject(HttpTestingController).verify());

describe('Données réelles du tableau de bord', () => {
  it('affiche les compteurs de l’API, les pourcentages calculés et les entrées du journal', async () => {
    const {fixture, http, component} = setup();
    const journal = http.expectOne(req => req.url === base + 'journal-actions');
    expect(journal.request.params.get('page')).toBe('0');
    expect(journal.request.params.get('size')).toBe('6');
    journal.flush({donnees: {resultat: stats['journal-actions']}});
    flushData(http);
    await fixture.whenStable();
    const totals = [...fixture.nativeElement.querySelectorAll('.overview-card strong')].map((node: unknown) => (node as HTMLElement).textContent?.trim());
    expect(totals).toEqual(['120', '10', '8', '6', '5', '4']);
    expect(component.femaleAdherentRate()).toBe(33);
    expect(component.missionCompletionRate()).toBe(40);
    expect(component.courrierTreatmentRate()).toBe(60);
    expect(component.plainteTreatmentRate()).toBe(25);
    const activity = fixture.nativeElement.querySelector('.home-activity').textContent;
    expect(activity).toContain('Modification du dossier MSP-2026-008');
    expect(activity).toContain('Aminata TRAORÉ');
    expect(activity).toContain('22/11/2026 10:15');
    expect(activity).not.toContain('Il y a');
    expect(fixture.nativeElement.textContent).toContain('Indicateurs globaux');
    expect(fixture.nativeElement.textContent).not.toMatch(/Statistiques mensuelles|Contrôles effectués|#67/);
    http.expectNone(req => req.url.includes('statistiques-publiques'));
  });

  it('annonce le chargement sans annoncer une activité absente ou un faux zéro', async () => {
    const {fixture, http, component} = setup();
    expect(component.isRefreshing()).toBe(true);
    expect(component.missionCompletionRate()).toBeNull();
    expect(fixture.nativeElement.querySelector('.home-activity').textContent).toContain('Chargement');
    expect(fixture.nativeElement.querySelector('.home-activity').textContent).not.toContain('Aucune activité');
    expect(fixture.nativeElement.querySelectorAll('[role="progressbar"]').length).toBe(0);
    flushData(http);
    await fixture.whenStable();
    expect(component.isRefreshing()).toBe(false);
  });

  it('conserve les compteurs nuls et n’invente pas de taux lorsque le total est zéro', async () => {
    const {fixture, http, component} = setup();
    const empty = Object.fromEntries(Object.entries(stats).filter(([key]) => key.endsWith('/statistiques'))
      .map(([key, data]) => [key, Object.fromEntries(Object.keys(data as object).map(field => [field, 0]))]));
    flushData(http, {...empty, 'journal-actions': {content: [],number:0,size:6,totalElements:0,totalPages:0,first:true,last:true}});
    await fixture.whenStable();
    expect(component.adherentStatistiques()?.total).toBe(0);
    expect(component.femaleAdherentRate()).toBeNull();
    expect(component.missionCompletionRate()).toBeNull();
    expect(fixture.nativeElement.querySelectorAll('[role="progressbar"]').length).toBe(0);
    expect(fixture.nativeElement.textContent).toContain('Sans données');
    expect(fixture.nativeElement.textContent).toContain('Aucune activité enregistrée');
  });

  it('retire les anciennes valeurs après un échec et recharge les données au nouvel essai', async () => {
    const {fixture, http, component} = setup();
    flushData(http);
    await fixture.whenStable();
    component.chargerStatistiquesOrdreMission();
    http.expectOne(base + 'ordre-missions/statistiques').flush({}, {status: 503, statusText: 'Unavailable'});
    await fixture.whenStable();
    expect(component.ordreMissionStatistiques()).toBeNull();
    expect(component.missionCompletionRate()).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Statistiques des missions indisponibles.');
    expect(fixture.nativeElement.querySelector('.home-monthly').textContent).toContain('Indisponible');
    component.chargerStatistiquesOrdreMission();
    http.expectOne(base + 'ordre-missions/statistiques').flush({donnees: {resultat: {...stats['ordre-missions/statistiques'] as object, terminees: 5}}});
    await fixture.whenStable();
    expect(component.missionCompletionRate()).toBe(50);
    expect(component.missionStatsError()).toBeNull();
  });

  it('distingue une erreur du journal d’un journal vide', async () => {
    const {fixture, http} = setup();
    flushData(http, {}, ['journal-actions']);
    await fixture.whenStable();
    const text = fixture.nativeElement.querySelector('.home-activity').textContent;
    expect(text).toContain('Impossible de charger les dernières activités.');
    expect(text).not.toContain('Aucune activité enregistrée');
  });

  it('ne demande pas de statistiques privées ni de journal sans les droits requis', async () => {
    const {fixture, http} = setup(false);
    const requests = http.match(() => true);
    expect(requests.map(req => req.request.url).sort()).toEqual([base + 'assemblees/statistiques', base + 'manuels/liste'].sort());
    for (const request of requests) request.flush({donnees: {resultat: request.request.url.endsWith('/liste') ? [] : {total: 6}}});
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.home-activity')).toBeNull();
    expect(fixture.nativeElement.querySelector('.home-monthly')).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Rapport des encaissements');
  });

  it('signale une réponse incomplète au lieu d’afficher NaN ou zéro', async () => {
    const {fixture, http, component} = setup();
    flushData(http, {'adherents/statistiques': {total: 120}, 'assemblees/statistiques': {}});
    await fixture.whenStable();
    expect(component.adherentStatistiques()).toBeNull();
    expect(component.adherentStatsError()).toBeTruthy();
    expect(component.assembleesTotal()).toBeNull();
    expect(component.assembleesError()).toBeTruthy();
    expect(fixture.nativeElement.textContent).not.toContain('NaN');
  });

  it('actualise les données sans lancer deux chargements simultanés', async () => {
    const {fixture, http, component} = setup();
    flushData(http);
    await fixture.whenStable();
    const button = [...fixture.nativeElement.querySelectorAll('button')]
      .find((node: unknown) => (node as HTMLButtonElement).textContent?.includes('Actualiser les données')) as HTMLButtonElement;
    button.click();
    component.actualiser();
    await fixture.whenStable();
    expect(button.disabled).toBe(true);
    const assemblees = http.match(req => req.url === base + 'assemblees/statistiques');
    expect(assemblees).toHaveLength(1);
    assemblees[0].flush({donnees: {resultat: {total: 6}}});
    flushData(http, {'adherents/statistiques': {total: 130, hommes: 80, femmes: 50}});
    await fixture.whenStable();
    expect(component.adherentStatistiques()?.total).toBe(130);
    expect(component.femaleAdherentRate()).toBe(38);
    expect(button.disabled).toBe(false);
  });
});
