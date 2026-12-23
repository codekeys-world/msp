import {Type} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController,provideHttpClientTesting} from '@angular/common/http/testing';
import {provideRouter} from '@angular/router';
import {describe,expect,it} from 'vitest';
import {AuthentificationService} from '../../authentification/services/authentification-service';
import {SweetAlertService} from '../../shared/services/sweet-alert.service';
import {Adherents} from './adherents/adherents';
import {Utilisateurs} from './utilisateurs/utilisateurs';
import {Assemblees} from './assemblees/assemblees';
import {Archive} from './archive/archive';
import {CasSociaux} from './cas-sociaux/cas-sociaux';
import {Convocations} from './convocations/convocations';
import {Courrier} from './courrier/courrier';
import {Encaissements} from './encaissements/encaissements';
import {Materiels} from './materiels/materiels';
import {Plaintes} from './plaintes/plaintes';
import {Prestations} from './prestations/prestations';
import {OrdreMission} from '../ordre-missions/ordre-mission/ordre-mission';

const page = {content:[],number:0,size:8,totalElements:0,totalPages:0,first:true,last:true};
const zeroCounter = /0\s+(membre|mission|PV|courrier|convocation|encaissement|prestation|cas|dossier|plainte|équipement|utilisateur|réunion|document)/i;
function checkList<T>(component:Type<T>, refresh:(page:T)=>void) {
  describe(component.name, () => {
    it('distingue attente, liste vide et erreur sans conserver les anciens compteurs', async () => {
      TestBed.configureTestingModule({imports:[component],providers:[
        provideRouter([]),provideHttpClient(),provideHttpClientTesting(),
        {provide:AuthentificationService,useValue:{hasRole:()=>true,canManageAdherents:()=>true,
          canListAdherents:()=>true,canManageUserAccess:()=>true,canManageAssemblees:()=>true,canManageMateriel:()=>true,
          canConfectionCard:()=>true,canExportAdherents:()=>true}},
        {provide:SweetAlertService,useValue:{}},
      ]});
      const fixture=TestBed.createComponent(component), http=TestBed.inject(HttpTestingController);
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).not.toMatch(zeroCounter);
      const initial=http.match(()=>true);
      expect(initial).toHaveLength(1);
      initial[0].flush({donnees:{resultat:page}});
      await fixture.whenStable();
      expect(fixture.nativeElement.textContent).toMatch(zeroCounter);
      refresh(fixture.componentInstance);
      fixture.detectChanges();
      expect(fixture.nativeElement.textContent).not.toMatch(zeroCounter);
      const retry=http.match(()=>true);
      expect(retry).toHaveLength(1);
      retry[0].flush({}, {status:503,statusText:'Unavailable'});
      await fixture.whenStable();
      expect(fixture.nativeElement.textContent).toContain('Impossible');
      expect(fixture.nativeElement.textContent).not.toMatch(zeroCounter);
      expect(fixture.nativeElement.querySelector('.alert-info')).toBeNull();
      http.verify();
    });
  });
}
checkList(Adherents,page=>page.loadAdherents());
checkList(Utilisateurs,page=>page.loadUtilisateurs());
checkList(Assemblees,page=>page.charger());
checkList(Archive,page=>page.load());
checkList(CasSociaux,page=>page.load());
checkList(Convocations,page=>page.load());
checkList(Courrier,page=>page.load());
checkList(Encaissements,page=>page.load());
checkList(Materiels,page=>page.load());
checkList(Plaintes,page=>page.load());
checkList(Prestations,page=>page.load());
checkList(OrdreMission,page=>page.onListOrdreMission());
