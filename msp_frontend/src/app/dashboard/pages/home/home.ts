import {Component, computed, inject, OnInit, signal, WritableSignal} from '@angular/core';
import {DatePipe} from '@angular/common';
import {DestroyRef} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {finalize, Observable} from 'rxjs';
import {AppResponse} from '../../../app-response';
import {JournalActionService} from '../services/journal-action.service';
import {JournalActionResponse} from '../models/journal-action';
import {Manuel, ManuelService} from '../services/manuel.service';
import {RouterLink} from '@angular/router';
import {OrdreMissionService} from '../../ordre-missions/services/ordre-mission.service';
import {OrdreMissionStatistiques} from '../../ordre-missions/models/ordre-mission-statistiques';
import {AdherentService} from '../services/adherent.service';
import {AdherentStatistiques} from '../models/utilisateur-detail';
import {AuthentificationService} from '../../../authentification/services/authentification-service';
import {PvService} from '../services/pv.service';
import {PvStatistiques} from '../models/pv';
import {CourrierService} from '../services/courrier.service';
import {CourrierStatistiques} from '../models/courrier';
import {PlainteService} from '../services/plainte.service';
import {PlainteStatistiques} from '../models/plainte';
import {AssembleeService} from '../services/assemblee.service';

@Component({
  selector: 'app-home',
  imports: [RouterLink, DatePipe],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home implements OnInit {
  private readonly assembleeService = inject(AssembleeService);
  readonly canManageAssemblees = inject(AuthentificationService).canManageAssemblees();
  readonly assembleesTotal = signal<number | null>(null);
  readonly assembleesLoading = signal(false);
  readonly assembleesError = signal<string | null>(null);

  chargerStatistiquesAssemblees(): void {
    if (this.assembleesLoading()) return;
    this.assembleesLoading.set(true);
    this.assembleesError.set(null);
    this.assembleesTotal.set(null);
    this.assembleeService.statistiques().pipe(takeUntilDestroyed(this.destroyRef),
      finalize(() => this.assembleesLoading.set(false))).subscribe({
      next: response => {
        const total = response?.donnees?.resultat?.total;
        if (Number.isSafeInteger(total) && total >= 0) this.assembleesTotal.set(total);
        else this.assembleesError.set('Statistiques des assemblées indisponibles.');
      },
      error: () => this.assembleesError.set('Impossible de charger les statistiques des assemblées.'),
    });
  }
  private readonly ordreMissionService = inject(OrdreMissionService);
  private readonly adherentService = inject(AdherentService);
  private readonly auth = inject(AuthentificationService);
  private readonly pvService = inject(PvService);
  private readonly courrierService = inject(CourrierService);
  private readonly plainteService = inject(PlainteService);

  readonly canViewAdherentStats = this.auth.hasRole('LISTER_ADHERENT') === true;
  readonly canViewMissionStats = this.auth.hasRole('LISTER_ORDRE_MISSION') === true;
  readonly canViewPvStats = this.auth.hasRole('LISTER_PV') === true;
  readonly canViewCourrierStats = this.auth.hasRole('LISTER_COURRIER') === true;
  readonly canViewPlainteStats = this.auth.hasRole('LISTER_PLAINTE') === true;
  readonly canListAdherents = this.auth.canListAdherents();
  readonly canCreateAdherents = this.auth.canManageAdherents();
  readonly canAddCourrier = this.auth.hasRole('AJOUTER_COURRIER') === true;
  readonly canCreateOrdreMission = this.auth.hasRole('AJOUTER_ORDRE_MISSION') === true;
  readonly canCreatePv = this.auth.hasRole('AJOUTER_PV') === true;
  readonly canViewJournal = ['LISTER_JOURNAL_ACTION', 'CONSULTER_JOURNAL_ACTION', 'ROLE_COMMISSION_CONTROLE', 'ROLE_ADMINISTRATEUR', 'ROLE_SYSADMIN']
    .some(role => this.auth.hasRole(role) === true);
  readonly canViewEncaissementReport = this.auth.hasRole('LISTER_ENCAISSEMENT') === true;
  readonly hasStats = this.canViewAdherentStats || this.canViewMissionStats || this.canViewPvStats || this.canViewCourrierStats || this.canViewPlainteStats;
  readonly hasQuickActions = this.canCreateAdherents || this.canCreateOrdreMission || this.canCreatePv || this.canAddCourrier || this.canViewEncaissementReport;
  adherentStatistiques = signal<AdherentStatistiques | null>(null);
  isLoadingAdherentStats = signal(false);
  adherentStatsError = signal<string | null>(null);
  ordreMissionStatistiques = signal<OrdreMissionStatistiques | null>(null);
  isLoadingMissionStats = signal(false);
  missionStatsError = signal<string | null>(null);
  pvStatistiques = signal<PvStatistiques | null>(null);
  isLoadingPvStats = signal(false);
  pvStatsError = signal<string | null>(null);
  courrierStatistiques = signal<CourrierStatistiques | null>(null);
  isLoadingCourrierStats = signal(false);
  courrierStatsError = signal<string | null>(null);
  plainteStatistiques = signal<PlainteStatistiques | null>(null);
  isLoadingPlainteStats = signal(false);
  plainteStatsError = signal<string | null>(null);
  missionCompletionRate = computed(() => {
    const statistiques = this.ordreMissionStatistiques();
    return statistiques ? this.taux(statistiques.terminees, statistiques.total) : null;
  });
  femaleAdherentRate = computed(() => {
    const statistiques = this.adherentStatistiques();
    return statistiques ? this.taux(statistiques.femmes, statistiques.total) : null;
  });
  courrierTreatmentRate = computed(() => {
    const statistiques = this.courrierStatistiques();
    return statistiques ? this.taux(statistiques.traites, statistiques.total) : null;
  });
  plainteTreatmentRate = computed(() => {
    const statistiques = this.plainteStatistiques();
    return statistiques ? this.taux(statistiques.traitees, statistiques.total) : null;
  });

  private readonly manuelService = inject(ManuelService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly journalService = inject(JournalActionService);
  readonly activites = signal<JournalActionResponse[]>([]);
  readonly activitesLoading = signal(false);
  readonly activitesError = signal<string | null>(null);
  readonly isRefreshing = computed(() => this.assembleesLoading() || this.isLoadingAdherentStats()
    || this.isLoadingMissionStats() || this.isLoadingPvStats() || this.isLoadingCourrierStats()
    || this.isLoadingPlainteStats() || this.activitesLoading());
  readonly manuels = signal<Manuel[]>([]);
  readonly manuelsLoading = signal(true);
  readonly manuelsError = signal<string | null>(null);
  readonly downloadingRoles = signal<string[]>([]);

  chargerManuels(): void {
    this.manuelsLoading.set(true);
    this.manuelsError.set(null);
    this.manuelService.list().pipe(takeUntilDestroyed(this.destroyRef), finalize(() => this.manuelsLoading.set(false))).subscribe({
      next: response => this.manuels.set(response.donnees.resultat),
      error: () => this.manuelsError.set('Impossible de charger vos manuels. Veuillez réessayer.')
    });
  }

  telechargerManuel(manuel: Manuel): void {
    if (this.downloadingRoles().includes(manuel.role)) return;
    this.downloadingRoles.update(roles => [...roles, manuel.role]);
    this.manuelsError.set(null);
    this.manuelService.download(manuel.role).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.downloadingRoles.update(roles => roles.filter(role => role !== manuel.role)))
    ).subscribe({
      next: blob => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'manuel_' + manuel.role.toLowerCase() + '.pdf';
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      },
      error: () => this.manuelsError.set('Le téléchargement a échoué. Veuillez réessayer.')
    });
  }

  ngOnInit(): void {
    this.chargerManuels();
    this.actualiser();
  }

  actualiser(): void {
    if (this.isRefreshing()) return;
    this.chargerStatistiquesAssemblees();
    this.chargerStatistiquesOrdreMission();
    this.chargerStatistiquesAdherents();
    this.chargerStatistiquesPv();
    this.chargerStatistiquesCourriers();
    this.chargerStatistiquesPlaintes();
    this.chargerActivites();
  }

  chargerActivites(): void {
    if (!this.canViewJournal || this.activitesLoading()) return;
    this.activitesLoading.set(true);
    this.activitesError.set(null);
    this.activites.set([]);
    this.journalService.list(0, 6).pipe(takeUntilDestroyed(this.destroyRef),
      finalize(() => this.activitesLoading.set(false))).subscribe({
      next: response => {
        const content = response?.donnees?.resultat?.content;
        if (Array.isArray(content)) this.activites.set(content);
        else this.activitesError.set('Le journal des activités est indisponible.');
      },
      error: () => this.activitesError.set('Impossible de charger les dernières activités.'),
    });
  }

  chargerStatistiquesPlaintes(): void {
    if (!this.canViewPlainteStats) return;
    this.chargerStatistiques(this.plainteService.getStatistiques(), this.plainteStatistiques,
      this.isLoadingPlainteStats, this.plainteStatsError, ['total', 'enAttente', 'traitees', 'refusees'],
      'Statistiques des plaintes indisponibles.');
  }

  chargerStatistiquesCourriers(): void {
    if (!this.canViewCourrierStats) return;
    this.chargerStatistiques(this.courrierService.getStatistiques(), this.courrierStatistiques,
      this.isLoadingCourrierStats, this.courrierStatsError, ['total', 'courriersArrives', 'courriersDepart', 'enAttente', 'traites', 'refuses'],
      'Statistiques des courriers indisponibles.');
  }

  chargerStatistiquesPv(): void {
    if (!this.canViewPvStats) return;
    this.chargerStatistiques(this.pvService.getStatistiques(), this.pvStatistiques,
      this.isLoadingPvStats, this.pvStatsError, ['total', 'enAttenteValidation', 'approuves', 'refuses'],
      'Statistiques des procès-verbaux indisponibles.');
  }

  chargerStatistiquesAdherents(): void {
    if (!this.canViewAdherentStats) return;
    this.chargerStatistiques(this.adherentService.getStatistiques(), this.adherentStatistiques,
      this.isLoadingAdherentStats, this.adherentStatsError, ['total', 'hommes', 'femmes'],
      'Statistiques des adhérents indisponibles.');
  }

  chargerStatistiquesOrdreMission(): void {
    if (!this.canViewMissionStats) return;
    this.chargerStatistiques(this.ordreMissionService.getStatistiques(), this.ordreMissionStatistiques,
      this.isLoadingMissionStats, this.missionStatsError, ['total', 'enAttenteValidation', 'approuvees', 'refusees', 'enCours', 'terminees'],
      'Statistiques des missions indisponibles.');
  }

  private taux(part: number, total: number): number | null {
    if (!Number.isSafeInteger(part) || !Number.isSafeInteger(total) || total <= 0 || part < 0 || part > total) return null;
    return Math.round(part / total * 100);
  }

  private chargerStatistiques<T extends object>(request: Observable<AppResponse<T>>, data: WritableSignal<T | null>,
      loading: WritableSignal<boolean>, error: WritableSignal<string | null>, fields: (keyof T)[], message: string): void {
    if (loading()) return;
    loading.set(true);
    data.set(null);
    error.set(null);
    request.pipe(takeUntilDestroyed(this.destroyRef), finalize(() => loading.set(false))).subscribe({
      next: response => {
        const result = response?.donnees?.resultat;
        if (result && fields.every(field => Number.isSafeInteger(result[field]) && Number(result[field]) >= 0)) {
          data.set(result);
        } else error.set(message);
      },
      error: () => error.set(message),
    });
  }
}
