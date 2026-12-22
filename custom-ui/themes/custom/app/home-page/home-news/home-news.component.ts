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
