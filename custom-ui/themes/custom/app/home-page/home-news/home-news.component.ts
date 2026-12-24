import { AsyncPipe } from '@angular/common';
import {
  Component,
  inject,
} from '@angular/core';
import {
  Router,
  RouterLink,
} from '@angular/router';
import { MarkdownViewerComponent } from 'src/app/shared/markdown-viewer/markdown-viewer.component';

import { HomeNewsComponent as BaseComponent } from '../../../../../app/home-page/home-news/home-news.component';

interface CollegeCard {
  code: string;
  name: string;
  icon: string;
  query: string;
  accent: string;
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
export class HomeNewsComponent extends BaseComponent {
  private readonly router = inject(Router);

  readonly colleges: CollegeCard[] = [
    { code: 'CAES', name: 'Agriculture & Environmental Sciences', icon: 'fa-wheat-awn', query: 'agriculture', accent: 'green' },
    { code: 'CCI', name: 'Computing & Informatics', icon: 'fa-laptop-code', query: 'computing', accent: 'teal' },
    { code: 'CHMS', name: 'Health & Medical Sciences', icon: 'fa-heart-pulse', query: 'health medicine', accent: 'emerald' },
    { code: 'HiT', name: 'Haramaya Institute of Technology', icon: 'fa-microchip', query: 'engineering technology', accent: 'gold' },
    { code: 'CoBE', name: 'Business & Economics', icon: 'fa-chart-line', query: 'economics business', accent: 'green' },
    { code: 'CNCS', name: 'Natural & Computational Sciences', icon: 'fa-atom', query: 'science mathematics', accent: 'teal' },
    { code: 'CSSH', name: 'Social Sciences & Humanities', icon: 'fa-globe-africa', query: 'social humanities', accent: 'gold' },
    { code: 'CoL', name: 'College of Law', icon: 'fa-scale-balanced', query: 'law', accent: 'emerald' },
    { code: 'CVM', name: 'Veterinary Medicine', icon: 'fa-shield-dog', query: 'veterinary', accent: 'green' },
    { code: 'CEBS', name: 'Education & Behavioural Sciences', icon: 'fa-graduation-cap', query: 'education', accent: 'teal' },
    { code: 'SSA', name: 'Sport Science Academy', icon: 'fa-person-running', query: 'sport science', accent: 'gold' },
    { code: 'SGS', name: 'School of Graduate Studies', icon: 'fa-book-open-reader', query: 'thesis dissertation', accent: 'emerald' },
  ];

  onQuickSearch(query: string, event: Event): void {
    event.preventDefault();
    const trimmed = (query || '').trim();
    if (trimmed) {
      this.router.navigate(['/search'], { queryParams: { query: trimmed } });
    } else {
      this.router.navigate(['/search']);
    }
  }
}
