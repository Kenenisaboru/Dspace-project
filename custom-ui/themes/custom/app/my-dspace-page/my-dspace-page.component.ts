import {
  AsyncPipe,
  NgClass,
} from '@angular/common';
import { HttpClient } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  Inject,
  OnInit,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ActivatedRoute,
  Router,
  RouterLink,
} from '@angular/router';
import { AuthService } from '@dspace/core/auth/auth.service';
import { AuthorizationDataService } from '@dspace/core/data/feature-authorization/authorization-data.service';
import { FeatureID } from '@dspace/core/data/feature-authorization/feature-id';
import { RoleService } from '@dspace/core/roles/role.service';
import { HALEndpointService } from '@dspace/core/shared/hal-endpoint.service';
import { TranslateModule } from '@ngx-translate/core';
import {
  combineLatest,
  Observable,
  of,
} from 'rxjs';
import {
  catchError,
  map,
  switchMap,
  take,
} from 'rxjs/operators';

import {
  MyDSpaceConfigurationService,
  SEARCH_CONFIG_SERVICE,
} from '../../../../app/my-dspace-page/my-dspace-configuration.service';
import { MyDSpaceNewSubmissionComponent } from '../../../../app/my-dspace-page/my-dspace-new-submission/my-dspace-new-submission.component';
import { MyDSpacePageComponent as BaseComponent } from '../../../../app/my-dspace-page/my-dspace-page.component';
import { MyDspaceQaEventsNotificationsComponent } from '../../../../app/my-dspace-page/my-dspace-qa-events-notifications/my-dspace-qa-events-notifications.component';
import { SuggestionsNotificationComponent } from '../../../../app/notifications/suggestions/notification/suggestions-notification.component';
import { pushInOut } from '../../../../app/shared/animations/push';
import { RoleDirective } from '../../../../app/shared/roles/role.directive';
import { SearchService } from '../../../../app/shared/search/search.service';
import { SearchConfigurationOption } from '../../../../app/shared/search/search-switch-configuration/search-configuration-option.model';
import { ThemedSearchComponent } from '../../../../app/shared/search/themed-search.component';

export interface DashboardStatCard {
  id: 'pending-review' | 'claimed' | 'waiting-editor' | 'published';
  label: string;
  sublabel: string;
  count: number | null;
  statusTag: string;
  tone: 'navy' | 'teal' | 'slate' | 'amber';
  icon: string;
  targetConfig?: string;
}

export interface CollectionMetric {
  id: string;
  name: string;
  count: number;
  widthPct: number;
}

@Component({
  selector: 'ds-themed-my-dspace-page',
  styleUrls: [
    '../../../../app/my-dspace-page/my-dspace-page.component.scss',
    './my-dspace-page.component.scss',
  ],
  templateUrl: './my-dspace-page.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [pushInOut],
  providers: [
    {
      provide: SEARCH_CONFIG_SERVICE,
      useClass: MyDSpaceConfigurationService,
    },
  ],
  imports: [
    AsyncPipe,
    FormsModule,
    MyDSpaceNewSubmissionComponent,
    MyDspaceQaEventsNotificationsComponent,
    NgClass,
    RoleDirective,
    RouterLink,
    SuggestionsNotificationComponent,
    ThemedSearchComponent,
    TranslateModule,
  ],
})
export class MyDSpacePageComponent extends BaseComponent implements OnInit {
  userName = '';
  userFirstName = '';
  userInitials = 'HU';
  userEmail = '';
  userRoles: string[] = [];
  isAdminUser = false;
  activeConfig = 'workspace';
  statsLoading = true;
  availableConfigs: SearchConfigurationOption[] = [];
  sidebarSearchQuery = '';

  collectionMetrics: CollectionMetric[] = [];
  workspaceCount: number | null = null;
  poolCount: number | null = null;
  claimedCount: number | null = null;
  workflowTotalCount: number | null = null;
  publishedTotalCount: number | null = null;

  statCards: DashboardStatCard[] = [
    {
      id: 'pending-review',
      label: 'Pending Review',
      sublabel: 'Workflow tasks awaiting claim',
      count: null,
      statusTag: 'Pool',
      tone: 'amber',
      icon: 'fas fa-hourglass-half',
      targetConfig: 'workflow',
    },
    {
      id: 'claimed',
      label: 'Claimed by Me',
      sublabel: 'Active items assigned to you',
      count: null,
      statusTag: 'Active',
      tone: 'teal',
      icon: 'fas fa-user-check',
      targetConfig: 'workflow',
    },
    {
      id: 'waiting-editor',
      label: 'In Workflow Queue',
      sublabel: 'Review & editor stages',
      count: null,
      statusTag: 'Workflow',
      tone: 'slate',
      icon: 'fas fa-clipboard-check',
      targetConfig: 'workflow',
    },
    {
      id: 'published',
      label: 'Published Items',
      sublabel: 'Archived in repository',
      count: null,
      statusTag: 'Live',
      tone: 'navy',
      icon: 'fas fa-book-open',
      targetConfig: 'workspace',
    },
  ];

  constructor(
    service: SearchService,
    @Inject(SEARCH_CONFIG_SERVICE) searchConfigService: MyDSpaceConfigurationService,
    private http: HttpClient,
    private halService: HALEndpointService,
    private roleService: RoleService,
    private authService: AuthService,
    private authorizationService: AuthorizationDataService,
    private router: Router,
    private activatedRoute: ActivatedRoute,
    private cdr: ChangeDetectorRef,
  ) {
    super(service, searchConfigService);
  }

  override ngOnInit(): void {
    super.ngOnInit();

    this.configurationList$.pipe(take(1)).subscribe((list: SearchConfigurationOption[]) => {
      this.availableConfigs = list || [];
      this.activeConfig = this.activatedRoute.snapshot.queryParamMap.get('configuration') || this.configuration || 'workspace';
      this.cdr.markForCheck();
    });

    this.activatedRoute.queryParamMap.subscribe((params) => {
      const cfg = params.get('configuration');
      if (cfg) {
        this.activeConfig = cfg;
        this.cdr.markForCheck();
      }
      const q = params.get('query');
      if (q !== null) {
        this.sidebarSearchQuery = q;
        this.cdr.markForCheck();
      }
    });

    combineLatest([
      this.authService.getAuthenticatedUserFromStore().pipe(take(1), catchError(() => of(null))),
      this.authorizationService.isAuthorized(FeatureID.AdministratorOf).pipe(take(1), catchError(() => of(false))),
      this.roleService.isController().pipe(take(1), catchError(() => of(false))),
      this.roleService.isSubmitter().pipe(take(1), catchError(() => of(false))),
    ]).subscribe(([user, isAdmin, isController, isSubmitter]: [any, boolean, boolean, boolean]) => {
      const userId = user?.uuid || user?.id || '';
      if (user) {
        const first = (user.firstMetadataValue?.('eperson.firstname') || '').trim();
        const last = (user.firstMetadataValue?.('eperson.lastname') || '').trim();
        this.userFirstName = first || user.email?.split('@')[0] || 'Researcher';
        this.userName = `${first} ${last}`.trim() || user.email || 'Repository User';
        this.userEmail = user.email || '';
        const initials = `${first.charAt(0)}${last.charAt(0)}`.trim().toUpperCase();
        this.userInitials = initials || this.userFirstName.slice(0, 2).toUpperCase();
      }

      this.isAdminUser = isAdmin;
      const roles: string[] = [];
      if (isAdmin) {
        roles.push('Administrator');
      }
      if (isController) {
        roles.push('Reviewer / Editor');
      }
      if (isSubmitter) {
        roles.push('Submitter');
      }
      this.userRoles = roles.length ? roles : ['Repository Member'];
      this.cdr.markForCheck();

      this.loadDashboardStats(userId, isAdmin);
    });
  }

  switchConfiguration(configValue: string): void {
    this.activeConfig = configValue;
    this.router.navigate([], {
      relativeTo: this.activatedRoute,
      queryParams: { configuration: configValue, page: 1 },
      queryParamsHandling: 'merge',
    });
    this.cdr.markForCheck();
  }

  applySidebarSearch(): void {
    this.router.navigate([], {
      relativeTo: this.activatedRoute,
      queryParams: { query: this.sidebarSearchQuery.trim() || null, page: 1 },
      queryParamsHandling: 'merge',
    });
  }

  scrollToQueue(): void {
    if (typeof document !== 'undefined') {
      document.getElementById('hru-queue-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  private currentUserId = '';

  refreshStats(): void {
    this.statsLoading = true;
    this.cdr.markForCheck();
    this.loadDashboardStats(this.currentUserId, this.isAdminUser);
  }

  exportDashboardCsv(): void {
    if (typeof document === 'undefined') {
      return;
    }
    const rows = [
      ['Category', 'Name', 'Count', 'Details'],
      ...this.statCards.map((c) => ['Workflow Metric', c.label, String(c.count ?? 'N/A'), c.sublabel]),
      ...this.collectionMetrics.map((m) => ['Collection', m.name, String(m.count), 'Published items']),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `repository-summary-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  getTabLabel(option: SearchConfigurationOption): string {
    switch (option.value) {
      case 'workspace':
        return 'My Submissions';
      case 'supervisedWorkspace':
        return 'Supervised';
      case 'workflow':
        return 'Workflow Tasks';
      case 'otherWorkspace':
        return 'Other Workspaces';
      default:
        return option.label;
    }
  }

  getTabIcon(configValue: string): string {
    switch (configValue) {
      case 'workspace':
        return 'fas fa-folder-open';
      case 'supervisedWorkspace':
        return 'fas fa-eye';
      case 'workflow':
        return 'fas fa-tasks';
      case 'otherWorkspace':
        return 'fas fa-layer-group';
      default:
        return 'fas fa-list';
    }
  }

  private loadDashboardStats(userId = '', isAdmin = false): void {
    this.currentUserId = userId;
    const base = this.halService.getRootHref().replace(/\/$/, '');

    const safeGet = <T>(url: string, fallback: T): Observable<T> =>
      this.http.get<T>(url).pipe(catchError(() => of(fallback)));

    const totalFromPage = (res: any): number | null =>
      typeof res?.page?.totalElements === 'number' ? res.page.totalElements : null;

    const totalFromSearch = (res: any): number | null =>
      typeof res?._embedded?.searchResult?.page?.totalElements === 'number'
        ? res._embedded.searchResult.page.totalElements
        : totalFromPage(res);

    const poolUrl = userId
      ? `${base}/workflow/pooltasks/search/findByUser?uuid=${encodeURIComponent(userId)}&size=1`
      : '';
    const claimedUrl = userId
      ? `${base}/workflow/claimedtasks/search/findByUser?uuid=${encodeURIComponent(userId)}&size=1`
      : '';
    const wfConfig = isAdmin ? 'supervision' : 'workflow';

    combineLatest([
      poolUrl ? safeGet<any>(poolUrl, null) : of(null),
      claimedUrl ? safeGet<any>(claimedUrl, null) : of(null),
      safeGet<any>(`${base}/discover/search/objects?configuration=workspace&size=1`, null),
      safeGet<any>(`${base}/discover/search/objects?configuration=${wfConfig}&size=1`, null),
      safeGet<any>(`${base}/discover/search/objects?configuration=default&size=1`, null),
      safeGet<any>(`${base}/core/collections?size=10`, null),
    ]).pipe(
      switchMap(([poolRes, claimedRes, wsRes, wfRes, pubRes, collectionsRes]) => {
        this.poolCount = totalFromPage(poolRes);
        this.claimedCount = totalFromPage(claimedRes);
        this.workspaceCount = totalFromSearch(wsRes);
        this.workflowTotalCount = totalFromSearch(wfRes);
        this.publishedTotalCount = totalFromSearch(pubRes);

        this.statCards = [
          { ...this.statCards[0], count: this.poolCount },
          { ...this.statCards[1], count: this.claimedCount },
          { ...this.statCards[2], count: this.workflowTotalCount },
          { ...this.statCards[3], count: this.publishedTotalCount },
        ];

        const collections: any[] = collectionsRes?._embedded?.collections || [];
        if (!collections.length) {
          return of([] as CollectionMetric[]);
        }

        const requests = collections.slice(0, 7).map((col) =>
          safeGet<any>(`${base}/discover/search/objects?scope=${col.id}&size=1`, null).pipe(
            map((res) => ({
              id: col.id,
              name: col.name || 'Collection',
              count: totalFromSearch(res) ?? 0,
              widthPct: 0,
            })),
          ),
        );
        return combineLatest(requests);
      }),
    ).subscribe((metrics: CollectionMetric[]) => {
      const maxCount = Math.max(1, ...metrics.map((m) => m.count));
      this.collectionMetrics = metrics
        .sort((a, b) => b.count - a.count)
        .map((m) => ({
          ...m,
          widthPct: m.count > 0 ? Math.max(6, Math.round((m.count / maxCount) * 100)) : 0,
        }));
      this.statsLoading = false;
      this.cdr.markForCheck();
    });
  }
}
