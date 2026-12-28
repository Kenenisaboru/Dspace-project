import { AsyncPipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import {
  ChangeDetectorRef,
  Component,
  inject,
  OnInit,
} from '@angular/core';
import {
  Router,
  RouterLink,
} from '@angular/router';
import { HALEndpointService } from '@dspace/core/shared/hal-endpoint.service';
import {
  combineLatest,
  of,
} from 'rxjs';
import {
  catchError,
  map,
} from 'rxjs/operators';
import { MarkdownViewerComponent } from 'src/app/shared/markdown-viewer/markdown-viewer.component';

import { HomeNewsComponent as BaseComponent } from '../../../../../app/home-page/home-news/home-news.component';

interface CollegeCard {
  code: string;
  name: string;
  icon: string;
  query: string;
}

@Component({
  selector: 'ds-themed-home-news',
  styleUrls: ['./home-news.component.scss'],
  templateUrl: './home-news.component.html',
  imports: [
    AsyncPipe,
    MarkdownViewerComponent,
    RouterLink,
  ],
})
export class HomeNewsComponent extends BaseComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly http = inject(HttpClient);
  private readonly halService = inject(HALEndpointService);
  private readonly cdr = inject(ChangeDetectorRef);

  publishedCount: number | null = null;
  communitiesCount: number | null = null;
  collectionsCount: number | null = null;

  readonly colleges: CollegeCard[] = [
    { code: 'CAES', name: 'Agriculture & Environmental Sciences', icon: 'fa-wheat-awn', query: 'agriculture' },
    { code: 'CCI', name: 'Computing & Informatics', icon: 'fa-laptop-code', query: 'computing' },
    { code: 'CHMS', name: 'Health & Medical Sciences', icon: 'fa-heart-pulse', query: 'health medicine' },
    { code: 'HiT', name: 'Haramaya Institute of Technology', icon: 'fa-microchip', query: 'engineering technology' },
    { code: 'CoBE', name: 'Business & Economics', icon: 'fa-chart-line', query: 'economics business' },
    { code: 'CNCS', name: 'Natural & Computational Sciences', icon: 'fa-atom', query: 'science mathematics' },
    { code: 'CSSH', name: 'Social Sciences & Humanities', icon: 'fa-globe-africa', query: 'social humanities' },
    { code: 'CoL', name: 'College of Law', icon: 'fa-scale-balanced', query: 'law' },
    { code: 'CVM', name: 'Veterinary Medicine', icon: 'fa-shield-dog', query: 'veterinary' },
    { code: 'CEBS', name: 'Education & Behavioural Sciences', icon: 'fa-graduation-cap', query: 'education' },
    { code: 'SSA', name: 'Sport Science Academy', icon: 'fa-person-running', query: 'sport science' },
    { code: 'SGS', name: 'School of Graduate Studies', icon: 'fa-book-open-reader', query: 'thesis dissertation' },
  ];

  override ngOnInit(): void {
    super.ngOnInit();
    this.loadLiveRepositoryStats();
  }

  onQuickSearch(query: string, event: Event): void {
    event.preventDefault();
    const trimmed = (query || '').trim();
    if (trimmed) {
      this.router.navigate(['/search'], { queryParams: { query: trimmed } });
    } else {
      this.router.navigate(['/search']);
    }
  }

  private loadLiveRepositoryStats(): void {
    const base = this.halService.getRootHref().replace(/\/$/, '');
    const safeCount = (url: string, extractor: (res: any) => number | null) =>
      this.http.get<any>(url).pipe(
        map(extractor),
        catchError(() => of(null)),
      );

    const fromSearch = (res: any): number | null =>
      typeof res?._embedded?.searchResult?.page?.totalElements === 'number'
        ? res._embedded.searchResult.page.totalElements
        : null;

    const fromPage = (res: any): number | null =>
      typeof res?.page?.totalElements === 'number' ? res.page.totalElements : null;

    combineLatest([
      safeCount(`${base}/discover/search/objects?configuration=default&size=1`, fromSearch),
      safeCount(`${base}/core/communities?size=1`, fromPage),
      safeCount(`${base}/core/collections?size=1`, fromPage),
    ]).subscribe(([pub, comm, col]) => {
      this.publishedCount = pub;
      this.communitiesCount = comm;
      this.collectionsCount = col;
      this.cdr.markForCheck();
    });
  }
}
