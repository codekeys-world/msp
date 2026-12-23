import {TestBed} from '@angular/core/testing';
import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController,provideHttpClientTesting} from '@angular/common/http/testing';
import {afterEach,describe,expect,it,vi} from 'vitest';
import {JournalActions} from './journal-actions';
import {AuthentificationService} from '../../../authentification/services/authentification-service';
import {environment} from '../../../../environments/environment';

const url=environment.apiUrl+'journal-actions';
const page={content:[],number:0,size:10,totalElements:0,totalPages:0,first:true,last:true};
function setup() {
  TestBed.configureTestingModule({imports:[JournalActions],providers:[provideHttpClient(),provideHttpClientTesting(),
    {provide:AuthentificationService,useValue:{canViewControle:()=>true}}]});
  const fixture=TestBed.createComponent(JournalActions),http=TestBed.inject(HttpTestingController);
  fixture.detectChanges();
  http.expectOne(url+'/statistiques').flush({donnees:{resultat:{totalActions:9,actionsAujourdhui:2,totalUtilisateursDistincts:3,totalSucces:8,totalEchecs:1}}});
  http.expectOne(req=>req.url===url).flush({donnees:{resultat:page}});
  return {fixture,http,component:fixture.componentInstance};
}
afterEach(()=>{TestBed.inject(HttpTestingController).verify();vi.useRealTimers();});

describe('Journal et statistiques réelles',()=>{
  it('retire les statistiques précédentes si leur actualisation échoue',async()=>{
    const {fixture,http,component}=setup();
    await fixture.whenStable();
    expect(component.stats()?.totalActions).toBe(9);
    component.loadStats();
    http.expectOne(url+'/statistiques').flush({}, {status:503,statusText:'Unavailable'});
    await fixture.whenStable();
    expect(component.stats()).toBeNull();
    expect(fixture.nativeElement.querySelectorAll('.stat-card')).toHaveLength(0);
    expect(fixture.nativeElement.textContent).toContain('Impossible de charger les statistiques');
  });

  it('n’affiche pas un journal vide à la place d’une erreur',async()=>{
    const {fixture,http,component}=setup();
    await fixture.whenStable();
    component.load();
    http.expectOne(req=>req.url===url).flush({}, {status:503,statusText:'Unavailable'});
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Impossible de charger le journal');
    expect(fixture.nativeElement.textContent).not.toContain('Aucune action trouvée');
  });

  it('envoie exactement sept ou trente jours inclusifs, selon la date locale',async()=>{
    vi.useFakeTimers({toFake:['Date']});
    vi.setSystemTime(new Date(2026,10,23,12));
    const {fixture,http,component}=setup();
    await fixture.whenStable();
    for(const [range,start] of [['7days','2026-11-17'],['30days','2026-10-25']]) {
      component.onDateRangeChange(range);
      const request=http.expectOne(req=>req.url===url);
      expect(request.request.params.get('dateDebut')).toBe(start);
      expect(request.request.params.get('dateFin')).toBe('2026-11-23');
      request.flush({donnees:{resultat:page}});
      await fixture.whenStable();
    }
  });

  it('conserve un statut inconnu sans le convertir en échec',async()=>{
    const {fixture,http,component}=setup();
    await fixture.whenStable();
    component.load();
    http.expectOne(req=>req.url===url).flush({donnees:{resultat:{...page,totalElements:1,totalPages:1,content:[{
      slug:'action',nom:'TRAORÉ',prenom:'Aminata',nomComplet:'Aminata TRAORÉ',role:'ADHERENT',adresseIp:'192.0.2.1',
      client:'Edge',action:'Lecture du dossier',module:'ADHÉRENTS',statut:'INCONNU',dateAction:'2026-11-23T10:15:00',
    }]}}});
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('tbody').textContent).toContain('INCONNU');
    expect(fixture.nativeElement.querySelector('tbody .badge-statut--error')).toBeNull();
  });
});
